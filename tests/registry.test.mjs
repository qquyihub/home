import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

test("registry loads a source from SOURCES_DIR without requiring a trailing slash", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "uyihub-sources-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  writeFileSync(
    join(dir, "test-source.js"),
    [
      "const { EVENT_NAMES, on, send } = globalThis.lx;",
      "on(EVENT_NAMES.request, async () => 'https://media.example.test/audio.mp3');",
      "send(EVENT_NAMES.inited, { status: true, sources: { wy: { name: 'test', type: 'music' } } });",
    ].join("\n"),
    "utf8"
  );

  process.env.SOURCES_DIR = dir;
  process.env.SOURCE_URLS = "";
  process.env.SETTLE_MS = "50";

  const { hostsFor, status } = await import("../lib/registry.mjs?test=custom-source-dir");
  const hosts = await hostsFor("wy");
  t.after(() => hosts.forEach((host) => host.dispose()));

  assert.equal(hosts.length, 1);
  assert.equal(hosts[0].file, "test-source.js");
  assert.equal((await status()).dir, resolve(dir));
});
