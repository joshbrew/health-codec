import { createServer } from "node:http";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
import { eventPeerStream } from "../tests/esphome-events-fixture.mjs";
import { proveEsphomeEvents } from "../tests/esphome-events-proof.mjs";
let requests = 0,
  closed = 0,
  stage;
const server = createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Authorization");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  if (req.method === "OPTIONS") {
    res.writeHead(204).end();
    return;
  }
  if (
    req.method !== "GET" ||
    req.url !== "/events" ||
    req.headers.authorization !== "Bearer fixture" ||
    req.headers.cookie
  ) {
    res.writeHead(403).end();
    return;
  }
  requests++;
  res.writeHead(200, {
    "content-type": "text/event-stream",
    "cache-control": "no-store",
  });
  res.flushHeaders();
  const reader = eventPeerStream().getReader();
  res.on("close", () => {
    closed++;
    void reader.cancel();
  });
  try {
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      res.write(next.value);
    }
  } finally {
    reader.releaseLock();
  }
});
await new Promise((r, j) => {
  server.once("error", j);
  server.listen(0, "127.0.0.1", r);
});
try {
  const url = "http://127.0.0.1:" + server.address().port,
    node = await proveEsphomeEvents(
      () => import("../dist/local/esphome/events.js"),
      () => import("../dist/api/index.js"),
      () => import("../tests/esphome-events-fixture.mjs"),
      url,
    );
  stage = await mkdtemp(join(tmpdir(), "health-codec-esphome-events-"));
  const config = join(stage, "config.json");
  await writeFile(config, JSON.stringify({ url }));
  let browser;
  await runBrowserMediaProof({
    title: "ESPHome native SSE through browser module worker",
    resources: {
      "/esp-config.json": config,
      ...Object.fromEntries(
        [
          "esphome-events-proof.mjs",
          "esphome-events-fixture.mjs",
          "esphome-web-fixture.mjs",
        ].map((p) => [
          "/" + p,
          fileURLToPath(new URL("../tests/" + p, import.meta.url)),
        ]),
      ),
    },
    proof: async () => {
      const { proveEsphomeEvents } = await import("/esphome-events-proof.mjs"),
        { url } = await (await fetch("/esp-config.json")).json();
      return {
        ...(await proveEsphomeEvents(
          () => import("/core/local/esphome/events.js"),
          () => import("/core/api/index.js"),
          () => import("/esphome-events-fixture.mjs"),
          url,
        )),
        actualModuleWorker: true,
      };
    },
    validate: (r) => {
      assert.equal(r.all23NativeStreamKinds, true);
      assert.equal(r.actualHttp, true);
      assert.equal(r.actualModuleWorker, true);
      browser = r;
    },
  });
  for (let i = 0; i < 100 && closed < 4; i++)
    await new Promise((r) => setTimeout(r, 5));
  assert.equal(requests, 4);
  assert.equal(closed, 4);
  const proof = {
    node,
    browser,
    actualLoopbackSse: true,
    requests,
    ownedStreamsClosed: closed,
    noCookieForwarding: true,
    hostAuthorization: true,
    testProtocolPeerOnly: true,
    physicalEsphome: false,
  };
  if (process.argv[2])
    await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
  console.log(JSON.stringify(proof));
} finally {
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
  if (stage) {
    const target = resolve(stage);
    assert.equal(dirname(target), resolve(tmpdir()));
    assert.ok(basename(target).startsWith("health-codec-esphome-events-"));
    await rm(target, { recursive: true, force: true });
  }
}
