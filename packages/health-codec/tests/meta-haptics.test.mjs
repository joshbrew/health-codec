import { test } from "node:test";
import assert from "node:assert/strict";
import * as api from "../dist/local/meta-haptics.js";
import { effect, settings, setup, render } from "./meta-haptics-fixture.mjs";
const rejects = (f, code = "format") =>
  assert.throws(f, (e) => e instanceof api.MetaHapticsError && e.code === code);
test("native asset trees and exact source text retain metadata, absent fields and source precision", () => {
  const input = effect();
  delete input.signals.continuous.envelopes.frequency;
  input.metadata.author = "A";
  input.metadata.tags = ["one"];
  const text = JSON.stringify(input, null, 2),
    clip = api.readMetaHaptic(text);
  assert.equal(clip.rawText, text);
  assert.equal(clip.durationSeconds, 0.1);
  assert.equal(clip.emphasisCount, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(clip.file)), input);
  assert.equal(
    Object.hasOwn(clip.file.signals.continuous.envelopes, "frequency"),
    false,
  );
  assert.ok(Object.isFrozen(clip.file.metadata.custom.values));
  input.metadata.custom.values[2] = 99;
  assert.equal(clip.file.metadata.custom.values[2], 3);
});
test("ACF retains native field names and exact raw JSON without guessing calibration", () => {
  const input = settings(),
    text = JSON.stringify(input);
  const acf = api.readMetaHapticsAcf(text);
  assert.equal(acf.rawText, text);
  assert.deepEqual(JSON.parse(JSON.stringify(acf.file)), input);
  rejects(() => api.readMetaHapticsAcf("{metadata:{}}"));
});
test("unknown behavioral fields reject, unknown metadata survives", () => {
  for (const target of ["signals", "acf"]) {
    const v = target === "signals" ? effect() : settings();
    if (target === "signals") v.signals.position = "hand";
    else v.emphasis.extra = 1;
    rejects(() =>
      target === "signals" ? api.readMetaHaptic(v) : api.readMetaHapticsAcf(v),
    );
  }
  const e = effect();
  e.version.patch = 1;
  rejects(() => api.readMetaHaptic(e), "unsupported");
});
test("bounds reject nonfinite/unsafe numbers, duplicate JSON keys, Unicode and deep trees", () => {
  rejects(() => api.readMetaHaptic('{"version":{},"version":{}}'));
  for (const value of [NaN, Infinity, 9007199254740992, "\ud800"]) {
    const e = effect();
    e.metadata.bad = value;
    rejects(() => api.readMetaHaptic(e));
  }
  const e = effect();
  let p = e.metadata;
  for (let i = 0; i < 20; i++) p = p.child = {};
  rejects(() => api.readMetaHaptic(e), "capacity");
  rejects(() => api.readMetaHaptic(" ".repeat(4194305)), "capacity");
});
test("object snapshots never invoke getters, iterators, toJSON or prototypes", () => {
  let calls = 0;
  for (const mutate of [
    (v) =>
      Object.defineProperty(v.metadata, "x", {
        enumerable: true,
        get() {
          calls++;
          return 1;
        },
      }),
    (v) =>
      (v.metadata[Symbol.iterator] = () => {
        calls++;
      }),
    (v) =>
      (v.metadata.toJSON = () => {
        calls++;
      }),
    (v) => Object.defineProperty(v.metadata, "x", { value: 1 }),
    (v) => Object.setPrototypeOf(v.metadata, { custom: 1 }),
    (v) =>
      Object.defineProperty(v.signals.continuous.envelopes.amplitude, "0", {
        get() {
          calls++;
          return {};
        },
      }),
  ]) {
    const e = effect();
    mutate(e);
    rejects(() => api.readMetaHaptic(e));
  }
  assert.equal(calls, 0);
});
test("sparse, decorated and cyclic input cannot sneak into snapshots", () => {
  for (const mutate of [
    (v) => delete v.signals.continuous.envelopes.amplitude[0],
    (v) => (v.signals.continuous.envelopes.amplitude.extra = 1),
    (v) => (v.metadata.circular = v),
  ]) {
    const e = effect();
    mutate(e);
    assert.throws(() => api.readMetaHaptic(e), api.MetaHapticsError);
  }
});
test("amplitude duration/order/range/emphasis constraints and frequency no-overshoot enforced", () => {
  for (const mutate of [
    (e) => e.amplitude.pop(),
    (e) => (e.amplitude[1].time = -1),
    (e) => (e.amplitude[2].time = 0.01),
    (e) => (e.amplitude[2].time = 3601),
    (e) => (e.amplitude[1].amplitude = 1.1),
    (e) => (e.amplitude[1].emphasis.amplitude = 0.5),
    (e) => (e.amplitude[1].emphasis.frequency = -0.1),
    (e) => (e.frequency[1].time = 0.2),
    (e) => (e.frequency[1].time = -1),
  ]) {
    const e = effect();
    mutate(e.signals.continuous.envelopes);
    rejects(() => api.readMetaHaptic(e));
  }
});
test("ACF gain, percentage, duration, shape and ordered frequency validated", () => {
  for (const mutate of [
    (e) => (e.continuous.gain = 2),
    (e) => (e.continuous.emphasis_ducking = -1),
    (e) => (e.continuous.frequency_min = 201),
    (e) => (e.emphasis.fade_out_percent = 101),
    (e) => (e.emphasis.frequency_max.duration_ms = 60001),
    (e) => (e.emphasis.frequency_max.output_frequency = 54),
    (e) => (e.emphasis.frequency_max.shape = "unknown"),
  ]) {
    const e = settings();
    mutate(e);
    rejects(() => api.readMetaHapticsAcf(e));
  }
});
test("renderer rejects forged assets, setup hidden options and unsafe rates before work", () => {
  const opts = {
    clip: api.readMetaHaptic(effect()),
    acf: api.readMetaHapticsAcf(settings()),
    mode: "pcm",
    sampleRate: 2000,
  };
  for (const v of [
    { ...opts, clip: { ...opts.clip } },
    { ...opts, acf: { ...opts.acf } },
    { ...opts, sampleRate: 400 },
    { ...opts, sampleRate: 48001 },
    { ...opts, sampleRate: 1.5 },
    { ...opts, mode: "audio" },
  ])
    assert.throws(() => api.createMetaHapticsRenderer(v), api.MetaHapticsError);
  const v = { ...opts };
  Object.defineProperty(v, "unknown", { value: true });
  rejects(() => api.createMetaHapticsRenderer(v));
});
test("later envelope starts remain readable but are explicitly unsupported for rendering", () => {
  const e = effect();
  e.signals.continuous.envelopes.amplitude[0].time = 0.01;
  assert.equal(
    api.readMetaHaptic(e).file.signals.continuous.envelopes.amplitude[0].time,
    0.01,
  );
  rejects(() => setup(api, { clip: e }), "unsupported");
});
test("block partition cannot change signed PCM or amplitude sample clock", () => {
  for (const mode of ["pcm", "amplitude"]) {
    const e = effect();
    e.signals.continuous.envelopes.amplitude[2].time = 0.1011;
    const expected = render(setup(api, { clip: e, mode }), 1);
    assert.equal(expected.length, 203);
    for (const block of [3, 17, 64, 256, 65536])
      assert.deepEqual(render(setup(api, { clip: e, mode }), block), expected);
  }
});
test("offset/count validation leaves DSP state and unrelated buffer cells unchanged", () => {
  const r = setup(api),
    out = new Float32Array(12).fill(123);
  for (const [offset, count] of [
    [-1, 1],
    [0, -1],
    [5, 8],
    [0, 65537],
    [0.5, 1],
  ])
    rejects(() => r.renderInto(out, offset, count), "input");
  assert.equal(r.positionSamples, 0);
  assert.equal(r.renderInto(out, 2, 4), 4);
  assert.deepEqual([...out.slice(0, 2)], [123, 123]);
  assert.ok(out.slice(6).every((v) => v === 123));
  assert.equal(r.positionSamples, 4);
  assert.equal(r.renderInto(out, 12, 0), 0);
});
test("EOF adds no transient tail, reset is deterministic and close terminal/idempotent", () => {
  const r = setup(api),
    expected = render(r);
  assert.ok(r.done);
  assert.equal(r.renderInto(new Float32Array(4)), 0);
  r.reset();
  assert.equal(r.positionSamples, 0);
  assert.deepEqual(render(r, 3), expected);
  r.close();
  r.close();
  assert.ok(r.closed);
  rejects(() => r.reset(), "closed");
  rejects(() => r.renderInto(new Float32Array(1)), "closed");
  assert.throws(() => (r.sampleRate = 1), TypeError);
});
test("native short ramps include both endpoints", () => {
  const e = effect(),
    env = e.signals.continuous.envelopes;
  env.amplitude = [
    { time: 0, amplitude: 0 },
    { time: 0.005, amplitude: 1 },
  ];
  env.frequency = [];
  assert.deepEqual(
    [...render(setup(api, { clip: e, mode: "amplitude", sampleRate: 1000 }))],
    [0, 0.25, 0.5, 0.75, 1],
  );
});
test("native fade percent and ducking gain are not inverted or treated as fractions", () => {
  const e = effect();
  e.signals.continuous.envelopes.amplitude = [
    { time: 0, amplitude: 0.4, emphasis: { amplitude: 1, frequency: 0 } },
    { time: 0.01, amplitude: 0.4 },
  ];
  e.signals.continuous.envelopes.frequency = [];
  const a = settings();
  a.emphasis.frequency_min.duration_ms = 10;
  a.emphasis.frequency_max.duration_ms = 10;
  a.continuous.emphasis_ducking = 0;
  for (const fade of [0, 1, 100]) {
    a.emphasis.fade_out_percent = fade;
    const out = render(
      setup(api, { clip: e, acf: a, mode: "amplitude", sampleRate: 1000 }),
    );
    assert.equal(out[0], 1);
    assert.ok(Math.abs(out[9] - (1 - fade / 100)) < 1e-6);
  }
  a.continuous.emphasis_ducking = 1;
  a.emphasis.fade_out_percent = 0;
  assert.ok(
    Math.abs(
      render(
        setup(api, { clip: e, acf: a, mode: "amplitude", sampleRate: 1000 }),
      )[0] - 1.4,
    ) < 1e-6,
  );
});
test("unclipped mix stays available for explicit output policy", () => {
  const e = effect();
  e.signals.continuous.envelopes.amplitude = [
    { time: 0, amplitude: 1, emphasis: { amplitude: 1, frequency: 1 } },
    { time: 0.01, amplitude: 1 },
  ];
  e.signals.continuous.envelopes.frequency = [];
  const a = settings();
  a.continuous.emphasis_ducking = 1;
  assert.equal(
    render(setup(api, { clip: e, acf: a, mode: "amplitude" }))[0],
    2,
  );
});
test("empty and omitted frequency use .5, short frequency holds final value", () => {
  const a = effect(),
    b = effect();
  a.signals.continuous.envelopes.frequency = [];
  delete b.signals.continuous.envelopes.frequency;
  assert.deepEqual(
    render(setup(api, { clip: a })),
    render(setup(api, { clip: b })),
  );
  a.signals.continuous.envelopes.frequency = [
    { time: 0, frequency: 0.2 },
    { time: 0.02, frequency: 0.8 },
  ];
  b.signals.continuous.envelopes.frequency = [
    ...a.signals.continuous.envelopes.frequency,
    { time: 0.1, frequency: 0.8 },
  ];
  assert.deepEqual(
    render(setup(api, { clip: a })),
    render(setup(api, { clip: b })),
  );
});
test("same-time ramps and transients use stable last retrigger at sample boundary", () => {
  const e = effect(),
    env = e.signals.continuous.envelopes;
  env.amplitude = [
    { time: 0, amplitude: 0 },
    { time: 0, amplitude: 1, emphasis: { amplitude: 1, frequency: 0 } },
    { time: 0, amplitude: 0.5, emphasis: { amplitude: 0.5, frequency: 1 } },
    { time: 0.001, amplitude: 0.5 },
  ];
  env.frequency = [];
  const a = settings();
  a.continuous.emphasis_ducking = 0;
  assert.equal(
    api.readMetaHaptic(e).file.signals.continuous.envelopes.amplitude.length,
    4,
  );
  assert.equal(
    render(setup(api, { clip: e, acf: a, mode: "amplitude" }))[0],
    0.5,
  );
});
test("all four transient oscillator shapes produce finite distinct PCM", () => {
  const sums = new Set();
  for (const shape of ["saw", "sine", "square", "triangle"]) {
    const a = settings();
    a.emphasis.frequency_min.shape = a.emphasis.frequency_max.shape = shape;
    const out = render(setup(api, { acf: a }));
    assert.ok(out.every(Number.isFinite));
    sums.add(out.reduce((s, v) => s + v, 0));
  }
  assert.equal(sums.size, 4);
});
