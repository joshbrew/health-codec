import test from "node:test";
import assert from "node:assert/strict";
import { nirxDevice, nirxGatewayDevice } from "../dist/local/nirx.js";
import { createHealthApi } from "../dist/api/index.js";
import { config, descriptor, batch, source } from "./fixtures/nirx.mjs";
const gateway = () => ({
  url: "ws://127.0.0.1:12345",
  token: "synthetic",
  streamId: "approved",
});
test("gateway rejects control characters before a URL parser can silently normalize host pins", () => {
  for (const url of [
    "ws://127.\n0.0.1",
    "ws://127.0.0.1\t",
    "ws://127.0.0.1\r",
  ])
    assert.throws(() =>
      nirxGatewayDevice(config(), { gateway: { ...gateway(), url } }),
    );
  for (const streamId of [
    "approved\0other",
    "approved\nother",
    "approved\x7fother",
  ])
    assert.throws(() =>
      nirxGatewayDevice(config(), { gateway: { ...gateway(), streamId } }),
    );
});
test("NIRx gateway rejects accessor-backed settings without invoking them", () => {
  let calls = 0;
  for (const options of [
    {
      get gateway() {
        calls++;
        return gateway();
      },
    },
    {
      gateway: {
        ...gateway(),
        get token() {
          calls++;
          return "other";
        },
      },
    },
  ])
    assert.throws(() => nirxGatewayDevice(config(), options));
  assert.equal(calls, 0);
});
test("NIRx disconnect during gateway readiness fences late readiness and closes owned worker once", async () => {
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
        head: nirxGatewayDevice(config(), { gateway: gateway() }),
      }).device("head"),
      opening = d.start({}),
      failed = assert.rejects(opening);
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
test("NIRx sustained structural stream keeps native array identities,clocks and raw accessory/status rows", async () => {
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
    head: nirxDevice(config(), { connect: () => native }),
  }).device("head");
  try {
    await d.start({});
    assert.equal(reads, 0);
    const stream = d.stream("nirs");
    try {
      for (let i = 0; i < 16384; i++) {
        const r = (await stream.next()).value;
        assert.equal(r.status, "ok");
        assert.equal(r.raw.timestamps, raw.timestamps);
        assert.equal(r.raw.channels.length, 4);
        assert.equal(r.data.nirs.channels[0].values, raw.channels[0].values);
        assert.equal(r.raw.channels[2].values, raw.channels[2].values);
        assert.equal(r.raw.native.droppedSamples, null);
      }
    } finally {
      await stream.return();
    }
    const before = reads;
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(reads, before);
  } finally {
    await d.disconnect();
  }
  assert.equal(closes, 1);
});
test("native label,source or rate drift closes the common reader without repairing values", async () => {
  for (const change of [
    (r) => {
      r.channels[2].label = "changed";
    },
    (r) => {
      r.source = { ...source, targetUserId: "other" };
    },
    (r) => {
      r.sampleRateHz = 100;
    },
  ]) {
    let closes = 0;
    const raw = batch();
    change(raw);
    const native = {
      source,
      ready: Promise.resolve({ descriptors: [descriptor()] }),
      get closed() {
        return closes > 0;
      },
      async read() {
        return raw;
      },
      async close() {
        closes++;
      },
    };
    const d = createHealthApi({
      head: nirxDevice(config(), { connect: () => native }),
    }).device("head");
    await d.start({});
    assert.equal((await d.getNirs()).status, "source-error");
    assert.throws(() => d.api.connection());
    assert.equal(closes, 1);
    await d.disconnect();
    assert.equal(closes, 1);
  }
});
