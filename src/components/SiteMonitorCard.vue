<template>
  <div class="glass monitor">
    <div class="head">
      <span class="head-left">
        <Icon name="activity" :size="15" />
        <span>网络连通性</span>
      </span>
      <span
        class="tip"
        title="跨域站点通常只能判断请求是否完成，无法读取 HTTP 状态码。"
      >每分钟检测</span>
    </div>

    <div v-if="sites.length" class="list">
      <a
        v-for="s in sites"
        :key="s.url"
        class="row"
        :href="s.url"
        target="_blank"
        rel="noopener noreferrer"
        :aria-label="'打开 ' + s.name"
      >
        <span class="dot" :class="s.state"></span>
        <span class="meta">
          <span class="name">{{ s.name }}</span>
          <span class="host">{{ hostOf(s.url) }}</span>
        </span>
        <span class="stat" :class="s.state">
          <template v-if="s.state === 'checking'">检测中</template>
          <template v-else-if="s.state === 'up'">可连接 · {{ s.ms }}ms</template>
          <template v-else>请求失败</template>
        </span>
      </a>
    </div>
    <p v-else class="tip-text">请在配置中添加 siteMonitors 站点</p>

    <p class="foot" v-if="sites.length && lastRun">
      {{ upCount }}/{{ sites.length }} 个目标可连接 · 检测于 {{ lastRun }}
    </p>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from "vue";
import { siteConfig } from "@/config";
import Icon from "@/components/Icon.vue";

// no-cors 的跨域响应是 opaque：只能判断网络请求是否完成，不能确认 HTTP 状态码。
// 因此展示“可连接”，不宣称目标一定返回 HTTP 2xx 或业务健康。
const targets = Array.isArray(siteConfig.siteMonitors) ? siteConfig.siteMonitors : [];
const sites = ref(targets.map((target) => ({ ...target, state: "checking", ms: 0 })));
const lastRun = ref("");

let timer = null;
let running = false;

const upCount = computed(() => sites.value.filter((site) => site.state === "up").length);

function hostOf(value) {
  try {
    return new URL(value).host;
  } catch {
    return value;
  }
}

async function probe(site) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  const started = performance.now();

  try {
    const response = await fetch(site.url, {
      mode: "no-cors",
      signal: controller.signal,
      cache: "no-store",
    });

    // 同源或允许 CORS 的响应可以检查状态码；opaque 响应只能代表网络层请求完成。
    if (response.type !== "opaque" && !response.ok) {
      throw new Error("HTTP " + response.status);
    }

    site.state = "up";
    site.ms = Math.max(1, Math.round(performance.now() - started));
  } catch {
    site.state = "down";
  } finally {
    clearTimeout(timeout);
  }
}

async function runAll() {
  if (running || document.visibilityState === "hidden" || !sites.value.length) return;
  running = true;

  try {
    sites.value.forEach((site) => {
      site.state = "checking";
    });
    await Promise.all(sites.value.map(probe));
    lastRun.value = new Date().toTimeString().slice(0, 5);

    try {
      localStorage.setItem(
        "site_monitor",
        JSON.stringify({
          ts: Date.now(),
          lastRun: lastRun.value,
          results: sites.value.map(({ url, state, ms }) => ({ url, state, ms })),
        })
      );
    } catch {
      // 缓存不可用不影响检测结果。
    }
  } finally {
    running = false;
  }
}

function onVisibilityChange() {
  if (document.visibilityState === "visible") runAll();
}

onMounted(() => {
  if (!targets.length) return;

  try {
    const cached = JSON.parse(localStorage.getItem("site_monitor") || "null");
    if (cached && Date.now() - cached.ts < 60 * 1000 && Array.isArray(cached.results)) {
      cached.results.forEach((result, index) => {
        if (sites.value[index]?.url === result.url) {
          sites.value[index].state = result.state;
          sites.value[index].ms = result.ms;
        }
      });
      lastRun.value = cached.lastRun || "";
    }
  } catch {
    // 缓存解析失败时直接执行检测。
  }

  document.addEventListener("visibilitychange", onVisibilityChange);
  runAll();
  timer = setInterval(() => {
    if (document.visibilityState === "visible") runAll();
  }, 60 * 1000);
});

onUnmounted(() => {
  clearInterval(timer);
  document.removeEventListener("visibilitychange", onVisibilityChange);
});
</script>

<style scoped>
.monitor {
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.head-left {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--text-dim);
}

.tip {
  font-size: 0.7rem;
  color: var(--text-dim);
  opacity: 0;
  transition: opacity 0.25s ease;
}

.monitor:hover .tip {
  opacity: 1;
}

.list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-right: 6px;
}

.list::-webkit-scrollbar {
  width: 4px;
}

.list::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.15);
  border-radius: 99px;
}

.row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 12px;
  background: var(--glass);
  transition: background 0.25s ease;
}

.row:hover {
  background: var(--glass-strong);
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  background: #64748b;
}

.dot.up {
  background: #4ade80;
  box-shadow: 0 0 6px rgba(74, 222, 128, 0.7);
}

.dot.down {
  background: #f87171;
  box-shadow: 0 0 6px rgba(248, 113, 113, 0.7);
}

.dot.checking {
  background: #facc15;
  animation: blink 1s ease-in-out infinite;
}

@keyframes blink {
  50% {
    opacity: 0.35;
  }
}

.meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.name {
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.host {
  font-size: 0.68rem;
  color: var(--text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.stat {
  font-size: 0.74rem;
  font-variant-numeric: tabular-nums;
  color: var(--text-dim);
  flex-shrink: 0;
}

.stat.up {
  color: #4ade80;
}

.stat.down {
  color: #f87171;
}

.foot {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  font-size: 0.7rem;
  color: var(--text-dim);
}

.tip-text {
  color: var(--text-dim);
  font-size: 0.84rem;
}
</style>
