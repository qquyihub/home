/**
 * 音源注册表：模块级单例，warm 实例内复用（冷启动只装一次）。
 *
 * Vercel 的函数文件系统只读、实例随时可能回收；本地音源随部署打包，
 * 远端音源在各函数实例冷启动时加载。不同函数/实例之间的内存缓存不共享。
 */
import { readdirSync, readFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHost } from "./lx-host.mjs";
import { createScheduler } from "./scheduler.mjs";

const SOURCES_DIR = resolve(
  process.env.SOURCES_DIR || fileURLToPath(new URL("../sources/", import.meta.url))
);

// 远端音源在对应函数实例初始化时拉取；更新后需等待实例回收或重新部署。
// 同名文件以远端版本为准。只应配置自己审查并信任的脚本。
const SOURCE_URLS = (process.env.SOURCE_URLS || "")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);
const SOURCE_URL_TIMEOUT_MS = Number(process.env.SOURCE_URL_TIMEOUT_MS || 8000);

function nameFromUrl(value) {
  try {
    const base = new URL(value).pathname.split("/").filter(Boolean).pop() || "remote.js";
    return base.toLowerCase().endsWith(".js") ? base : base + ".js";
  } catch {
    return "remote.js";
  }
}

async function fetchSourceText(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SOURCE_URL_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { "user-agent": "uyihub-home" },
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const source = await response.text();
    if (!source.trim()) throw new Error("内容为空");
    return source;
  } finally {
    clearTimeout(timeout);
  }
}

// 统一记录音源脚本的异步未捕获异常，便于在 Vercel Runtime Logs 中排查。
process.on("unhandledRejection", (error) => {
  console.log("⚠️ 音源脚本异步未捕获异常:", (error && error.message) || String(error));
});

export const scheduler = createScheduler({
  concurrency: Number(process.env.RESOLVE_CONCURRENCY || 3),
  hedgeDelay: Number(process.env.RESOLVE_HEDGE_MS || 300),
  invokeTimeout: Number(process.env.INVOKE_TIMEOUT_MS || 20000),
  quarantineAfter: Number(process.env.QUARANTINE_AFTER || 3),
  quarantineMs: Number(process.env.QUARANTINE_MS || 10 * 60 * 1000),
});

let loaded = null;
let loading = null;

async function load() {
  const hosts = [];
  const errors = [];
  let waitedMs = 0;
  const specs = new Map();

  try {
    for (const file of readdirSync(SOURCES_DIR).filter((name) => name.toLowerCase().endsWith(".js"))) {
      specs.set(file, async () => readFileSync(join(SOURCES_DIR, file), "utf8"));
    }
  } catch (error) {
    errors.push({ file: SOURCES_DIR, err: "音源目录读取失败: " + error.message });
  }

  for (const url of SOURCE_URLS) {
    specs.set(nameFromUrl(url), () => fetchSourceText(url));
  }

  await Promise.all(
    [...specs.entries()].map(async ([file, read]) => {
      try {
        const code = await read();
        const host = createHost({ code, file });
        const settled = await host.settle(Number(process.env.SETTLE_MS || 1500));
        waitedMs = Math.max(waitedMs, settled.waited);

        if (host.initError) errors.push({ file, err: host.initError.message });
        else if (host.sources.size === 0) errors.push({ file, err: "脚本没有用 send(inited) 声明音源" });
        else if (!host.ready) errors.push({ file, err: "脚本没有注册 request 处理器" });

        hosts.push(host);
      } catch (error) {
        errors.push({ file, err: error.message });
      }
    })
  );

  loaded = { at: Date.now(), hosts, errors, waitedMs };
  return loaded;
}

async function ensure() {
  if (loaded) return loaded;
  if (!loading) {
    loading = load().finally(() => {
      loading = null;
    });
  }
  return loading;
}

// 只刷新当前模块所在的函数实例；不会刷新其他 Serverless 实例。
export async function refresh() {
  if (loaded) loaded.hosts.forEach((host) => host.dispose());
  loaded = null;
  return ensure();
}

export async function hostsFor(source) {
  const state = await ensure();
  return state.hosts.filter((host) => host.ready && host.sources.has(source));
}

export async function status() {
  const state = await ensure();
  return {
    dir: SOURCES_DIR,
    remoteUrls: SOURCE_URLS.length,
    loadedAt: new Date(state.at).toISOString(),
    asyncSettleMs: state.waitedMs,
    errors: state.errors,
    hosts: state.hosts.map((host) => ({
      file: host.file,
      ready: host.ready,
      sources: Object.fromEntries(host.sources),
      initError: host.initError ? host.initError.message : null,
    })),
    stats: scheduler.snapshot(),
  };
}
