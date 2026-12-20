import test from "node:test";
import assert from "node:assert/strict";
import {
  decodeMoxyConverterFrame as decode,
  createMoxyConverterDecoder as decoder,
  MoxyError,
} from "../dist/local/moxy.js";
const options = { channels: [{ channel: 1, profile: 1 }] };
// Independent fixture encoder: repeated division, not decoder's bit operations.
export function frame(
  page = [1, 2, 3, 4, 0x85, 0xf3, 0xbe, 0xa3],
  channel = 1,
) {
  return Uint8Array.from([
    33,
    48 + channel,
    ...page.flatMap((v) => [64 + (v % 16), 64 + Math.floor(v / 16)]),
    13,
    10,
  ]);
}
const fail = (fn, code) =>
  assert.throws(fn, (e) => e instanceof MoxyError && e.code === code);
test("every radio channel and native byte, exact low-nibble-first pages", () => {
  for (let c = 1; c <= 15; c++)
    for (let v = 0; v < 256; v++) {
      const p = [v, 255 - v, v, 255 - v, v, 255 - v, v, 255 - v],
        r = decode(frame(p, c));
      assert.equal(r.channel, c);
      assert.deepEqual([...r.page], p);
      assert.equal(r.muscleOxygen, undefined);
    }
});
test("native counts, scales, reserved bits, unknown units and validity", () => {
  const r = decode(frame(), options);
  assert.equal(r.muscleOxygen.thb.raw, 901);
  assert.equal(r.muscleOxygen.smo2.raw, 654);
  assert.equal(r.muscleOxygen.thb.value, 9.01);
  assert.equal(r.muscleOxygen.smo2.value, 65.4);
  assert.equal(r.muscleOxygen.thb.unit, null);
  assert.equal(r.muscleOxygen.validity, "not-defined-by-selected-manual");
  assert.equal(r.integrity, "framing-only-no-checksum");
  assert.deepEqual([...r.page], [1, 2, 3, 4, 0x85, 0xf3, 0xbe, 0xa3]);
});
test("exhaustive 12-bit tHb and 10-bit SmO2 including unspecified all-one codes", () => {
  for (let n = 0; n < 4096; n++) {
    const r = decode(
      frame([
        1,
        0xff,
        0xff,
        0xff,
        n % 256,
        240 + Math.floor(n / 256),
        255,
        255,
      ]),
      options,
    ).muscleOxygen;
    assert.equal(r.thb.raw, n);
    assert.equal(r.smo2.raw, 1023);
    assert.equal(r.smo2.inDocumentedDisplayRange, false);
  }
  for (let n = 0; n < 1024; n++) {
    const r = decode(
      frame([1, 0, 0, 0, 255, 255, 63 + (n % 4) * 64, Math.floor(n / 4)]),
      options,
    ).muscleOxygen;
    assert.equal(r.smo2.raw, n);
    assert.equal(r.smo2.inDocumentedDisplayRange, n <= 1000);
    assert.equal(r.thb.raw, 4095);
  }
});
test("projection requires explicit profile and page; all other pages stay raw", () => {
  assert.equal(decode(frame()).muscleOxygen, undefined);
  for (let p = 0; p < 9; p++)
    assert.equal(
      !!decode(frame(), { channels: [{ channel: 1, profile: p }] })
        .muscleOxygen,
      p === 1,
    );
  for (let p = 0; p < 256; p++)
    assert.equal(
      !!decode(frame([p, 0, 0, 0, 0, 0, 0, 0]), options).muscleOxygen,
      p === 1,
    );
});
test("raw and page ownership, offset input, frozen assignment snapshots", () => {
  const bytes = new Uint8Array(24);
  bytes.set(frame(), 2);
  const r = decode(bytes.subarray(2, 22), options);
  bytes.fill(0);
  assert.equal(r.raw[0], 33);
  r.raw.fill(0);
  assert.equal(r.page[0], 1);
  const opts = { channels: [{ channel: 1, profile: 1 }] },
    d = decoder(opts);
  opts.channels[0].profile = 2;
  d.feed(frame(), (r) => {
    assert.equal(r.assignment.profile, 1);
    assert.ok(Object.isFrozen(r.assignment));
  });
});
test("every split boundary and one-byte streaming", () => {
  for (let split = 1; split < 20; split++) {
    const d = decoder(),
      out = [];
    assert.equal(
      d.feed(frame().slice(0, split), (r) => {
        out.push(r);
      }),
      split,
    );
    assert.equal(d.stats().pendingBytes, split);
    d.feed(frame().slice(split), (r) => {
      out.push(r);
    });
    d.finish();
    assert.equal(out.length, 1);
  }
  const d = decoder();
  let count = 0;
  for (const b of frame())
    d.feed(Uint8Array.of(b), () => {
      count++;
    });
  assert.equal(count, 1);
});
test("coalesced frames obey synchronous consumed-prefix backpressure", () => {
  const d = decoder(),
    bytes = Uint8Array.from([...frame(), ...frame(), ...frame()]);
  let count = 0;
  assert.equal(
    d.feed(bytes, () => {
      count++;
      return false;
    }),
    20,
  );
  assert.equal(
    d.feed(bytes.subarray(20), () => {
      count++;
      return false;
    }),
    20,
  );
  assert.equal(
    d.feed(bytes.subarray(40), () => {
      count++;
    }),
    20,
  );
  assert.equal(count, 3);
  assert.deepEqual(d.stats(), {
    consumedBytes: 60,
    acceptedFrames: 3,
    framingErrors: 0,
    discardedBytes: 0,
    pendingBytes: 0,
    faulted: false,
  });
});
test("every invalid framing position rejects; channel zero is not radio channel one", () => {
  for (let i = 0; i < 20; i++) {
    const b = frame();
    b[i] = 0;
    fail(() => decode(b), "format");
  }
  for (const b of [0x30, 0x40]) {
    const v = frame();
    v[1] = b;
    fail(() => decode(v), "format");
  }
  for (const n of [0, 19, 21]) fail(() => decode(new Uint8Array(n)), "format");
});
test("strict faults persist until explicit reset; finish never pads partial data", () => {
  const d = decoder();
  fail(() => d.feed(Uint8Array.of(0), () => {}), "format");
  assert.equal(d.stats().faulted, true);
  fail(() => d.feed(frame(), () => {}), "state");
  fail(() => d.finish(), "state");
  d.reset();
  assert.equal(d.stats().consumedBytes, 0);
  d.feed(frame().slice(0, 19), () => {});
  fail(() => d.finish(), "truncated");
  d.reset();
  d.feed(frame(), () => {});
  d.finish();
});
test("explicit resync counts noise and restarts at a new bang inside corrupt input", () => {
  const d = decoder({ corruption: "resync" });
  let n = 0;
  d.feed(Uint8Array.from([0, 0, 33, 49, 64, ...frame()]), () => {
    n++;
  });
  d.finish();
  assert.equal(n, 1);
  assert.equal(d.stats().discardedBytes, 5);
  assert.equal(d.stats().framingErrors, 3);
  assert.equal(d.stats().consumedBytes, 25);
});
test("bounded chunk rejection is atomic, shared buffers and wrong inputs rejected", () => {
  const d = decoder({ maxChunkBytes: 19 });
  fail(() => d.feed(frame(), () => {}), "capacity");
  assert.equal(d.stats().consumedBytes, 0);
  fail(() => decode([1, 2]), "input");
  fail(
    () => d.feed(new Uint8Array(new SharedArrayBuffer(2)), () => {}),
    "input",
  );
  fail(() => d.feed(Uint8Array.of(33), null), "input");
  for (const n of [0, -1, 1.5, 1048577, NaN, Infinity, null])
    fail(() => decoder({ maxChunkBytes: n }), "input");
  for (const c of ["repair", null])
    fail(() => decoder({ corruption: c }), "input");
});
test("channel configuration is bounded, unique and data-only; no accessor execution", () => {
  for (const channels of [
    [{ channel: 0, profile: 1 }],
    [{ channel: 16, profile: 1 }],
    [{ channel: 1, profile: 9 }],
    [
      { channel: 1, profile: 1 },
      { channel: 1, profile: 2 },
    ],
    Array(16),
    [{}],
  ])
    fail(() => decoder({ channels }), "input");
  let ran = false;
  fail(
    () =>
      decoder({
        get channels() {
          ran = true;
          return [];
        },
      }),
    "input",
  );
  assert.equal(ran, false);
  fail(
    () =>
      decoder({
        channels: [
          {
            channel: 1,
            get profile() {
              ran = true;
              return 1;
            },
          },
        ],
      }),
    "input",
  );
  assert.equal(ran, false);
  fail(() => decoder({ other: true }), "input");
  fail(() => decode(frame(), { maxChunkBytes: 20 }), "input");
});
test("callback errors fault the decoder; reentrancy cannot corrupt partial state", () => {
  const d = decoder(),
    boom = new Error("callback");
  assert.throws(
    () =>
      d.feed(frame(), () => {
        throw boom;
      }),
    (e) => e === boom,
  );
  assert.equal(d.stats().acceptedFrames, 1);
  assert.equal(d.stats().faulted, true);
  d.reset();
  d.feed(frame(), () => {
    fail(() => d.reset(), "state");
    fail(() => d.finish(), "state");
    fail(() => d.feed(frame(), () => {}), "state");
  });
  d.finish();
  fail(() => d.feed(frame(), () => 42), "input");
  assert.equal(d.stats().faulted, true);
});
test("100000 frames retain no history and one fixed partial buffer", () => {
  const d = decoder(options),
    bytes = frame();
  let count = 0;
  for (let i = 0; i < 100000; i++)
    d.feed(bytes, () => {
      count++;
    });
  d.finish();
  assert.equal(count, 100000);
  assert.equal(d.stats().pendingBytes, 0);
  assert.equal(d.stats().consumedBytes, 2000000);
});
