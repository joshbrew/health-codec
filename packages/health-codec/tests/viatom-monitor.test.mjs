import test from "node:test";
import assert from "node:assert/strict";
import {
  createViatomDeltaDecoder,
  decodeViatomMonitorLive,
  createViatomDecoder,
  encodeViatomRequest,
  ViatomError,
} from "../dist/local/viatom.js";
import {
  compressedFixture,
  monitorPayload,
} from "./fixtures/viatom-monitor.mjs";
import { reply } from "./fixtures/viatom.mjs";
const code = (c) => (e) => e instanceof ViatomError && e.code === c;
for (const channels of [1, 4, 8])
  test(`delta ${channels} lanes preserve counts across every chunk boundary`, () => {
    const f =
      channels === 1
        ? {
            wire: Uint8Array.of(
              128,
              0x18,
              0xfc,
              127,
              0,
              129,
              255,
              0,
              128,
              255,
              127,
            ),
            values: [-1000, -873, -1255, -1255, 32767],
          }
        : compressedFixture(channels);
    for (let split = 0; split <= f.wire.length; split++) {
      const d = createViatomDeltaDecoder({ channels }),
        a = d.push(f.wire.slice(0, split)),
        b = d.push(f.wire.slice(split));
      assert.deepEqual([...a.values, ...b.values], f.values);
      assert.equal(d.finish().frames, f.values.length / channels);
      assert.deepEqual([...a.invalid, ...b.invalid], f.values.map(v=>v===32767?1:0));
      assert.equal(d.finish().inputBytes, f.wire.length);
      assert.throws(() => d.push(Uint8Array.of(1)), code("closed"));
    }
  });
