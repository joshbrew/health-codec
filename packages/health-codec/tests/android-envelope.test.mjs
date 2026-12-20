import { test } from "node:test";
import assert from "node:assert/strict";
import {
  connectAndroidVibrator as connect,
  AndroidVibratorError as E,
} from "../dist/local/android-vibrator.js";
import { connectAndroidVibratorManager } from "../dist/local/android-vibrator-manager.js";
import {
  envelopeFixture as fixture,
  basicEnvelope as basic,
  waveformEnvelope as wave,
  timeline,
} from "./android-envelope-fixture.mjs";
import { proveAndroidEnvelope } from "./android-envelope-proof.mjs";
const code = (c) => (e) => e instanceof E && e.code === c;
test("portable envelope/frequency/timeline and common-handle proof", async () =>
  assert.equal(
    (
      await proveAndroidEnvelope(
        () => import("../dist/local/android-vibrator.js"),
        () => import("../dist/local/android-vibrator-manager.js"),
        () => import("../dist/api/index.js"),
        () => import("./android-envelope-fixture.mjs"),
      )
    ).allTimelineBuilderMethods,
    true,
  ));
for (const [name, effect] of [
  ["empty envelope", { kind: "basic-envelope", points: [] }],
  [
    "nonzero basic end",
    {
      kind: "basic-envelope",
      points: [{ intensity: 1, sharpness: 0, durationMs: 20 }],
    },
  ],
  [
    "zero transition",
    {
      kind: "basic-envelope",
      points: [{ intensity: 0, sharpness: 0, durationMs: 0 }],
    },
  ],
  ["sharpness overflow", { ...basic(), initialSharpness: 2 }],
  [
    "unknown point field",
    {
      kind: "basic-envelope",
      points: [{ intensity: 0, sharpness: 0, durationMs: 1, frequencyHz: 100 }],
    },
  ],
  [
    "zero frequency",
    {
      kind: "waveform-envelope",
      points: [{ amplitude: 0, frequencyHz: 0, durationMs: 1 }],
    },
  ],
  [
    "frequency float underflow",
    { ...wave(), initialFrequencyHz: Number.MIN_VALUE },
  ],
  ["frequency float overflow", { ...wave(), initialFrequencyHz: 1e100 }],
  [
    "amplitude overflow",
    {
      kind: "waveform-envelope",
      points: [{ amplitude: 2, frequencyHz: 100, durationMs: 20 }],
    },
  ],
  [
    "unsafe duration sum",
    {
      kind: "basic-envelope",
      points: [
        { intensity: 1, sharpness: 0, durationMs: Number.MAX_SAFE_INTEGER },
        { intensity: 0, sharpness: 1, durationMs: 1 },
      ],
    },
  ],
  [
    "oversized envelope",
    {
      kind: "basic-envelope",
      points: Array(257).fill({ intensity: 0, sharpness: 0, durationMs: 1 }),
    },
  ],
  ["empty timeline", { kind: "timeline", elements: [] }],
  [
    "unknown preset",
    { kind: "timeline", elements: [{ kind: "preset", id: 2, startTimeMs: 0 }] },
  ],
  [
    "negative start",
    {
      kind: "timeline",
      elements: [{ kind: "preset", id: 1, startTimeMs: -1 }],
    },
  ],
  [
    "non-envelope timeline element",
    {
      kind: "timeline",
      elements: [
        {
          kind: "envelope",
          startTimeMs: 0,
          envelope: { kind: "predefined", id: 0 },
        },
      ],
    },
  ],
  [
    "repeating event source",
    {
      kind: "timeline",
      elements: [
        {
          kind: "events",
          startTimeShiftMs: 0,
          effect: { kind: "waveform", timingsMs: [10], repeat: 0 },
        },
      ],
    },
  ],
  [
    "repeating initial source",
    {
      kind: "timeline",
      elements: [],
      initialEffect: { kind: "repeating", effect: basic() },
    },
  ],
  [
    "zero repeat cycle",
    {
      ...timeline(),
      repeat: { startTimeMs: 2000, effect: basic(), cycleDurationMs: 0 },
    },
  ],
  ["nested repeating timeline", { kind: "repeating", effect: timeline() }],
])
  test("rejects " + name + " before native output", async () => {
    const f = fixture(),
      c = await connect({ bridge: f.bridge });
    await assert.rejects(c.play({ effect }), code("input"));
    assert.equal(f.calls.length, 1);
    await c.close();
  });
