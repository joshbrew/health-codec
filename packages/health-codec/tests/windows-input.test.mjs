import { test } from "node:test";
import assert from "node:assert/strict";
import * as W from "../dist/local/windows-input-haptics.js";
import { windowsInputFixture } from "./windows-input-fixture.mjs";
import { proveWindowsInput } from "./windows-input-proof.mjs";
const cue = () => ({ kind: "waveform", waveform: 0, waveformFallback: 0 }),
  code = (c) => (e) => e instanceof W.WindowsInputHapticsError && e.code === c,
  tick = () => new Promise((r) => setTimeout(r, 0));
test("portable full selected InputHapticsManager/common workflow", async () =>
  assert.equal(
    (
      await proveWindowsInput(
        () => import("../dist/local/windows-input-haptics.js"),
        () => import("../dist/api/index.js"),
        () => import("./windows-input-fixture.mjs"),
      )
    ).allFourOverloads,
    true,
  ));
for (const [name, bad] of [
  ["negative waveform", { ...cue(), waveform: -1 }],
  ["overflow waveform", { ...cue(), waveform: 65536 }],
  ["fraction waveform", { ...cue(), waveform: 0.1 }],
  ["zero waveform with nonzero fallback", { ...cue(), waveformFallback: 1 }],
  ["undefined intensity", { ...cue(), intensity: undefined }],
  ["nonfinite intensity", { ...cue(), intensity: NaN }],
  ["intensity overflow", { ...cue(), intensity: 1.1 }],
  ["unknown field", { ...cue(), durationMs: 1 }],
  ["foreign kind", { ...cue(), kind: "pulse" }],
  [
    "zero duration",
    { ...cue(), kind: "duration", intensity: 1, playDurationTicks: 0 },
  ],
  [
    "unsafe numeric ticks",
    {
      ...cue(),
      kind: "duration",
      intensity: 1,
      playDurationTicks: 9007199254740992,
    },
  ],
  [
    "safe text ticks",
    { ...cue(), kind: "duration", intensity: 1, playDurationTicks: "10" },
  ],
  [
    "noncanonical ticks",
    {
      ...cue(),
      kind: "duration",
      intensity: 1,
      playDurationTicks: "+9007199254740992",
    },
  ],
  [
    "ticks overflow",
    {
      ...cue(),
      kind: "duration",
      intensity: 1,
      playDurationTicks: "9223372036854775808",
    },
  ],
  [
    "count zero",
    {
      ...cue(),
      kind: "play-count",
      intensity: 1,
      playCount: 0,
      replayPauseIntervalTicks: 0,
    },
  ],
  [
    "negative pause",
    {
      ...cue(),
      kind: "play-count",
      intensity: 1,
      playCount: 1,
      replayPauseIntervalTicks: -1,
    },
  ],
]) {
  test(name + " rejects before native output", async () => {
    const f = windowsInputFixture(),
      c = await W.connectWindowsInputHaptics({ bridge: f.bridge });
    try {
      await assert.rejects(c.play(bad), code("input"));
      assert.equal(f.calls.length, 1);
    } finally {
      await c.close();
    }
  });
}
test("request snapshot rejects getters without invoking them", async () => {
  const f = windowsInputFixture(),
    c = await W.connectWindowsInputHaptics({ bridge: f.bridge });
  let touched = 0;
  try {
    await assert.rejects(
      c.play({
        ...cue(),
        get intensity() {
          touched++;
          return 1;
        },
      }),
      code("input"),
    );
    assert.equal(touched, 0);
  } finally {
    await c.close();
  }
});
test("private capability gates survive exposed native metadata mutation", async () => {
  const f = windowsInputFixture({ state: { methods: ["waveform", "stop"] } }),
    c = await W.connectWindowsInputHaptics({ bridge: f.bridge });
  try {
    c.api.opened.state.methods.push("duration");
    await assert.rejects(
      c.play({
        kind: "duration",
        waveform: 0,
        waveformFallback: 0,
        intensity: 1,
        playDurationTicks: 1,
      }),
      code("unsupported"),
    );
    assert.equal(f.calls.length, 1);
  } finally {
    await c.close();
  }
});
test("absent API is informative setup and no playback fallback", async () => {
  const f = windowsInputFixture({
      state: {
        apiPresent: false,
        supported: false,
        methods: [],
        currentDeviceType: null,
        controller: null,
      },
    }),
    c = await W.connectWindowsInputHaptics({ bridge: f.bridge });
  try {
    await assert.rejects(c.play(cue()), code("unsupported"));
    assert.equal((await c.snapshot()).state.apiPresent, false);
  } finally {
    await c.close();
  }
});
test("native HRESULT/exception envelope survives unedited", async () => {
  const error = {
      domain: "Windows",
      hresult: -2147024809,
      className: "ArgumentException",
      description: "source message",
    },
    f = windowsInputFixture({ nativeError: error }),
    c = await W.connectWindowsInputHaptics({
      bridge: W.createWindowsInputHapticsBridge(f.host),
    });
  try {
    await assert.rejects(
      c.play(cue()),
      (e) => e.code === "native" && e.native === error,
    );
  } finally {
    await c.close();
  }
});
test("malformed receipt closes no invented completion path", async () => {
  const f = windowsInputFixture({ reply: { method: "invented" } }),
    c = await W.connectWindowsInputHaptics({ bridge: f.bridge });
  try {
    await assert.rejects(c.play(cue()), code("protocol"));
  } finally {
    await c.close();
  }
});
test("snapshot cannot retarget the native input thread", async () => {
  const f = windowsInputFixture(),
    original = f.bridge.request;
  f.bridge.request = async (m, r) => {
    const v = await original(m, r);
    if (m === "snapshot") v.state.threadId = 43;
    return v;
  };
  const c = await W.connectWindowsInputHaptics({ bridge: f.bridge });
  try {
    await assert.rejects(c.snapshot(), code("protocol"));
  } finally {
    await c.close();
  }
});
test("one pending operation and one owner per concrete bridge", async () => {
  let release;
  const f = windowsInputFixture({
      play: () => new Promise((r) => (release = r)),
    }),
    c = await W.connectWindowsInputHaptics({ bridge: f.bridge });
  const p = c.play(cue());
  await assert.rejects(c.snapshot(), code("busy"));
  await assert.rejects(
    W.connectWindowsInputHaptics({ bridge: f.bridge }),
    code("busy"),
  );
  release();
  await p;
  await c.close();
  const z = await W.connectWindowsInputHaptics({ bridge: f.bridge });
  await z.close();
});
test("late setup receives exact native cleanup after local deadline", async () => {
  let release;
  const f = windowsInputFixture({
    open: () => new Promise((r) => (release = r)),
  });
  await assert.rejects(
    W.connectWindowsInputHaptics({
      bridge: f.bridge,
      requestTimeoutMs: 5,
      closeTimeoutMs: 5,
    }),
    code("deadline"),
  );
  release();
  for (let i = 0; i < 10 && !f.calls.some((r) => r.method === "close"); i++)
    await tick();
  assert.equal(f.calls.at(-1).method, "close");
  assert.equal(f.calls.at(-1).request.session, "windows-input-1");
});
test("ambiguous false stop quarantines ownership and preserves native close response", async () => {
  const f = windowsInputFixture({ stopResult: false }),
    c = await W.connectWindowsInputHaptics({ bridge: f.bridge });
  await c.play(cue());
  assert.equal((await c.stop()).result, false);
  const r = await c.close();
  assert.equal(r.forced, true);
  assert.equal(r.native, "failed");
  assert.equal(c.api.lastNativeClose.stopResult, false);
  assert.equal(c.api.lastNativeClose.released, false);
  await assert.rejects(
    W.connectWindowsInputHaptics({ bridge: f.bridge }),
    code("busy"),
  );
});
test("successful explicit stop avoids a redundant ambiguous close stop", async () => {
  const f = windowsInputFixture(),
    c = await W.connectWindowsInputHaptics({ bridge: f.bridge });
  await c.play(cue());
  await c.stop();
  const a = c.close(),
    b = c.close();
  assert.equal(a, b);
  await a;
  assert.equal(c.api.lastNativeClose.stopResult, null);
  assert.equal(c.closeResult.forced, false);
});
test("transport abort closes the idle owner without automatic replay", async () => {
  const f = windowsInputFixture(),
    c = await W.connectWindowsInputHaptics({ bridge: f.bridge });
  f.abort();
  await c.close();
  assert.equal(c.closed, true);
  assert.deepEqual(
    f.calls.map((r) => r.method),
    ["open", "close"],
  );
});
test("invalid signal/options/clock fail before output", async () => {
  const f = windowsInputFixture();
  await assert.rejects(
    W.connectWindowsInputHaptics({
      bridge: f.bridge,
      signal: { aborted: false },
    }),
    code("input"),
  );
  assert.equal(f.calls.length, 0);
  const c = await W.connectWindowsInputHaptics({
    bridge: f.bridge,
    clock: () => NaN,
  });
  try {
    await assert.rejects(c.play(cue()), code("input"));
    assert.equal(f.calls.length, 1);
  } finally {
    await c.close();
  }
});
test("raw false/default routing does not create physical identity/support claims", async () => {
  const f = windowsInputFixture({
      result: false,
      state: { devicePresent: false, currentDeviceType: 0 },
      nullController: true,
    }),
    c = await W.connectWindowsInputHaptics({ bridge: f.bridge });
  const r = await c.play(cue());
  assert.equal(r.result, false);
  assert.equal(c.profile().state.routing, "input-thread");
  await c.close();
  assert.equal(c.closeResult.native.stopResult, null);
});
