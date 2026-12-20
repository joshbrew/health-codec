import test from "node:test";
import assert from "node:assert/strict";
import { artinisGatewayDevice, artinisDevice } from "../dist/local/artinis.js";
import { createHealthApi } from "../dist/api/index.js";
import { config, descriptor, batch, source } from "./fixtures/artinis.mjs";
const gateway = () => ({
  url: "ws://127.0.0.1:12345",
  token: "synthetic",
  streamId: "approved",
});
test("gateway snapshots data properties without executing credential/setup accessors", () => {
  let invoked = 0;
  for (const options of [
    {
      get gateway() {
        invoked++;
        return gateway();
      },
    },
    {
      gateway: {
        ...gateway(),
        get token() {
          invoked++;
          return "hidden";
        },
      },
    },
  ])
    assert.throws(() => artinisGatewayDevice(config(), options));
  assert.equal(invoked, 0);
  assert.throws(() =>
    artinisGatewayDevice(config(), {
      gateway: gateway(),
      connect: () => {
        invoked++;
      },
    }),
  );
  assert.equal(invoked, 0);
});
test("bounded URL/credential/worker settings reject before any worker starts", () => {
  for (const extra of [
    { url: "x".repeat(8193) },
    { url: "ws://user:password@127.0.0.1" },
    { url: "ws://127.0.0.1/#fragment" },
    { url: "http://127.0.0.1" },
    { url: "ws://127.0.0.1\0" },
    { token: "x".repeat(8193) },
    { streamId: "x".repeat(1025) },
    { timeoutMs: 120001 },
    { workerUrl: { href: "https://invalid" } },
    { workerUrl: new URL("http://localhost/" + "x".repeat(8200)) },
  ])
    assert.throws(() =>
      artinisGatewayDevice(config(), { gateway: { ...gateway(), ...extra } }),
    );
});
test("copied worker URL and transport parameters cannot be changed after construction", async () => {
  const previous = globalThis.Worker;
  let usedUrl,
    init,
    terminated = 0;
  globalThis.Worker = class {
    constructor(url) {
      usedUrl = url.href;
    }
    postMessage(m) {
      init = m;
      queueMicrotask(() =>
        this.onmessage({
          data: { id: m.id, result: { descriptors: [descriptor()], source } },
        }),
      );
    }
    terminate() {
      terminated++;
    }
  };
  try {
    const workerUrl = new URL("https://example.invalid/approved.js"),
      settings = { ...gateway(), workerUrl },
      d = createHealthApi({
        head: artinisGatewayDevice(config(), { gateway: settings }),
      }).device("head");
    workerUrl.pathname = "/replacement.js";
    settings.token = "changed";
    settings.url = "ws://other.invalid";
    await d.start({});
    assert.equal(usedUrl, "https://example.invalid/approved.js");
    assert.equal(init.options.token, "synthetic");
    assert.match(init.options.url, /127\.0\.0\.1/);
    await d.disconnect();
    assert.equal(terminated, 1);
  } finally {
    globalThis.Worker = previous;
  }
});
test("disconnect during gateway readiness terminates worker and fences late readiness", async () => {
  const previous = globalThis.Worker;
  let worker,
    pending,
    terminated = 0;
  globalThis.Worker = class {
    constructor() {
      worker = this;
    }
    postMessage(m) {
      pending = m;
    }
    terminate() {
      terminated++;
    }
  };
  try {
    const d = createHealthApi({
        head: artinisGatewayDevice(config(), { gateway: gateway() }),
      }).device("head"),
      opening = d.start({});
    const failed = assert.rejects(opening);
    await new Promise((r) => setTimeout(r, 0));
    await d.disconnect();
    await failed;
    worker.onmessage({
      data: { id: pending.id, result: { descriptors: [descriptor()], source } },
    });
    assert.equal(terminated, 1);
    assert.throws(() => d.api.connection());
  } finally {
    globalThis.Worker = previous;
  }
});
test("sustained structural stream retains array identity with no background reads", async () => {
  let reads = 0,
    closes = 0;
  const raw = batch(),
    native = {
      source,
      ready: Promise.resolve({ descriptors: [descriptor()] }),
      get closed() {
        return closes > 0;
      },
      async read() {
        return { ...raw, sequence: reads++ };
      },
      async close() {
        closes++;
        return { forced: false };
      },
    };
  const d = createHealthApi({
    head: artinisDevice(config(), { connect: () => native }),
  }).device("head");
  await d.start({});
  assert.equal(reads, 0);
  const stream = d.stream("nirs");
  for (let i = 0; i < 16384; i++) {
    const r = (await stream.next()).value;
    assert.equal(r.status, "ok");
    assert.equal(r.raw.channels[0].values, raw.channels[0].values);
    assert.equal(r.data.nirs.channels[0].values, raw.channels[0].values);
    assert.equal(r.raw.timestamps, raw.timestamps);
  }
  await stream.return();
  const before = reads;
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(reads, before);
  await d.disconnect();
  assert.equal(closes, 1);
});
