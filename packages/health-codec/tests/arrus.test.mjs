import test from "node:test";
import assert from "node:assert/strict";
import {
  decodeUltrasoundFrame,
  encodeUltrasoundFrame,
  ultrasoundSamples,
  ultrasoundConnection,
  arrusDevice,
  UltrasoundError,
} from "../dist/clinical/arrus.js";
import { createHealthApi } from "../dist/api/index.js";
import { header, metadata, json, samples, source } from "./fixtures/arrus.mjs";
const decode = (h = header(), s = samples(), o) =>
  decodeUltrasoundFrame(json(h), s, o);
const error = (code) => (e) => e instanceof UltrasoundError && e.code === code;
test("owned RF bytes, source metadata, exact special values, strides and C-order samples", () => {
  const m = json(header()),
    s = samples(),
    f = decodeUltrasoundFrame(m, s);
  m.fill(0);
  s.fill(0);
  assert.deepEqual([...ultrasoundSamples(f)], [-32768, -1, 0, 1, 7, 32767]);
  assert.deepEqual(f.strides, [6, 3, 1]);
  assert.equal(
    f.header.native.context.raw_sequence.ops[0].tx.focus.$float,
    "inf",
  );
  assert.equal(
    f.header.native.context.custom_data.counter.$integer,
    "9007199254740993",
  );
  assert.ok(Object.isFrozen(f.header.native));
  assert.equal(f.header.sampleRateHz, 65e6);
});
for (const [dtype, native, ctor] of [
  ["i16", "<i2", Int16Array],
  ["u16", ">u2", Uint16Array],
  ["f32", "<f4", Float32Array],
  ["f64", "<f8", Float64Array],
  ["c64", "<c8", Float32Array],
  ["c128", "<c16", Float64Array],
])
  test("wire scalar layout " + dtype, () => {
    const complex = dtype[0] === "c",
      shape = [2],
      values = complex ? [1, -2, 3, -4] : [1, 2],
      bytes = new Uint8Array(new ctor(values).buffer),
      h = header({
        dtype,
        kind: complex ? "iq" : "rf",
        shape,
        axes: ["sample"],
        native: metadata(native, shape, complex),
      }),
      f = decode(h, bytes);
    assert.deepEqual([...ultrasoundSamples(f)], values);
    const out = ultrasoundSamples(f);
    out.fill(0);
    assert.equal(ultrasoundSamples(f)[0], 1);
  });
test("explicit integer IQ component axis remains in its supplied order", () => {
  const shape = [3, 2],
    h = header({
      kind: "iq",
      shape,
      axes: ["sample", "iq"],
      native: metadata("<i2", shape, true),
    });
  assert.deepEqual(decode(h).strides, [2, 1]);
});
test("NaN, infinity and signed zero sample bits survive the bridge without JSON conversion", () => {
  const shape = [3],
    f = decode(
      header({
        dtype: "f32",
        shape,
        axes: ["sample"],
        native: metadata("<f4", shape),
      }),
      new Uint8Array(new Float32Array([NaN, Infinity, -0]).buffer),
    ),
    v = ultrasoundSamples(f);
  assert.ok(Number.isNaN(v[0]));
  assert.equal(v[1], Infinity);
  assert.ok(Object.is(v[2], -0));
});
test("unknown host/native fields retained and no assumed clock/unit", () => {
  const h = header({
    extensions: { owner: "synthetic" },
    sampleRateHz: undefined,
  });
  h.native.context.extra = { calibration: "unverified" };
  const f = decode(h);
  assert.equal(f.header.extensions.owner, "synthetic");
  assert.equal(f.header.native.context.extra.calibration, "unverified");
  assert.equal(f.header.clock, undefined);
  assert.equal(f.header.unit, undefined);
});
for (const [name, change, code] of [
  ["protocol", (h) => (h.protocol = "arrus-native"), "unsupported"],
  ["source", (h) => (h.source = "other"), "unsupported"],
  ["kind", (h) => (h.kind = "bmode"), "unsupported"],
  ["dtype", (h) => (h.dtype = "i64"), "unsupported"],
  ["layout", (h) => (h.layout = "calibrated"), "unsupported"],
  ["counter", (h) => (h.sequenceIndex = "01"), "format"],
  ["counter length", (h) => (h.sequenceIndex = "1".repeat(33)), "format"],
  ["drop counter", (h) => (h.droppedBefore = "-1"), "format"],
  ["source version", (h) => (h.sourceVersion = ""), "format"],
  ["shape", (h) => (h.shape = [1, 2, 4]), "bounds"],
  ["zero dimension", (h) => (h.shape = [0, 2, 3]), "bounds"],
  [
    "huge dimension",
    (h) => (h.shape = [Number.MAX_SAFE_INTEGER, 2, 3]),
    "bounds",
  ],
  ["axes length", (h) => (h.axes = ["sample"]), "format"],
  [
    "duplicate axes",
    (h) => (h.axes = ["sample", "sample", "channel"]),
    "format",
  ],
  [
    "missing sample axis",
    (h) => (h.axes = ["batch", "tx", "channel"]),
    "format",
  ],
  ["RF iq axis", (h) => (h.axes = ["iq", "channel", "sample"]), "format"],
  ["rate", (h) => (h.sampleRateHz = 0), "format"],
  ["native shape", (h) => (h.native.input_shape = [6]), "format"],
  ["native dtype", (h) => (h.native.dtype = "<f8"), "format"],
  ["native iq", (h) => (h.native.is_iq_data = true), "format"],
  [
    "missing tx fields",
    (h) => delete h.native.context.raw_sequence.ops[0].tx.delays,
    "format",
  ],
  [
    "missing probe fields",
    (h) => delete h.native.context.device.probe.model.lens,
    "format",
  ],
  [
    "rounded metadata integer",
    (h) => (h.native.version = 9007199254740992),
    "format",
  ],
  [
    "unknown native snapshot",
    (h) => delete h.native.context.raw_sequence,
    "format",
  ],
])
  test("reject " + name, () => {
    const h = header();
    change(h);
    assert.throws(() => decode(h), error(code));
  });
