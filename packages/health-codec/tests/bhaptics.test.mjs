import test from "node:test";
import assert from "node:assert/strict";
import {
  connectBhaptics,
  bhapticsDevice,
  readBhapticsDevices,
  readBhapticsMappings,
} from "../dist/local/bhaptics.js";
import { createHealthApi } from "../dist/api/index.js";
import { fixture, login, options, dot } from "./fixtures/bhaptics.mjs";
const calls = (s, n) => s.calls.filter((c) => c.name === n),
  tick = () => new Promise((r) => setImmediate(r));
test("scoped SDK IDs including zero, native inventory extensions, raw JSON and repeatable clean release", async () => {
  const { sdk, state } = fixture();
  const c = await connectBhaptics(options(sdk), login);
  assert.equal(c.api.sdk, sdk);
  const receipt = await c.play(dot);
  assert.deepEqual(receipt, {
    requestId: 0,
    outcome: "sdk-request-id",
    physicalOutput: "unknown",
  });
  assert.deepEqual(calls(state, "play_dot")[0].args, [
    0,
    100,
    new Int32Array([0, 50]),
    0,
  ]);
  const devices = await c.devices();
  assert.equal(devices.rawText, JSON.stringify(state.devices));
  assert.equal(devices.data[0].extension.raw, true);
  assert.equal(Object.isFrozen(devices.data[0]), true);
  assert.equal((await c.mappings()).data[0].extension[1], 2);
  assert.equal((await c.status()).requests[0].playing, true);
  const close = await c.close();
  assert.equal(close.forced, false);
  assert.equal(close.native.stopped[0].outcome, "sdk-reported-inactive");
  assert.equal(calls(state, "stop_all").length, 0);
  assert.equal(calls(state, "stop_by_request_id")[0].args[0], 0);
  assert.equal(await c.close(), close);
  const again = await connectBhaptics(options(sdk), login);
  await again.close();
});
test("signed native IDs are retained without invented success/error sentinel interpretation", async () => {
  const { sdk, state } = fixture();
  state.next = -1;
  const c = await connectBhaptics(options(sdk), login);
  assert.equal((await c.play(dot)).requestId, -1);
  await c.close();
  assert.equal(calls(state, "stop_by_request_id")[0].args[0], -1);
});
for (const [label, request] of Object.entries({
  wrongTarget: { ...dot, target: "unknown" },
  broadcast: { kind: "event", eventKey: "pulse", deviceIndex: -1 },
  wrongLayout: { ...dot, motorValues: [1] },
  fractional: { ...dot, motorValues: [1.5, 2] },
  overIntensity: { ...dot, motorValues: [101, 2] },
  duration: { ...dot, duration: 60001 },
  mismatch: {
    kind: "path",
    target: "vest",
    x: [0],
    y: [0, 1],
    intensity: [50],
    duration: 100,
  },
  coordinate: {
    kind: "path",
    target: "vest",
    x: [2],
    y: [0],
    intensity: [50],
    duration: 100,
  },
  eventNotAllowed: { kind: "event", eventKey: "other", deviceIndex: 0 },
  loopZero: {
    kind: "loop",
    eventKey: "pulse",
    deviceIndex: 0,
    interval: 0,
    maxCount: 0,
  },
  unknownField: { ...dot, hidden: 1 },
  badGloveTime: {
    kind: "glove",
    target: "glove",
    motors: Array(8).fill(10),
    playtimes: Array(8).fill(3),
    shapes: Array(8).fill(0),
    repeatCount: 1,
  },
}))
  test("reject " + label + " before dispatch", async () => {
    const { sdk, state } = fixture();
    const c = await connectBhaptics(options(sdk), login);
    await assert.rejects(c.play(request), (e) => e.code === "input");
    assert.equal(
      state.calls.filter((x) => x.name.startsWith("play_")).length,
      0,
    );
    await c.close();
  });
