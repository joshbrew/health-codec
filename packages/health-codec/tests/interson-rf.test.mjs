import test from "node:test";
import assert from "node:assert/strict";
import {
  decodeIntersonRf as decode,
  IntersonRfError,
} from "../dist/local/interson.js";
const formats = ["seemore-sdk1-rf", "simpli-array-sdk2-rf"];
function frame(format, seed = 0) {
  const lines = format === "seemore-sdk1-rf" ? 241 : 127,
    bytes = new Uint8Array(lines * 2048 * 2),
    d = new DataView(bytes.buffer);
  for (let i = 0; i < bytes.length / 2; i++)
    d.setUint16(i * 2, (i + seed) & 65535, true);
  return bytes;
}
test("both pinned callback shapes preserve every signed16 pattern and line/sample order", () => {
  for (const format of formats) {
    const bytes = frame(format),
      r = decode(bytes, { format }),
      lines = format === "seemore-sdk1-rf" ? 241 : 127;
    assert.equal(r.format, format);
    assert.deepEqual(r.shape, [lines, 2048]);
    assert.equal(r.samples.length, lines * 2048);
    for (let i = 0; i < r.samples.length; i++) {
      const word = i & 65535;
      assert.equal(r.samples[i], word < 32768 ? word : word - 65536);
    }
    assert.equal(r.unit, "native-digital-counts");
    assert.equal(r.kind, "rf");
    assert.equal(r.order, "line-sample");
  }
});
test("array RF keeps both bytes;upper-byte values are not a PLUS uint8 display projection", () => {
  const b = frame("simpli-array-sdk2-rf"),
    r = decode(b, { format: "simpli-array-sdk2-rf" });
  assert.equal(r.samples[256], 256);
  assert.equal(r.samples[32768], -32768);
  assert.equal(r.samples[65535], -1);
  assert.equal(r.raw[513], 1);
});
test("visible unaligned input is snapshotted without retaining unrelated source backing", () => {
  const b = frame("simpli-array-sdk2-rf", 7),
    large = new Uint8Array(b.length + 100),
    view = large.subarray(3, b.length + 3);
  view.set(b);
  const r = decode(view, { format: "simpli-array-sdk2-rf" });
  large.fill(0);
  assert.equal(r.samples[0], 7);
  assert.equal(r.raw.byteLength, b.length);
  assert.notEqual(r.raw.buffer, large.buffer);
  assert.ok(Object.isFrozen(r));
  assert.ok(Object.isFrozen(r.shape));
  const le = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
  assert.equal(r.retainedBytes, b.length * (le ? 1 : 2));
  if (le) assert.equal(r.raw.buffer, r.samples.buffer);
});
test("explicit formats require exactly one complete callback;no guessed header,partial/trailing frame or branding fallback", () => {
  const b = frame("simpli-array-sdk2-rf");
  for (const data of [
    b.slice(0, -1),
    new Uint8Array(b.length + 1),
    new Uint8Array(),
    new Uint8Array(b.length * 2),
  ])
    assert.throws(() => decode(data, { format: "simpli-array-sdk2-rf" }), {
      code: "format",
    });
  assert.throws(() => decode(b, { format: "seemore-sdk1-rf" }), {
    code: "format",
  });
  for (const format of [undefined, "auto", "IntersonRF", "sdk2", null])
    assert.throws(() => decode(b, { format }), { code: "input" });
});
test("result budgets reject before allocation and unknown/accessor/hidden options do not run", () => {
  const b = frame("simpli-array-sdk2-rf");
  assert.throws(
    () => decode(b, { format: "simpli-array-sdk2-rf", maxRetainedBytes: 1 }),
    { code: "capacity" },
  );
  for (const maxRetainedBytes of [
    -1,
    0.5,
    NaN,
    Infinity,
    4 * 1024 ** 2 + 1,
    null,
  ])
    assert.throws(
      () => decode(b, { format: "simpli-array-sdk2-rf", maxRetainedBytes }),
      { code: "input" },
    );
  let reads = 0;
  const getter = {
    get format() {
      reads++;
      return "simpli-array-sdk2-rf";
    },
  };
  assert.throws(() => decode(b, getter), { code: "input" });
  assert.equal(reads, 0);
  for (const options of [
    { format: "simpli-array-sdk2-rf", timestamp: 1 },
    { format: "simpli-array-sdk2-rf", maxRetainedBytes: undefined },
    Object.defineProperty({}, "format", { value: "simpli-array-sdk2-rf" }),
    { format: "simpli-array-sdk2-rf", [Symbol()]: 1 },
  ])
    assert.throws(() => decode(b, options), { code: "input" });
});
test("shared sources and nonbyte inputs reject without pretending to synchronize producer memory", () => {
  const b = frame("simpli-array-sdk2-rf");
  for (const input of [
    new DataView(b.buffer),
    new Int16Array(b.buffer),
    null,
    new Uint8Array(new SharedArrayBuffer(b.length)),
  ])
    assert.throws(
      () => decode(input, { format: "simpli-array-sdk2-rf" }),
      (e) => e instanceof IntersonRfError && e.code === "input",
    );
});
test("no timestamp,sequence,rate,calibration,Q-plane or device setup is invented", () => {
  const r = decode(frame("simpli-array-sdk2-rf"), {
    format: "simpli-array-sdk2-rf",
  });
  for (const k of [
    "timestamp",
    "frameIndex",
    "sampleRate",
    "volts",
    "q",
    "start",
    "api",
  ])
    assert.equal(k in r, false);
});
test("retained frames stay independent across repeated native callback buffer reuse", () => {
  const b = frame("simpli-array-sdk2-rf"),
    a = decode(b, { format: "simpli-array-sdk2-rf" });
  b.fill(255);
  const next = decode(b, { format: "simpli-array-sdk2-rf" });
  assert.equal(a.samples[0], 0);
  assert.equal(next.samples[0], -1);
  assert.notEqual(a.raw.buffer, next.raw.buffer);
});
