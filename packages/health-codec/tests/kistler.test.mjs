import test from "node:test";
import assert from "node:assert/strict";
import {
  openKistlerDat,
  validateKistlerDatOptions,
  KistlerError,
} from "../dist/files/kistler.js";
import { HealthImportError } from "../dist/files/binary.js";
import { dat, options, source } from "./fixtures/kistler.mjs";
const fail = (code) => (e) => e instanceof KistlerError && e.code === code;
test("complete native header,unknown slots/raw bytes,Latin1 and host identity survive", async () => {
  const bytes = dat(),
    c = await openKistlerDat(bytes, options),
    h = c.metadata();
  try {
    assert.equal(c.source.targetUserId, "owner");
    assert.equal(h.channels, 8);
    assert.equal(h.sampleCount, 3);
    assert.equal(h.sampleRate, 100);
    assert.equal(h.generalText, "Aé ");
    assert.deepEqual(h.tableValues, [111, 222, 333]);
    assert.equal(h.device.scaleValues.length, 16);
    assert.equal(h.device.scaleValues[15], 15.25);
    assert.equal(h.device.rangeValues[15], 115.5);
    assert.deepEqual(h.device.strings, ["Plate", "9286AA", "fixture"]);
    assert.equal(h.device.raw.buffer, h.raw.buffer);
    assert.equal(h.raw.at(-1), 0xa7);
    assert.deepEqual(h.raw, bytes.subarray(0, h.dataOffset));
    assert.ok(Object.isFrozen(h) && Object.isFrozen(h.device));
  } finally {
    await c.close();
  }
});
test("channel-major finite batches preserve raw NaN payload,signed zero,infinity and exact file ranges", async () => {
  const bytes = dat(),
    c = await openKistlerDat(bytes, { ...options, batchRows: 2 });
  try {
    const a = await c.read(),
      b = await c.read();
    assert.deepEqual(a.shape, [8, 2]);
    assert.equal(a.layout, "channel-major");
    assert.equal(a.header, b.header);
    assert.equal(a.source, c.source);
    assert.ok(Object.is(a.values[0], -0));
    assert.ok(Number.isNaN(a.values[2]));
    assert.equal(a.values[4], Infinity);
    assert.equal(a.finite[2], 0);
    assert.equal(new DataView(a.raw.buffer).getUint32(8, true), 0x7fc12345);
    assert.equal(a.values[7 * 2 + 1], 701.25);
    for (const r of a.ranges)
      assert.deepEqual(
        a.raw.subarray(r.batchByteOffset, r.batchByteOffset + r.length),
        bytes.subarray(r.fileOffset, r.fileOffset + r.length),
      );
    assert.equal(a.done, false);
    assert.equal(b.rows, 1);
    assert.equal(b.rowStart, 2);
    assert.equal(b.done, true);
    assert.equal(await c.read(), null);
  } finally {
    assert.deepEqual(await c.close(), {
      forced: false,
      hostSourceClosed: false,
    });
  }
});
test("Blob and snapshot inputs give the same values without eager file reads", async () => {
  const bytes = dat(),
    expected = bytes.slice(),
    c = await openKistlerDat(bytes, options);
  bytes.fill(0);
  const b = await openKistlerDat(new Blob([expected]), options);
  try {
    assert.deepEqual((await c.read()).raw, (await b.read()).raw);
  } finally {
    await c.close();
    await b.close();
  }
});
test("options are inert dense data-only snapshots with exact profile/source and bounded resources", () => {
  let invoked = false;
  for (const o of [
    null,
    {},
    { ...options, profile: "auto" },
    { ...options, path: "private" },
    { ...options, batchRows: 0 },
    { ...options, maxRows: 10000001 },
    { ...options, source: { ...source, deviceId: "\n" } },
    { ...options, timeoutMs: null },
    Object.defineProperty({ ...options }, "batchRows", {
      enumerable: true,
      get() {
        invoked = true;
        return 2;
      },
    }),
  ])
    assert.throws(() => validateKistlerDatOptions(o), fail("input"));
  assert.equal(invoked, false);
  const s = { ...source },
    o = validateKistlerDatOptions({ ...options, source: s });
  s.deviceId = "changed";
  assert.equal(o.source.deviceId, source.deviceId);
  assert.ok(Object.isFrozen(o));
});
test("unknown marker/table shape/channel counts fail instead of guessed format detection", async () => {
  for (const mutate of [
    ({ v }) => v.setInt32(0, 3, true),
    ({ v }) => v.setInt32(16, 2, true),
    ({ v }) => v.setInt32(20, 2147483647, true),
  ])
    await assert.rejects(
      openKistlerDat(dat({ mutate }), options),
      fail("unsupported"),
    );
  await assert.rejects(
    openKistlerDat(dat({ channels: 9 }), options),
    fail("unsupported"),
  );
});
test("header geometry/count/rate mismatches,truncation and additional blocks are rejected", async () => {
  for (const mutate of [
    ({ v, deviceOffset }) => v.setInt32(deviceOffset + 16, 9, true),
    ({ v }) => v.setFloat64(82, NaN, true),
    ({ v }) => v.setInt32(70, -1, true),
    ({ v, deviceOffset }) => v.setFloat64(deviceOffset + 28, 101, true),
  ])
    await assert.rejects(
      openKistlerDat(dat({ mutate }), options),
      fail("format"),
    );
  const bytes = dat();
  for (const n of [0, 31, 121, bytes.length - 1])
    await assert.rejects(
      openKistlerDat(bytes.subarray(0, n), options),
      fail("truncated"),
    );
  const extra = new Uint8Array(bytes.length + 1);
  extra.set(bytes);
  await assert.rejects(openKistlerDat(extra, options), fail("unsupported"));
});
test("row,file,memory and header allocation limits apply before unsafe allocations", async () => {
  await assert.rejects(
    openKistlerDat(dat(), { ...options, maxRows: 2 }),
    fail("capacity"),
  );
  await assert.rejects(
    openKistlerDat(dat(), { ...options, maxFileBytes: 32 }),
    fail("capacity"),
  );
  const tiny = new Uint8Array(new ArrayBuffer(1024), 0, 32);
  await assert.rejects(
    openKistlerDat(tiny, { ...options, maxMemoryBytes: 32 }),
    fail("capacity"),
  );
  await assert.rejects(
    openKistlerDat(
      dat({ mutate: ({ v }) => v.setUint16(120, 65535, true) }),
      options,
    ),
    fail("capacity"),
  );
  await assert.rejects(
    openKistlerDat(new Uint8Array(new SharedArrayBuffer(800)), options),
    fail("capacity"),
  );
});
test("external source is bounded,demand-driven and host-owned;metadata consumes no samples", async () => {
  const bytes = dat(),
    reads = [],
    file = {
      size: bytes.length,
      async read(at, n) {
        reads.push([at, n]);
        return bytes.slice(at, at + n);
      },
      close() {
        throw Error("must stay host owned");
      },
    };
  const c = await openKistlerDat(file, {
      ...options,
      batchRows: 1,
      maxBatchBytes: 32,
    }),
    count = reads.length;
  assert.equal(c.metadata(), c.metadata());
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(reads.length, count);
  await c.read();
  assert.equal(reads.length, count + 8);
  assert.ok(reads.slice(count).every(([, n]) => n === 4));
  await c.close();
  await assert.rejects(c.read(), fail("closed"));
  assert.throws(() => c.metadata(), fail("closed"));
});
test("size mutation,shared buffers,oversized backing and unknown host failures are sanitized", async () => {
  const bytes = dat();
  for (const mode of ["resize", "shared", "oversized", "throw"]) {
    let armed = false;
    const file = {
      size: bytes.length,
      async read(at, n) {
        if (armed) {
          if (mode === "resize") this.size++;
          if (mode === "throw") throw Error("private/path");
          if (mode === "shared") {
            const a = new Uint8Array(new SharedArrayBuffer(n));
            a.set(bytes.subarray(at, at + n));
            return a;
          }
          if (mode === "oversized") {
            const a = new Uint8Array(new ArrayBuffer(65537), 0, n);
            a.set(bytes.subarray(at, at + n));
            return a;
          }
        }
        return bytes.slice(at, at + n);
      },
    };
    const c = await openKistlerDat(file, { ...options, maxBatchBytes: 32 });
    armed = true;
    await assert.rejects(
      c.read(),
      (e) => e instanceof KistlerError && !e.message.includes("private"),
    );
    assert.equal(c.closed, true);
    await c.close();
  }
});
test("exclusive pending admission does not close an active cursor", async () => {
  const bytes = dat();
  let armed = false,
    release;
  const gate = new Promise((r) => (release = r)),
    file = {
      size: bytes.length,
      async read(at, n) {
        if (armed) {
          armed = false;
          await gate;
        }
        return bytes.slice(at, at + n);
      },
    };
  const c = await openKistlerDat(file, options);
  armed = true;
  const read = c.read();
  await assert.rejects(c.read(), fail("busy"));
  assert.equal(c.closed, false);
  release();
  assert.equal((await read).rows, 3);
  await c.close();
});
test("abort/deadline close hanging sources and fence late completion", async () => {
  for (const mode of ["abort", "deadline"]) {
    const bytes = dat(),
      control = new AbortController();
    let armed = false,
      release;
    const file = {
      size: bytes.length,
      async read(at, n) {
        if (armed) {
          armed = false;
          await new Promise((r) => (release = r));
        }
        return bytes.slice(at, at + n);
      },
    };
    const c = await openKistlerDat(file, {
      ...options,
      signal: control.signal,
      timeoutMs: mode === "deadline" ? 15 : 1000,
      closeTimeoutMs: 5,
    });
    armed = true;
    const read = c.read();
    const rejected = assert.rejects(
      read,
      fail(mode === "abort" ? "aborted" : "deadline"),
    );
    if (mode === "abort") control.abort();
    await rejected;
    assert.equal(c.closed, true);
    release();
    await c.close();
  }
});
test("zero-row recording ends without a fabricated data batch and close is idempotent", async () => {
  const c = await openKistlerDat(dat({ rows: 0 }), options);
  assert.equal(await c.read(), null);
  assert.deepEqual(await c.close(), await c.close());
});
test("already aborted setup does not touch the source and arbitrary diagnostic offsets are sanitized", async () => {
  const control = new AbortController();
  control.abort();
  let reads = 0;
  await assert.rejects(
    openKistlerDat(
      {
        size: 100,
        async read() {
          reads++;
          throw Error();
        },
      },
      { ...options, signal: control.signal },
    ),
    fail("aborted"),
  );
  assert.equal(reads, 0);
  await assert.rejects(
    openKistlerDat(
      {
        size: 100,
        async read() {
          throw new HealthImportError("format", "private/path");
        },
      },
      options,
    ),
    (e) =>
      e.code === "format" && e.offset === 0 && !e.message.includes("private"),
  );
});