test("snapshot path arrays; exact Float32/Int32 native vectors, simultaneous spatial points", async () => {
  const { sdk, state } = fixture();
  const c = await connectBhaptics(options(sdk), login);
  const x = [0.1, 0.9],
    y = [0.2, 0.8],
    intensity = [30, 40];
  const pending = c.play({
    kind: "path",
    target: "vest",
    x,
    y,
    intensity,
    duration: 250,
  });
  x[0] = 1;
  y[0] = 1;
  intensity[0] = 100;
  await pending;
  assert.deepEqual(calls(state, "play_path")[0].args, [
    0,
    250,
    new Float32Array([0.1, 0.9]),
    new Float32Array([0.2, 0.8]),
    new Int32Array([30, 40]),
    0,
  ]);
  await c.close();
});
test("glove native codes and position scope; no fabricated per-index argument", async () => {
  const { sdk, state } = fixture();
  const c = await connectBhaptics(options(sdk), login);
  await c.play({
    kind: "glove",
    target: "glove",
    motors: Array(8).fill(20),
    playtimes: [1, 2, 4, 6, 8, 1, 2, 4],
    shapes: [0, 1, 2, 0, 1, 2, 0, 1],
    repeatCount: 3,
  });
  const args = calls(state, "play_glove")[0].args;
  assert.equal(args.length, 5);
  assert.equal(args[0], 8);
  assert.equal(args[4], 3);
  await c.close();
});
test("event offsets and loops preserve native argument order, bound duration including inter-play gaps", async () => {
  const { sdk, state } = fixture();
  const c = await connectBhaptics(options(sdk, { maxDurationMs: 1000 }), login);
  await c.play({
    kind: "event",
    eventKey: "pulse",
    deviceIndex: 2,
    startTime: 40,
    intensityRatio: 1.2,
    durationRatio: 2,
    offsetX: 90,
    offsetY: 0.2,
  });
  assert.deepEqual(calls(state, "play_with_start_time")[0].args, [
    "pulse",
    40,
    1.2,
    2,
    90,
    0.2,
    2,
  ]);
  await c.play({
    kind: "loop",
    eventKey: "pulse",
    deviceIndex: 0,
    interval: 50,
    maxCount: 3,
  });
  assert.deepEqual(calls(state, "play_loop")[0].args, [
    "pulse",
    1,
    1,
    0,
    0,
    50,
    3,
    0,
  ]);
  await assert.rejects(
    c.play({
      kind: "loop",
      eventKey: "pulse",
      deviceIndex: 0,
      interval: 500,
      maxCount: 3,
    }),
    (e) => e.code === "input",
  );
  await c.close();
});
test("unregistered event is not dispatched; initial SDK false is retained without hidden launch/retry/ping", async () => {
  const { sdk, state } = fixture();
  state.initial = false;
  const c = await connectBhaptics(options(sdk), login);
  assert.equal(c.api.initialized, false);
  await assert.rejects(c.play(dot), (e) => e.code === "unavailable");
  state.connected = true;
  state.mappings = [];
  await assert.rejects(
    c.play({ kind: "event", eventKey: "pulse", deviceIndex: 0 }),
    (e) => e.code === "unavailable",
  );
  assert.equal(calls(state, "retry_initialize").length, 0);
  assert.equal(calls(state, "run_bhaptics_player").length, 0);
  assert.equal(calls(state, "ping_all").length, 0);
  await c.close();
});
test("namespace exclusive; configured layouts snapshot; only owned request IDs may stop", async () => {
  const { sdk, state } = fixture(),
    o = options(sdk);
  const c = await connectBhaptics(o, login);
  o.targets.vest.motorCount = 40;
  await assert.rejects(
    connectBhaptics(options(sdk), login),
    (e) => e.code === "busy",
  );
  await c.play(dot);
  await assert.rejects(c.stop({ requestId: 55 }), (e) => e.code === "input");
  assert.equal(calls(state, "stop_by_request_id").length, 0);
  await c.stop();
  await c.close();
});
test("request capacity is bounded without background polling or silent stop/replay", async () => {
  const { sdk, state } = fixture();
  const c = await connectBhaptics(options(sdk, { maxOwnedRequests: 1 }), login);
  await c.play(dot);
  await assert.rejects(c.play(dot), (e) => e.code === "busy");
  assert.equal(calls(state, "is_playing_event_by_request_id").length, 0);
  await c.stop();
  await c.play(dot);
  await c.close();
});
test("aborted late play is drained before stop and never admitted after close", async () => {
  const { sdk, state } = fixture();
  let finish;
  sdk.play_dot = () =>
    new Promise((r) => {
      finish = (id) => {
        state.playing.add(id);
        r(id);
      };
    });
  const c = await connectBhaptics(options(sdk), login);
  const abort = new AbortController(),
    p = c.play(dot, abort.signal);
  await tick();
  abort.abort();
  await assert.rejects(p, (e) => e.code === "aborted");
  finish(7);
  const result = await c.close();
  assert.equal(result.forced, false);
  assert.equal(calls(state, "stop_by_request_id")[0].args[0], 7);
  await assert.rejects(c.play(dot), (e) => e.code === "closed");
});
test("close deadline returns promptly and blocks reuse until late scoped stop succeeds", async () => {
  const { sdk, state } = fixture();
  let finish;
  sdk.play_dot = () =>
    new Promise((r) => {
      finish = (id) => {
        state.playing.add(id);
        r(id);
      };
    });
  const c = await connectBhaptics(options(sdk, { closeTimeoutMs: 5 }), login);
  const p = c.play(dot);
  await tick();
  const closePromise = c.close();
  await assert.rejects(p, (e) => e.code === "closed");
  const receipt = await closePromise;
  assert.equal(receipt.forced, true);
  await assert.rejects(
    connectBhaptics(options(sdk), login),
    (e) => e.code === "busy",
  );
  finish(17);
  await tick();
  await tick();
  const again = await connectBhaptics(options(sdk), login);
  await again.close();
  assert.equal(receipt.forced, true);
});
test("failed scoped stop preserves diagnostics and permanently quarantines SDK namespace", async () => {
  const { sdk, state } = fixture();
  state.stopWorks = false;
  const c = await connectBhaptics(options(sdk), login);
  await c.play(dot);
  assert.equal((await c.close()).forced, true);
  assert.equal(c.api.lastNativeCloseResult.possibleOutput, true);
  assert.equal(c.api.lastNativeCloseResult.stopped[0].playing, true);
  await assert.rejects(
    connectBhaptics(options(sdk), login),
    (e) => e.code === "busy",
  );
  assert.equal(calls(state, "stop_all").length, 0);
});
test("disconnected false playing cannot confirm stop", async () => {
  const { sdk, state } = fixture();
  const c = await connectBhaptics(options(sdk), login);
  await c.play(dot);
  state.connected = false;
  const receipt = await c.close();
  assert.equal(receipt.forced, true);
  assert.equal(c.api.lastNativeCloseResult.possibleOutput, true);
  assert.equal(calls(state, "stop_by_request_id").length, 0);
});
test("unknown output ID and ambiguous dispatch errors remain quarantined", async () => {
  for (const bad of [NaN, "0", 2147483648]) {
    const { sdk } = fixture();
    sdk.play_dot = async () => bad;
    const c = await connectBhaptics(options(sdk), login);
    await assert.rejects(c.play(dot), (e) => e.code === "protocol");
    assert.equal((await c.close()).forced, true);
  }
  const { sdk } = fixture();
  const raw = { code: "native-opaque" };
  sdk.play_dot = async () => {
    throw raw;
  };
  const c = await connectBhaptics(options(sdk), login);
  await assert.rejects(c.play(dot), (e) => e.native === raw);
  assert.equal((await c.close()).forced, true);
});
test("initialization rejection closes known SDK namespace and retains original local diagnostic", async () => {
  const { sdk, state } = fixture();
  const raw = { code: "fixture-init" };
  sdk.registry_and_initialize = async () => {
    throw raw;
  };
  await assert.rejects(
    connectBhaptics(options(sdk), login),
    (e) => e.native === raw,
  );
  assert.equal(calls(state, "close").length, 1);
});
test("strict own-data arrays and JSON protocol contracts reject malformed values", async () => {
  const { sdk } = fixture();
  const c = await connectBhaptics(options(sdk), login);
  let accessed = 0;
  const arr = [0, 1];
  Object.defineProperty(arr, "0", {
    get() {
      accessed++;
      return 1;
    },
    enumerable: true,
  });
  await assert.rejects(
    c.play({ ...dot, motorValues: arr }),
    (e) => e.code === "input",
  );
  assert.equal(accessed, 0);
  await c.close();
  for (const raw of ["[{}]", '{"x":1}', "[1]", '[{"position":0,"position":1}]'])
    assert.throws(() => readBhapticsDevices(raw));
  assert.throws(() =>
    readBhapticsMappings('[{"eventName":"x","eventTime":null}]'),
  );
});
test("common handle starts with credentials, preserves raw/native interfaces and reports cleanup", async () => {
  const { sdk } = fixture();
  const definition = bhapticsDevice(options(sdk));
  const api = createHealthApi({ vest: definition }),
    d = api.device("vest");
  await d.start(login);
  assert.equal(definition.api.connection().api.sdk, sdk);
  const profile = await d.getProfile();
  assert.equal(JSON.stringify(profile).includes(login.apiKey), false);
  const played = await d.command("play", dot);
  assert.equal(played.data.requestId, 0);
  const devices = await d.getDevices();
  assert.equal(devices.data.devices[0].deviceName, "fixture vest");
  await api.close();
  assert.equal(definition.api.lastCloseResult.forced, false);
});
test("late initialization after setup deadline is closed once before namespace reuse", async () => {
  const { sdk, state } = fixture();
  let finish;
  const original = sdk.registry_and_initialize;
  sdk.registry_and_initialize = () =>
    new Promise((r) => {
      finish = r;
    });
  await assert.rejects(
    connectBhaptics(options(sdk, { requestTimeoutMs: 5 }), login),
    (e) => e.code === "deadline",
  );
  await assert.rejects(
    connectBhaptics(options(sdk), login),
    (e) => e.code === "busy",
  );
  state.connected = true;
  finish(true);
  await tick();
  await tick();
  assert.equal(calls(state, "close").length, 1);
  sdk.registry_and_initialize = original;
  const c = await connectBhaptics(options(sdk), login);
  await c.close();
});
test("abort while event metadata is pending never sends positive output", async () => {
  const { sdk, state } = fixture();
  let finish;
  sdk.get_event_time = () =>
    new Promise((r) => {
      finish = r;
    });
  const c = await connectBhaptics(options(sdk), login),
    signal = new AbortController();
  const playing = c.play(
    { kind: "event", eventKey: "pulse", deviceIndex: 0 },
    signal.signal,
  );
  await tick();
  signal.abort();
  await assert.rejects(playing, (e) => e.code === "aborted");
  finish(100);
  assert.equal((await c.close()).forced, false);
  assert.equal(calls(state, "play_with_start_time").length, 0);
});
