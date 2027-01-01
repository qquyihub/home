import test from "node:test";
import assert from "node:assert/strict";

process.env.ALLOW_ORIGINS = "https://allowed.example";
process.env.ALLOW_NO_ORIGIN = "0";
process.env.API_TOKEN = "test-token";

const { corsHeaders, tokenOK } = await import("../lib/http.mjs?test=origin-validation");

function request(url, headers = {}) {
  return new Request(url, { headers });
}

test("same-origin CORS requires matching scheme, host and port", () => {
  const allowed = corsHeaders(
    request("https://app.example.test/api/url", { Origin: "https://app.example.test" })
  );
  assert.equal(allowed?.get("access-control-allow-origin"), "https://app.example.test");

  assert.equal(
    corsHeaders(request("https://app.example.test/api/url", { Origin: "http://app.example.test" })),
    null
  );
  assert.equal(
    corsHeaders(request("https://app.example.test:8443/api/url", { Origin: "https://app.example.test" })),
    null
  );
});

test("explicit origin allowlist works for cross-origin requests", () => {
  const headers = corsHeaders(
    request("https://api.example.test/api/url", { Origin: "https://allowed.example" })
  );
  assert.equal(headers?.get("access-control-allow-origin"), "https://allowed.example");
});

test("malformed Referer is rejected without throwing", () => {
  assert.equal(
    corsHeaders(request("https://app.example.test/api/url", { Referer: "not a valid URL" })),
    null
  );
});

test("requests without Origin or Referer are denied by default", () => {
  assert.equal(corsHeaders(request("https://app.example.test/api/url")), null);
});

test("API token accepts Bearer authorization and legacy query token", () => {
  const url = new URL("https://app.example.test/api/url");
  assert.equal(tokenOK(request(url), url), false);

  assert.equal(
    tokenOK(request(url, { Authorization: "Bearer test-token" }), url),
    true
  );

  url.searchParams.set("token", "test-token");
  assert.equal(tokenOK(request(url), url), true);
});
