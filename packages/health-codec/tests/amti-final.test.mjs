import test from "node:test";
import assert from "node:assert/strict";
import { openAmtiBsf, amtiBsfDevice, AmtiError } from "../dist/files/amti.js";
import { HealthImportError } from "../dist/files/binary.js";
import { createHealthApi } from "../dist/api/index.js";
import { bsf, options, source } from "./fixtures/amti.mjs";
async function template(rows = 3) {
  const c = await openAmtiBsf(bsf({ rows }), { ...options, batchRows: 1 });
  try {
    return { header: c.metadata(), batch: await c.read() };
  } finally {
    await c.close();
  }
}
const handle = (c) =>
  createHealthApi({
    plate: amtiBsfDevice(
      { profile: true, force: [{ column: 4, unit: "lbf" }] },
      { connect: () => c },
    ),
  }).device("plate");
test("custom native metadata must match every raw-backed header field before readiness", async () => {
  const { header } = await template();
  for (const mutate of [
    (h) => delete h.main.units,
    (h) => h.main.weight++,
    (h) => delete h.instruments[0].model,
    (h) => h.instruments[0].sens.pop(),
    (h) => h.dataOffset++,
    (h) => new DataView(h.raw.buffer).setInt32(8, 0x7fffffff, true),
    (h) => new DataView(h.raw.buffer).setInt32(0, 100, true),
  ]) {
    const h = structuredClone(header);
    mutate(h);
    let reads = 0,
      closes = 0;
    const c = {
      source,
      get closed() {
        return closes > 0;
      },
      metadata: () => h,
      async read() {
        reads++;
        return null;
      },
      async close() {
        closes++;
        return { forced: false };
      },
    };
    const d = handle(c);
    await assert.rejects(d.start({}));
    assert.equal(reads, 0);
    assert.equal(closes, 1);
  }
});
test("custom data batches reject shared and oversized backing buffers before projection", async () => {
  const { header, batch } = await template();
  for (const mutate of [
    (r) => (r.values = new Float64Array(new SharedArrayBuffer(48))),
    (r) => (r.finite = new Uint8Array(new SharedArrayBuffer(6))),
    (r) => (r.raw = new Uint8Array(new SharedArrayBuffer(48))),
    (r) => (r.values = new Float64Array(new ArrayBuffer(16777224), 0, 6)),
  ]) {
    const r = { ...batch };
    mutate(r);
    let closes = 0;
    const c = {
      source,
      get closed() {
        return closes > 0;
      },
      metadata: () => header,
      read: async () => r,
      async close() {
        closes++;
        return { forced: false };
      },
    };
    const d = handle(c);
    await d.start({});
    assert.equal((await d.getForce()).status, "source-error");
    await d.disconnect();
    assert.equal(closes, 1);
  }
});
test("source diagnostic offsets are numeric and cannot carry arbitrary host text", async () => {
  const nativeError = new HealthImportError("format", "private-source-text");
  await assert.rejects(
    openAmtiBsf(
      {
        size: 2000,
        read: async () => {
          throw nativeError;
        },
      },
      options,
    ),
    (e) =>
      e instanceof AmtiError &&
      e.code === "format" &&
      e.offset === 0 &&
      !e.message.includes("private-source-text"),
  );
});
test("4096 structural common batches share native matrices with zero idle reads", async () => {
  const { header, batch } = await template(4096);
  let reads = 0,
    closes = 0;
  const c = {
    source,
    get closed() {
      return closes > 0;
    },
    metadata: () => header,
    async read() {
      const rowStart = reads++;
      return { ...batch, rowStart, done: reads === 4096 };
    },
    async close() {
      closes++;
      return { forced: false };
    },
  };
  const d = handle(c);
  await d.start({});
  try {
    await d.getProfile();
    assert.equal(reads, 0);
    let n = 0;
    for await (const r of d.stream("force")) {
      assert.equal(r.status, "ok");
      assert.equal(r.data.force.values, r.raw.values);
      assert.equal(r.raw.values, batch.values);
      assert.equal(r.data.force.finite, batch.finite);
      assert.equal(r.raw.header, header);
      assert.ok(Object.is(r.raw.values[0], -0));
      n++;
    }
    assert.equal(n, 4096);
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(reads, 4096);
  } finally {
    await d.disconnect();
  }
  assert.equal(closes, 1);
});
