/**
 * API 访问控制与响应缓存。
 *
 * Origin/Referer 仅用于浏览器 CORS 来源判断，不是身份认证；
 * 需要鉴权的调用应使用 API_TOKEN。不要把 token 写进公开前端代码。
 */

function parseOrigin(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return url.origin;
  } catch {
    return "";
  }
}

const ALLOW = (process.env.ALLOW_ORIGINS || "")
  .split(",")
  .map((value) => parseOrigin(value.trim()))
  .filter(Boolean);

const ALLOW_NO_ORIGIN = process.env.ALLOW_NO_ORIGIN === "1";
const API_TOKEN = process.env.API_TOKEN || "";

function sameOrigin(value, requestUrl) {
  const source = parseOrigin(value);
  const target = parseOrigin(requestUrl);
  return Boolean(source && target && source === target);
}

export function corsHeaders(req) {
  const origin = req.headers.get("origin") || "";
  const referer = req.headers.get("referer") || "";
  const source = origin || referer;

  if (origin && !parseOrigin(origin)) return null;
  if (!origin && referer && !parseOrigin(referer)) return null;

  const allowed = source
    ? sameOrigin(source, req.url) || ALLOW.includes(parseOrigin(source))
    : ALLOW_NO_ORIGIN;

  if (!allowed) return null;

  const headers = new Headers({
    Vary: "Origin",
    "Access-Control-Allow-Methods": "GET,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Access-Control-Max-Age": "86400",
  });

  if (origin) headers.set("Access-Control-Allow-Origin", parseOrigin(origin));
  return headers;
}

export function tokenOK(req, url) {
  if (!API_TOKEN) return true;
  if (url.searchParams.get("token") === API_TOKEN) return true;

  const authorization = req.headers.get("authorization") || "";
  return authorization === "Bearer " + API_TOKEN;
}

export function json(data, { status = 200, maxAge = 0, extra = {} } = {}) {
  const headers = new Headers(extra);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set(
    "Cache-Control",
    maxAge > 0
      ? "public, s-maxage=" + maxAge + ", stale-while-revalidate=60"
      : "no-store"
  );
  return new Response(JSON.stringify(data), { status, headers });
}

export const allowList = ALLOW;
