import test from "node:test";
import assert from "node:assert/strict";
import { decodeCephasonicsChcap12 as decode } from "../dist/local/cephasonics.js";
import { encodeChcap } from "./cephasonics-fixture.mjs";
test("all4096 signed12 patterns in all four nibble positions and every physical channel", () => {
  const input = encodeChcap(1, 4096, (_, c, s) => ((s + c * 61) & 4095) - 2048),
    r = decode(input, { beams: 1, samples: 4096 });
  assert.deepEqual(r.shape, [1, 64, 4096]);
  for (let c = 0; c < 64; c++)
    for (let s = 0; s < 4096; s++)
      assert.equal(r.samples[c * 4096 + s], ((s + c * 61) & 4095) - 2048);
  assert.equal(r.unit, "native-adc-counts");
  assert.equal(r.order, "beam-channel-sample");
  assert.equal(r.format, "supra-cephasonics-chcap64-packed12");
});
test("multiple beams,sample-fast rows and swapped16-channel blocks retain exact identities", () => {
  const raw = encodeChcap(3, 7, (b, c, s) => b * 500 + c * 7 + s),
    r = decode(raw, { beams: 3, samples: 7 });
  for (let b = 0; b < 3; b++)
    for (let c = 0; c < 64; c++)
      for (let s = 0; s < 7; s++)
        assert.equal(r.samples[(b * 64 + c) * 7 + s], b * 500 + c * 7 + s);
  assert.equal(r.samples[16 * 7], 16 * 7);
  assert.equal(r.samples[32 * 7], 32 * 7);
  assert.equal(r.reusedOutput, false);
});
test("nonzero source offsets and Uint8/Buffer views do not retain unrelated backing bytes", () => {
  const bytes = encodeChcap(1, 2, (_, c, s) => c - s),
    backing = new Uint8Array(500);
  backing.set(bytes, 17);
  const r = decode(backing.subarray(17, 17 + bytes.length), {
    beams: 1,
    samples: 2,
  });
  assert.equal(r.raw.buffer.byteLength, bytes.length);
  assert.deepEqual(r.raw, bytes);
  backing.fill(0);
  assert.equal(r.samples[63 * 2 + 1], 62);
  assert.equal(r.raw[1], bytes[1]);
  assert.ok(Object.isFrozen(r));
  assert.ok(Object.isFrozen(r.shape));
});
test("explicit output reuse is allocation-free for decoded values and caller-visible for prior views", () => {
  const output = new Int16Array(64),
    a = decode(
      encodeChcap(1, 1, () => 7),
      { beams: 1, samples: 1, output },
    );
  assert.equal(a.samples, output);
  assert.equal(a.reusedOutput, true);
  const b = decode(
    encodeChcap(1, 1, () => -8),
    { beams: 1, samples: 1, output },
  );
  assert.equal(a.samples[0], -8);
  assert.equal(b.samples, output);
  assert.notEqual(a.raw, b.raw);
});
test("input/output overlap is safe because source bytes are owned before the first decoded write", () => {
  const bytes = encodeChcap(1, 2, (_, c, s) => -c * 7 - s),
    backing = new ArrayBuffer(256),
    data = new Uint8Array(backing, 0, 192);
  data.set(bytes);
  const r = decode(data, {
    beams: 1,
    samples: 2,
    output: new Int16Array(backing),
  });
  assert.deepEqual(r.raw, bytes);
  for (let c = 0; c < 64; c++)
    for (let s = 0; s < 2; s++)
      assert.equal(r.samples[c * 2 + s], (-c * 7 - s) | 0);
});
test("empty axes preserve shape without iterating unbounded empty beams/samples", () => {
  for (const [beams, samples] of [
    [0, 0],
    [0, 2147483647],
    [2147483647, 0],
  ]) {
    const r = decode(new Uint8Array(), {
      beams,
      samples,
      maxValues: 0,
      maxRetainedBytes: 0,
    });
    assert.deepEqual(r.shape, [beams, 64, samples]);
    assert.equal(r.retainedBytes, 0);
  }
});
test("shape products and full retained backing budgets are checked before allocation/output writes", () => {
  assert.throws(
    () => decode(new Uint8Array(), { beams: 2147483647, samples: 2147483647 }),
    { code: "capacity" },
  );
  const bytes = encodeChcap(1, 1, () => 4),
    output = new Int16Array(64).fill(11);
  assert.throws(
    () => decode(bytes, { beams: 1, samples: 1, maxValues: 63, output }),
    { code: "capacity" },
  );
  assert.equal(output[0], 11);
  const big = new Int16Array(new ArrayBuffer(65536), 0, 64);
  assert.throws(
    () =>
      decode(bytes, {
        beams: 1,
        samples: 1,
        output: big,
        maxRetainedBytes: 1000,
      }),
    { code: "capacity" },
  );
  assert.equal(
    decode(bytes, { beams: 1, samples: 1, maxRetainedBytes: 224 })
      .retainedBytes,
    224,
  );
  assert.throws(
    () => decode(bytes, { beams: 1, samples: 1, maxRetainedBytes: 223 }),
    { code: "capacity" },
  );
});
test("truncation,trailing bytes,noninteger shapes,unknown options and wrong output fail visibly", () => {
  for (const n of [95, 97])
    assert.throws(() => decode(new Uint8Array(n), { beams: 1, samples: 1 }), {
      code: "format",
    });
  for (const bad of [
    { beams: -1, samples: 1 },
    { beams: 1.5, samples: 1 },
    { beams: 1, samples: 1, layout: "guess" },
    { beams: 1, samples: 1, maxValues: null },
    { beams: 1, samples: 1, output: new Int16Array(65) },
  ])
    assert.throws(() => decode(new Uint8Array(96), bad), { code: "input" });
  let invoked = 0;
  assert.throws(
    () =>
      decode(new Uint8Array(96), {
        beams: 1,
        get samples() {
          invoked++;
          return 1;
        },
      }),
    { code: "input" },
  );
  assert.equal(invoked, 0);
});
test("shared producer/output buffers cannot race a native snapshot or reused decode", () => {
  assert.throws(
    () =>
      decode(new Uint8Array(new SharedArrayBuffer(96)), {
        beams: 1,
        samples: 1,
      }),
    { code: "input" },
  );
  assert.throws(
    () =>
      decode(new Uint8Array(96), {
        beams: 1,
        samples: 1,
        output: new Int16Array(new SharedArrayBuffer(128)),
      }),
    { code: "input" },
  );
});
test("4097 packets reuse one output without hidden frame history or producer mutation", () => {
  const output = new Int16Array(64);
  for (let i = 0; i < 4097; i++) {
    const data = encodeChcap(1, 1, (_, c) => ((i + c) & 4095) - 2048),
      copy = data.slice(),
      r = decode(data, { beams: 1, samples: 1, output });
    assert.equal(r.samples, output);
    assert.equal(r.samples[63], ((i + 63) & 4095) - 2048);
    assert.deepEqual(data, copy);
    assert.equal(r.retainedBytes, 224);
    assert.equal("timestamp" in r, false);
  }
});