test("SDK36 envelopes and SDK37.2 timeline require their actual versions", async () => {
  for (const [sdk, sdkFull, effect] of [
    [35, 3500000, basic()],
    [37, 3700000, timeline()],
    [37, 3700001, timeline()],
  ]) {
    const f = fixture({ sdk, sdkFull }),
      c = await connect({ bridge: f.bridge });
    await assert.rejects(c.play({ effect }), code("unsupported"));
    await assert.rejects(c.getPresetSupport([1]), code("unsupported"));
    if (sdk < 36)
      await assert.rejects(c.getFrequencyProfile(), code("unsupported"));
    assert.equal(f.calls.length, 1);
    await c.close();
  }
});
test("SDK36 waveform ends need not be rewritten to zero amplitude", async () => {
  const f = fixture({ sdk: 36, sdkFull: 3600000 }),
    c = await connect({ bridge: f.bridge });
  await c.play({ effect: wave() });
  assert.equal(f.calls[1].request.effect.points.at(-1).amplitude, 1);
  assert.equal(
    Object.hasOwn(await c.play({ effect: basic() }), "completed"),
    false,
  );
  await c.close();
});
test("omitted initial envelope values remain omitted and explicit zero is retained", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge });
  await c.play({ effect: basic() });
  assert.equal(
    Object.hasOwn(f.calls[1].request.effect, "initialSharpness"),
    false,
  );
  await c.play({ effect: { ...basic(), initialSharpness: 0 } });
  assert.equal(f.calls[2].request.effect.initialSharpness, 0);
  await c.close();
});
test("timeline order and native event-copy shifts are preserved without scheduling guesses", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge }),
    effect = timeline();
  await c.play({ effect });
  assert.deepEqual(f.calls[1].request.effect, effect);
  await c.close();
});
test("cyclic and deeply nested effect sources terminate at the same bounded depth", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge }),
    effect = { kind: "timeline", elements: [] };
  effect.initialEffect = effect;
  await assert.rejects(c.play({ effect }), code("input"));
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("timeline aggregate entry budget prevents duplicate-source expansion", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge }),
    leaf = { kind: "waveform", timingsMs: Array(4096).fill(1) },
    effect = {
      kind: "timeline",
      elements: [
        { kind: "events", startTimeShiftMs: 0, effect: leaf },
        { kind: "events", startTimeShiftMs: 10000, effect: leaf },
      ],
    };
  await assert.rejects(c.play({ effect }), code("input"));
  await c.close();
});
test("caller envelope/timeline trees are snapshotted before awaiting work", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge }),
    effect = timeline(),
    p = c.play({ effect });
  effect.elements[1].envelope.points[0].intensity = 0.9;
  effect.repeat.cycleDurationMs = 999;
  await p;
  assert.equal(
    f.calls[1].request.effect.elements[1].envelope.points[0].intensity,
    0.5,
  );
  assert.equal(f.calls[1].request.effect.repeat.cycleDurationMs, 1000);
  await c.close();
});
test("point accessors are rejected without evaluation", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge }),
    effect = basic();
  let n = 0;
  Object.defineProperty(effect.points[0], "intensity", {
    enumerable: true,
    get() {
      n++;
      return 1;
    },
  });
  await assert.rejects(c.play({ effect }), code("input"));
  assert.equal(n, 0);
  await c.close();
});
test("NaN and infinities are native results, not null or unsupported verdicts", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge }),
    r = await c.getFrequencyProfile({
      frequenciesHz: [150, 999, 150],
      minimumOutputAccelerationsGs: [0.5, 99],
    });
  assert.equal(r.resonantFrequencyHz, "NaN");
  assert.equal(r.qFactor, "Infinity");
  assert.equal(r.profile.samples[1].outputAccelerationGs, "NaN");
  assert.equal(r.profile.ranges[1].frequencyRangeHz, null);
  await c.close();
});
test("no frequency profile remains null despite requested samples", async () => {
  const f = fixture({ profileNull: true }),
    c = await connect({ bridge: f.bridge });
  const r = await c.getFrequencyProfile({ frequenciesHz: [150] });
  assert.equal(r.profile, null);
  assert.equal(r.envelope.maxSize, 0);
  await c.close();
});
test("frequency query limits and malformed floating inputs fail before native calls", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge });
  for (const request of [
    { frequenciesHz: Array(65).fill(1) },
    { frequenciesHz: [NaN] },
    { frequenciesHz: [Infinity] },
    { frequenciesHz: [-1] },
    { minimumOutputAccelerationsGs: [1e100] },
    { frequenciesHz: undefined },
  ])
    await assert.rejects(c.getFrequencyProfile(request), code("input"));
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("supported preset Duration nanoseconds stay unrounded; unsupported durations stay absent", async () => {
  const f = fixture(),
    c = await connect({ bridge: f.bridge }),
    r = await c.getPresetSupport([1, 8, 1]);
  assert.equal(r.presets[0].duration.nano, 12345678);
  assert.equal(Object.hasOwn(r.presets[1], "duration"), false);
  assert.deepEqual(
    r.presets.map((r) => r.id),
    [1, 8, 1],
  );
  await c.close();
});
test("SDK full version and capability mutation cannot bypass the private minor-version gate", async () => {
  const f = fixture({ sdkFull: 3700001 }),
    c = await connect({ bridge: f.bridge });
  c.api.opened.capabilities.sdkIntFull = 3700002;
  c.api.opened.capabilities.timelineEffects = true;
  await assert.rejects(c.play({ effect: timeline() }), code("unsupported"));
  await c.close();
});
test("SDK full major mismatch is rejected with acquired-session cleanup", async () => {
  const f = fixture({ sdk: 37, sdkFull: 3600002 });
  await assert.rejects(connect({ bridge: f.bridge }), code("protocol"));
  assert.equal(f.calls.at(-1).method, "close");
});
test("unsafe native long bounds and Duration seconds preserve canonical decimal text", async () => {
  const f = fixture(),
    original = f.bridge.request;
  f.bridge.request = async (m, r) => {
    const v = await original(m, r);
    if (m === "frequencyProfile")
      v.envelope.maxDurationMs = "9223372036854775807";
    if (m === "presetSupport")
      v.presets[0].duration.seconds = "-9223372036854775808";
    return v;
  };
  const c = await connect({ bridge: f.bridge });
  assert.equal(
    (await c.getFrequencyProfile()).envelope.maxDurationMs,
    "9223372036854775807",
  );
  assert.equal(
    (await c.getPresetSupport([1])).presets[0].duration.seconds,
    "-9223372036854775808",
  );
  await c.close();
});
test("malformed frequency and preset replies close the owner", async () => {
  for (const mode of [
    "unsafe",
    "noncanonical",
    "sparse",
    "sample",
    "nan",
    "duration",
    "false-duration",
  ]) {
    const f = fixture(),
      original = f.bridge.request;
    f.bridge.request = async (m, r) => {
      const v = await original(m, r);
      if (m === "frequencyProfile") {
        if (mode === "unsafe")
          v.envelope.maxDurationMs = Number.MAX_SAFE_INTEGER + 1;
        if (mode === "noncanonical") v.envelope.maxDurationMs = "16000";
        if (mode === "sparse")
          v.profile.frequenciesOutputAcceleration = Array(3);
        if (mode === "sample") v.profile.samples[0].frequencyHz = 999;
        if (mode === "nan") v.qFactor = NaN;
      }
      if (m === "presetSupport") {
        if (mode === "duration") v.presets[0].duration.nano = 1e9;
        if (mode === "false-duration")
          v.presets[0] = {
            id: 1,
            supported: false,
            duration: { seconds: 0, nano: 0 },
          };
      }
      return v;
    };
    const c = await connect({ bridge: f.bridge });
    await assert.rejects(
      ["duration", "false-duration"].includes(mode)
        ? c.getPresetSupport([1])
        : c.getFrequencyProfile({ frequenciesHz: [150] }),
      code("protocol"),
    );
    assert.equal(c.closed, true);
    await c.close();
  }
});
test("manager queries retain explicit/default target and reject target substitutions", async () => {
  const f = fixture({ manager: true }),
    original = f.bridge.request;
  let corrupt = false;
  f.bridge.request = async (m, r) => {
    const v = await original(m, r);
    return corrupt && m === "frequencyProfile" ? { ...v, vibratorId: 7 } : v;
  };
  const c = await connectAndroidVibratorManager({ bridge: f.bridge });
  assert.equal((await c.getFrequencyProfile("default")).vibratorId, "default");
  assert.equal((await c.getPresetSupport(0, [1])).vibratorId, 0);
  corrupt = true;
  await assert.rejects(c.getFrequencyProfile(0), code("protocol"));
  await c.close();
});