test("delta mixed absolute masks and signed deltas preserve predictor order and signed wrapping", () => {
  const d = createViatomDeltaDecoder({ channels: 4 }),
    r = d.push(
      Uint8Array.of(
        128,
        15,
        255,
        127,
        0,
        128,
        1,
        0,
        255,
        255,
        1,
        255,
        127,
        129,
        128,
        5,
        0,
        128,
        128,
        255,
        127,
        128,
      ),
    );
  assert.deepEqual(
    Array.from(r.values),
    [
      32767, -32768, 1, -1, -32768, 32767, 128, -128, -32768, 32639, 32767,
      -256,
    ],
  );
  assert.equal(d.finish().frames, 3);
});
test("delta truncation,mid-frame resync markers and caps fail closed without partial frame output", () => {
  for (const wire of [[128], [128, 0], [128, 1, 3], [1, 2], [1, 128]]) {
    const d = createViatomDeltaDecoder({ channels: 4 });
    try {
      d.push(Uint8Array.from(wire));
      assert.throws(() => d.finish(), code("format"));
    } catch (e) {
      assert.equal(e.code, "format");
    }
    assert.equal(d.stats().failed, true);
    assert.throws(() => d.push(new Uint8Array()), code("closed"));
  }
  const d = createViatomDeltaDecoder({ channels: 1, maxFramesPerPush: 1 });
  assert.throws(() => d.push(Uint8Array.of(1, 1)), code("capacity"));
  assert.equal(d.stats().failed, true);
  d.reset();
  assert.deepEqual(Array.from(d.push(Uint8Array.of(1)).values), [1]);
  d.finish();
  assert.throws(() => createViatomDeltaDecoder({ channels: 3 }), code("input"));
  const c = createViatomDeltaDecoder({ channels: 8, maxInputBytes: 1 });
  assert.throws(() => c.push(Uint8Array.of(0, 0)), code("capacity"));
});
test("delta outputs and predictors do not alias caller buffers and no old chunk history is retained", () => {
  const d = createViatomDeltaDecoder({ channels: 4 }),
    input = Uint8Array.of(1, 2, 3, 4),
    r = d.push(input);
  input.fill(99);
  r.values.fill(0);
  r.raw.fill(0);
  assert.deepEqual(
    Array.from(d.push(Uint8Array.of(1, 1, 1, 1)).values),
    [2, 3, 4, 5],
  );
  assert.equal(d.stats().frames, 2);
  d.finish();
});
for (const family of ["er3", "lepod"]) {
  test(`${family} exact modern parameter profile preserves all native status and raw waveform by default`, () => {
    const input = monitorPayload(family),
      copy = input.slice(),
      r = decodeViatomMonitorLive(family, input),
      p = r.parameters;
    assert.equal(r.family, family);
    assert.equal(p.heartRate, 4660);
    assert.equal(p.pulseRate, 300);
    assert.equal(p.temperatureCelsius, 36.51);
    assert.equal(p.temperatureRaw, 3651);
    assert.equal(p.perfusionIndexPercent, 2.3);
    assert.equal(p.oxygenSaturation, 97);
    assert.equal(p.recordTimeSecondsRaw, 0xfedcba98);
    assert.equal(p.batteryPercent, 85);
    assert.equal(p.startCalendar.year, 2026);
    assert.equal(p.startCalendar.interpretation, "device-local-unvalidated");
    assert.equal(r.wave.firstIndexRaw, 0xf1234567);
    assert.equal(r.wave.declaredLengthRaw, 99);
    assert.equal(r.wave.decoded, null);
    assert.equal(r.wave.predictorChannels, 8);
    assert.deepEqual(r.raw, copy);
    input.fill(0);
    assert.equal(p.heartRate, 4660);
    assert.equal(r.raw[12], copy[12]);
    if (family === "er3") {
      assert.equal(p.flags10, 0xbf);
      assert.equal(p.temperatureInserted, true);
      assert.equal(p.measurementStatus, 3);
      assert.equal(p.leadOff.RA, null);
      assert.equal(p.leadOff.LA, true);
      assert.equal(p.leadOff.LL, false);
      assert.equal(p.leadOff.V6, true);
      assert.equal(p.leadSerialBytes.length, 15);
    } else {
      assert.equal(p.ecgRFlag, true);
      assert.equal(p.oxygenRFlag, true);
      assert.equal(p.leadOff.RA, true);
      assert.equal(p.leadOff.LA, false);
      assert.equal(p.leadOff.LL, true);
      assert.equal(p.leadOff.RL, false);
      assert.equal(p.leadOff.V6, true);
      assert.equal(r.wave.compressionType, 3);
      assert.equal(r.wave.samplingRateCode, 5);
    }
  });
  test(`${family} explicit waveform policy preserves native lanes and invalid samples without rendered lead padding`, () => {
    const f = compressedFixture(),
      r = decodeViatomMonitorLive(family, monitorPayload(family), {
        wave: {
          codec: "delta8-mask16-v1",
          ...(family === "lepod" ? { expectedCompressionType: 3 } : {}),
          calibration: "documented-0.00244",
        },
      }),
      w = r.wave.decoded;
    assert.deepEqual(Array.from(w.values), f.values);
    assert.equal(w.channels, 8);
    assert.equal(w.frames, 2);
    assert.equal(w.channelLabels[0], "V6");
    assert.equal(w.millivolts[0], f.values[0] * 0.00244);
    assert.ok(Number.isNaN(w.millivolts[7]));
    assert.equal(w.invalid[7], 1);
    assert.equal(w.layout, "sample-interleaved");
    assert.equal(r.wave.declaredLengthRaw, 99);
    const four = decodeViatomMonitorLive(
      family,
      monitorPayload(family, { leadType: 3 }),
      {
        wave: {
          codec: "delta8-mask16-v1",
          ...(family === "lepod" ? { expectedCompressionType: 3 } : {}),
          calibration: "sdk-0.00244140625",
        },
      },
    ).wave.decoded;
    assert.equal(four.channels, 4);
    assert.equal(four.values.length, 8);
    assert.equal(four.channelMillivoltsPerCount[0], null);
    assert.equal(four.channelMillivoltsPerCount[3], null);
    assert.ok(Number.isNaN(four.millivolts[0]));
    assert.equal(four.millivolts[1], four.values[1] * 0.00244140625);
  });
  test(`${family} unknown lead/status/calendar values survive preservation and unsafe decoding rejects explicitly`, () => {
    const b = monitorPayload(family, { leadType: 255 }),
      r = decodeViatomMonitorLive(family, b);
    assert.equal(r.parameters.leadType, 255);
    assert.equal(r.wave.predictorChannels, null);
    assert.equal(r.wave.decoded, null);
    assert.throws(
      () =>
        decodeViatomMonitorLive(family, b, {
          wave: { codec: "delta8-mask16-v1", ...(family === "lepod" ? { expectedCompressionType: 3 } : {}) },
        }),
      code("unsupported"),
    );
    for (const compressed of [Uint8Array.of(128), Uint8Array.of(1, 2)])
      assert.throws(
        () =>
          decodeViatomMonitorLive(
            family,
            monitorPayload(family, { compressed }),
            {
              wave: {
                codec: "delta8-mask16-v1",
                ...(family === "lepod" ? { expectedCompressionType: 3 } : {}),
              },
            },
          ),
        code("format"),
      );
  });
  test(`${family} standalone A5 frame codec preserves explicitly selected family and command bytes`, () => {
    const req = encodeViatomRequest(family, 6, 2),
      decoder = createViatomDecoder(family),
      b = reply("oxy2", 6, 2, monitorPayload(family));
    assert.equal(req[1], 6);
    assert.equal(decoder.push(b)[0].family, family);
  });
}
test("monitor policy requires exact Lepod compression declaration and rejects old ER3 layouts", () => {
  for (const wave of [
    { codec: "delta8-mask16-v1" },
    { codec: "delta8-mask16-v1", expectedCompressionType: 2 },
  ])
    assert.throws(() =>
      decodeViatomMonitorLive("lepod", monitorPayload("lepod"), { wave }),
    );
  assert.throws(
    () =>
      decodeViatomMonitorLive("er3", monitorPayload(), {
        wave: { codec: "delta8-mask16-v1", expectedCompressionType: 0 },
      }),
    code("input"),
  );
  assert.throws(
    () => decodeViatomMonitorLive("er3", new Uint8Array(22)),
    code("capacity"),
  );
  assert.throws(
    () => decodeViatomMonitorLive("er1", monitorPayload()),
    code("input"),
  );
  assert.throws(
    () =>
      decodeViatomMonitorLive("er3", monitorPayload(), {
        wave: { codec: "other" },
      }),
    code("input"),
  );
});
