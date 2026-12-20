import test from "node:test";
import assert from "node:assert/strict";
import {
  openAmtiBsf,
  validateAmtiBsfOptions,
  AmtiError,
} from "../dist/files/amti.js";
import { bsf, options, source } from "./fixtures/amti.mjs";
const code = (c) => (e) => e instanceof AmtiError && e.code === c;
const change = (fn) => {
  const b = bsf();
  fn(new DataView(b.buffer), b);
  return b;
};
function file(bytes) {
  let reads = 0,
    closes = 0;
  return {
    size: bytes.length,
    get reads() {
      return reads;
    },
    get closes() {
      return closes;
    },
    async read(at, n) {
      reads++;
      return bytes.slice(at, at + n);
    },
    async close() {
      closes++;
    },
  };
}
test("complete native headers retain exact text,all vector slots,geometry and unit flag without conversion", async () => {
  const c = await openAmtiBsf(bsf(), options);
  try {
    const h = c.metadata();
    assert.equal(h.version, 105);
    assert.equal(h.main.units, 1);
    assert.equal(h.main.name, "Doe, Zoë  ");
    assert.equal(h.main.weight, 123.5);
    assert.equal(h.main.height, 66.75);
    assert.equal(h.main.test_date, "01/02/2003");
    assert.equal(h.instruments[0].length, 12.5);
    assert.equal(h.instruments[0].offset[0], 0.25);
    assert.equal(h.instruments[0].sens.length, 32);
    assert.equal(h.instruments[0].chans[31], 31);
    assert.equal(h.instruments[0].coord.length, 16);
    assert.equal(h.instruments[0].zero[31], -31);
    assert.equal(h.raw[208], 0xa5);
    assert.equal(h.main.raw[962], 0x5a);
    assert.equal(h.instruments[0].raw.buffer, h.raw.buffer);
    assert.ok(Object.isFrozen(h.main));
  } finally {
    await c.close();
  }
});
test("Float64 batches preserve native IEEE payloads,negative zero,nonfinites and finite EOF", async () => {
  const s = file(bsf()),
    c = await openAmtiBsf(s, { ...options, batchRows: 2 });
  try {
    const first = await c.read(),
      last = await c.read();
    assert.deepEqual(first.shape, [2, 6]);
    assert.equal(first.rowStart, 0);
    assert.ok(Object.is(first.values[0], -0));
    assert.ok(Number.isNaN(first.values[1]));
    assert.equal(first.values[2], Infinity);
    assert.equal(first.values[3], -Infinity);
    assert.deepEqual([...first.finite.slice(0, 5)], [1, 0, 0, 0, 1]);
    assert.equal(
      new DataView(first.raw.buffer).getBigUint64(8, true),
      0x7ff8000000001234n,
    );
    assert.equal(last.rowStart, 2);
    assert.equal(last.rows, 1);
    assert.equal(last.done, true);
    const reads = s.reads;
    assert.equal(await c.read(), null);
    assert.equal(await c.read(), null);
    assert.equal(s.reads, reads);
  } finally {
    await c.close();
  }
});
test("snapshot isolates memory input and source identity from later caller mutations", async () => {
  const b = bsf(),
    identity = { ...source },
    c = await openAmtiBsf(b, { ...options, source: identity });
  b.fill(0);
  identity.targetUserId = "other";
  try {
    const r = await c.read();
    assert.equal(r.source.targetUserId, "authorized-person");
    assert.equal(r.values[4], 4.125);
    assert.notEqual(r.source.targetUserId, r.header.main.name);
  } finally {
    await c.close();
  }
});
test("Blob reads stay lazy and respect configured batch size", async () => {
  const c = await openAmtiBsf(new Blob([bsf()]), { ...options, batchRows: 1 });
  try {
    assert.equal((await c.read()).rows, 1);
    assert.equal((await c.read()).rowStart, 1);
  } finally {
    await c.close();
  }
});
test("two instrument headers advance sequentially and retain all channel maps", async () => {
  const c = await openAmtiBsf(bsf({ instruments: 2, channels: 2 }), options);
  try {
    const h = c.metadata();
    assert.equal(h.channels, 4);
    assert.deepEqual(
      h.instruments.map((i) => i.ser_num),
      [100, 101],
    );
    assert.equal(h.instruments[1].chans[31], 63);
    assert.deepEqual((await c.read()).shape, [3, 4]);
  } finally {
    await c.close();
  }
});
test("other versions and header layouts reject without a guessed fallback", async () => {
  for (const b of [
    change((v) => v.setInt32(0, 100, true)),
    change((v) => v.setInt32(0, 106, true)),
    change((v) => v.setInt32(4, 964, true)),
    change((v) => v.setInt32(972, 944, true)),
  ])
    await assert.rejects(openAmtiBsf(b, options), code("unsupported"));
});
test("invalid counts,noninteger trial products and invalid rates reject explicitly", async () => {
  for (const b of [
    change((v) => v.setInt32(8, -1, true)),
    change((v) => v.setInt32(12, -1, true)),
    change((v) => v.setInt32(1004, 0, true)),
    change((v) => v.setInt32(1004, 33, true)),
    change((v) => v.setFloat64(164, 0.0001, true)),
    change((v) => v.setInt32(212, 0, true)),
  ])
    await assert.rejects(openAmtiBsf(b, options), code("format"));
});
test("truncated or trailing data never becomes fabricated rows", async () => {
  const b = bsf();
  await assert.rejects(openAmtiBsf(b.slice(0, -1), options), code("truncated"));
  const extra = new Uint8Array(b.length + 1);
  extra.set(b);
  await assert.rejects(openAmtiBsf(extra, options), code("format"));
});
test("file,memory,row,instrument and batch limits are checked before data allocation", async () => {
  await assert.rejects(
    openAmtiBsf(bsf(), { ...options, maxFileBytes: 1920 }),
    code("capacity"),
  );
  await assert.rejects(
    openAmtiBsf(bsf(), { ...options, maxMemoryBytes: 1920 }),
    code("capacity"),
  );
  await assert.rejects(
    openAmtiBsf(bsf(), { ...options, maxRows: 2 }),
    code("capacity"),
  );
  await assert.rejects(
    openAmtiBsf(bsf({ instruments: 2 }), { ...options, maxInstruments: 1 }),
    code("capacity"),
  );
  const c = await openAmtiBsf(bsf({ channels: 32 }), {
    ...options,
    maxBatchBytes: 256,
  });
  try {
    assert.equal((await c.read()).rows, 1);
  } finally {
    await c.close();
  }
});
test("configuration is inert,data-only and rejects unknown fields/accessors", () => {
  let touched = false;
  assert.throws(
    () =>
      validateAmtiBsfOptions({
        ...options,
        get maxRows() {
          touched = true;
          return 1;
        },
      }),
    code("input"),
  );
  assert.equal(touched, false);
  assert.throws(
    () => validateAmtiBsfOptions({ ...options, unknown: true }),
    code("input"),
  );
  assert.throws(
    () => validateAmtiBsfOptions({ ...options, profile: "bsf100" }),
    code("input"),
  );
  assert.equal(
    validateAmtiBsfOptions({ ...options, batchRows: undefined }).batchRows,
    256,
  );
});
test("pre-abort and uncooperative source deadlines return sanitized errors", async () => {
  const a = new AbortController();
  a.abort();
  await assert.rejects(
    openAmtiBsf(bsf(), { ...options, signal: a.signal }),
    code("aborted"),
  );
  await assert.rejects(
    openAmtiBsf(
      { size: bsf().length, read: () => new Promise(() => {}) },
      { ...options, timeoutMs: 10, closeTimeoutMs: 10 },
    ),
    code("deadline"),
  );
});
test("overlapping reads reject busy without closing the admitted reader", async () => {
  const b = bsf();
  let release;
  const s = file(b),
    base = s.read;
  s.read = async (at, n) =>
    at >= 1920
      ? new Promise((r) => {
          release = () => r(b.slice(at, at + n));
        })
      : base(at, n);
  const c = await openAmtiBsf(s, options);
  try {
    const pending = c.read();
    await new Promise((r) => setTimeout(r, 5));
    await assert.rejects(c.read(), code("busy"));
    assert.equal(c.closed, false);
    release();
    assert.equal((await pending).rows, 3);
  } finally {
    await c.close();
  }
});
test("source size drift closes before exposing data and never closes a host-owned source", async () => {
  const s = file(bsf()),
    c = await openAmtiBsf(s, options);
  s.size++;
  await assert.rejects(c.read(), code("format"));
  assert.equal(c.closed, true);
  assert.equal(s.closes, 0);
  assert.equal((await c.close()).hostSourceClosed, false);
});
test("short reads and oversized backing buffers reject without leaking source text", async () => {
  const b = bsf();
  await assert.rejects(
    openAmtiBsf(
      { size: b.length, read: async () => new Uint8Array(1) },
      options,
    ),
    code("truncated"),
  );
  await assert.rejects(
    openAmtiBsf(
      {
        size: b.length,
        read: async (at, n) =>
          new Uint8Array(new ArrayBuffer(2 * 1024 * 1024), 0, n),
      },
      options,
    ),
    (e) => e instanceof AmtiError && !e.message.includes("Doe"),
  );
});
test("empty finite recordings and explicit close do not pull data or claim source ownership", async () => {
  const s = file(bsf({ rows: 0 })),
    c = await openAmtiBsf(s, options),
    reads = s.reads;
  assert.equal(await c.read(), null);
  assert.equal(s.reads, reads);
  assert.deepEqual(await c.close(), { forced: false, hostSourceClosed: false });
  assert.throws(() => c.metadata(), code("closed"));
  await assert.rejects(c.read(), code("closed"));
  assert.equal(s.closes, 0);
});