test("multiple probes and tagged multi-transmitter sets are preserved", () => {
  const h = header(),
    d = h.native.context.device,
    op = h.native.context.raw_sequence.ops[0];
  d.probe = [d.probe, d.probe];
  op.tx = { $set: [op.tx] };
  assert.equal(decode(h).header.native.context.device.probe.length, 2);
});
for (const [name, m, o, code] of [
  ["UTF8", new Uint8Array([255]), {}, "format"],
  ["invalid JSON", json("{"), {}, "unsupported"],
  ["depth", json({ a: [[[[1]]]] }), { maxDepth: 3 }, "bounds"],
  ["values", json(header()), { maxValues: 8 }, "bounds"],
  ["metadata bytes", json(header()), { maxMetadataBytes: 20 }, "bounds"],
])
  test("bounded metadata " + name, () =>
    assert.throws(() => decodeUltrasoundFrame(m, samples(), o), error(code)),
  );
test("frame prefix roundtrip and fragmented/coalesced stream are demand-driven", async () => {
  const packet = encodeUltrasoundFrame(decode()),
    both = new Uint8Array(packet.length * 2);
  both.set(packet);
  both.set(packet, packet.length);
  const s = source(both, 11),
    c = ultrasoundConnection(s);
  assert.equal(s.position, 0);
  assert.equal((await c.read()).header.sequenceIndex, "0");
  assert.equal(s.position, packet.length);
  await c.read();
  assert.equal(await c.read(), null);
  assert.equal(c.closed, true);
  assert.equal(s.closed, true);
});
test("malformed metadata rejects before reading or allocating a declared large payload", async () => {
  const m = json(header({ kind: "unknown" })),
    prefix = new Uint8Array(16 + m.length);
  prefix.set(new TextEncoder().encode("HCUA0001"));
  new DataView(prefix.buffer).setUint32(8, m.length, true);
  new DataView(prefix.buffer).setUint32(12, 67108864, true);
  prefix.set(m, 16);
  const s = source(prefix, 65536),
    c = ultrasoundConnection(s);
  await assert.rejects(c.read(), error("unsupported"));
  assert.equal(s.position, prefix.length);
});
for (const [name, mutate, code] of [
  ["magic", (b) => (b[0] = 0), "unsupported"],
  [
    "zero metadata",
    (b) => new DataView(b.buffer).setUint32(8, 0, true),
    "bounds",
  ],
  [
    "oversize payload",
    (b) => new DataView(b.buffer).setUint32(12, 1073741825, true),
    "bounds",
  ],
])
  test("prefix " + name + " rejected before payload read", async () => {
    const b = encodeUltrasoundFrame(decode());
    mutate(b);
    const s = source(b, 16),
      c = ultrasoundConnection(s);
    await assert.rejects(c.read(), error(code));
    assert.equal(s.position, 16);
  });
for (const cut of [1, 15, 16, 25])
  test("partial EOF " + cut, async () => {
    const b = encodeUltrasoundFrame(decode()).slice(0, cut),
      c = ultrasoundConnection(source(b));
    await assert.rejects(c.read(), error("truncated"));
  });
test("one source cursor, one pending read, explicit close unblocks", async () => {
  let pending;
  const s = {
      read() {
        return new Promise((r) => (pending = r));
      },
      async close() {
        pending?.(null);
      },
    },
    c = ultrasoundConnection(s);
  assert.throws(() => ultrasoundConnection(s), error("ownership"));
  const read = c.read();
  await assert.rejects(c.read(), error("busy"));
  await c.close();
  await assert.rejects(read, error("closed"));
});
test("active deadline fences an uncooperative source and closes exactly once", async () => {
  let n = 0;
  const c = ultrasoundConnection(
    {
      async read() {
        return new Promise(() => {});
      },
      async close() {
        n++;
      },
    },
    { timeoutMs: 10 },
  );
  await assert.rejects(c.read(), error("timeout"));
  await c.close();
  assert.equal(n, 1);
});
test("per-read abort closes the owned source", async () => {
  const a = new AbortController(),
    c = ultrasoundConnection({
      async read() {
        return new Promise(() => {});
      },
      async close() {},
    });
  const r = c.read(a.signal);
  a.abort();
  await assert.rejects(r, error("aborted"));
  assert.equal(c.closed, true);
});
test("generic getImaging and finite stream preserve exact raw frame and native api", async () => {
  const p = encodeUltrasoundFrame(decode()),
    api = createHealthApi({
      us: arrusDevice({ connect: async () => ultrasoundConnection(source(p)) }),
    }),
    us = await api.start("us");
  const r = await us.getImaging();
  assert.equal(r.status, "ok");
  assert.equal(r.data.imaging.header.kind, "rf");
  assert.ok(us.api.connection().api.source);
  assert.equal(us.specific, undefined);
  const eof = await us.getImaging();
  assert.equal(eof.data.imaging, null);
  await api.close();
});
