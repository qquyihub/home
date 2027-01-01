/**
 * GET /api/health —— 查看当前健康检查函数实例加载到的音源状态。
 * 注意：Vercel 的 /api/health 与 /api/url 是独立函数，状态和内存缓存不共享。
 */
import { status } from "../lib/registry.mjs";

export async function GET() {
  const state = await status();
  return new Response(
    JSON.stringify(
      {
        ok: state.hosts.some((host) => host.ready),
        host: "UyiHub Home",
        build: process.env.VERCEL_GIT_COMMIT_SHA || "dev",
        region: process.env.VERCEL_REGION || "local",
        ...state,
      },
      null,
      2
    ),
    {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    }
  );
}
