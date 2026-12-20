import { test } from "node:test";
import assert from "node:assert/strict";
import { MessageChannel } from "node:worker_threads";
import * as W from "../dist/local/windows-input-haptics.js";
import * as A from "../dist/local/android-view-feedback.js";
import {
  WindowsFrameWindow,
  WindowsWebViewFixture,
  windowsFramePortFixture,
  windowsFrameChannel,
} from "./windows-frame-fixture.mjs";
import { proveWindowsFrame } from "./windows-frame-proof.mjs";
const code = (c) => (e) =>
    e instanceof W.WindowsInputHapticsError && e.code === c,
  tick = () => new Promise((r) => setTimeout(r, 0));
test("portable real-channel and WebView bootstrap proof", async () =>
  assert.equal(
    (
      await proveWindowsFrame(
        () => import("../dist/local/windows-input-haptics.js"),
        () => import("./windows-frame-fixture.mjs"),
        MessageChannel,
      )
    ).readyHandshake,
    true,
  ));
test("one neutral port cache spans Windows and Android,including tombstones", () => {
  const f = windowsFramePortFixture(MessageChannel),
    h = W.createWindowsInputHapticsPortHost(f.port, f.token);
  try {
    assert.equal(W.createWindowsInputHapticsPortHost(f.port, f.token), h);
    assert.throws(
      () => A.createAndroidViewFeedbackPortHost(f.port, f.token),
      (e) => e.code === "busy",
    );
    h.close();
    assert.equal(
      W.createWindowsInputHapticsPortHost(f.port, f.token).closed,
      true,
    );
  } finally {
    h.close();
    f.close();
  }
});
test("reserved close remains available after15 retained requests", async () => {
  const f = windowsFramePortFixture(MessageChannel, { delayOpen: true }),
    h = W.createWindowsInputHapticsPortHost(f.port, f.token),
    pending = [];
  try {
    for (let i = 0; i < 15; i++)
      pending.push(h.request("open", {}).catch((e) => e));
    await assert.rejects(h.request("open", {}), code("busy"));
    assert.equal((await h.request("close", { session: "stale" })).ok, false);
    h.close();
    await Promise.all(pending);
  } finally {
    h.close();
    f.close();
  }
});
test("late open receives exact cleanup after caller deadline", async () => {
  const f = windowsFramePortFixture(MessageChannel, { delayOpen: true }),
    h = W.createWindowsInputHapticsPortHost(f.port, f.token);
  try {
    await assert.rejects(
      W.connectWindowsInputHaptics({
        bridge: W.createWindowsInputHapticsBridge(h),
        requestTimeoutMs: 5,
        closeTimeoutMs: 5,
      }),
      code("deadline"),
    );
    await f.peer.finishOpen();
    for (
      let i = 0;
      i < 8 && !f.peer.requests.some((r) => r.method === "close");
      i++
    )
      await tick();
    assert.equal(f.peer.requests.at(-1).request.session, "windows-input-1");
  } finally {
    h.close();
    f.close();
  }
});
for (const [name, body] of [
  [
    "duplicate ID",
    (f) =>
      '{"channel":"' +
      windowsFrameChannel +
      '","token":"' +
      f.token +
      '","id":1,"id":2,"reply":{"ok":true}}',
  ],
  [
    "wrong token",
    (f) =>
      JSON.stringify({
        channel: windowsFrameChannel,
        token: "wrong",
        id: 1,
        reply: { ok: true },
      }),
  ],
  [
    "unknown ID",
    (f) =>
      JSON.stringify({
        channel: windowsFrameChannel,
        token: f.token,
        id: 99,
        reply: { ok: true },
      }),
  ],
  [
    "unsafe integer",
    (f) =>
      '{"channel":"' +
      windowsFrameChannel +
      '","token":"' +
      f.token +
      '","id":1,"reply":{"ok":true,"value":9007199254740993}}',
  ],
  [
    "rounded fraction",
    (f) =>
      '{"channel":"' +
      windowsFrameChannel +
      '","token":"' +
      f.token +
      '","id":1.00000000000000000001,"reply":{"ok":true}}',
  ],
  [
    "surrogate",
    (f) =>
      '{"channel":"' +
      windowsFrameChannel +
      '","token":"' +
      f.token +
      '","id":1,"reply":{"ok":true,"value":"\\uD800"}}',
  ],
  [
    "depth limit",
    (f) =>
      '{"channel":"' +
      windowsFrameChannel +
      '","token":"' +
      f.token +
      '","id":1,"reply":{"ok":true,"value":' +
      "[".repeat(17) +
      "0" +
      "]".repeat(17) +
      "}}",
  ],
  ["size limit", () => " ".repeat(1048577)],
]) {
  test(name + " revokes its port", async () => {
    const f = windowsFramePortFixture(MessageChannel, { delayOpen: true }),
      h = W.createWindowsInputHapticsPortHost(f.port, f.token);
    try {
      const p = h.request("open", {});
      f.peer.emit(body(f));
      await assert.rejects(p, code("closed"));
      assert.equal(h.signal.aborted, true);
    } finally {
      h.close();
      f.close();
    }
  });
}
test("bootstrap requires top frame,native WebView and one arm owner", () => {
  const w = new WindowsFrameWindow(),
    v = new WindowsWebViewFixture();
  w.top = {};
  assert.throws(
    () => W.installWindowsInputHapticsBootstrap(w, { webview: v, onHost() {} }),
    code("input"),
  );
  w.top = w;
  assert.throws(
    () => W.installWindowsInputHapticsBootstrap(w, { onHost() {} }),
    code("unavailable"),
  );
  const b = W.installWindowsInputHapticsBootstrap(w, {
    webview: v,
    onHost() {},
  });
  try {
    assert.throws(
      () =>
        W.installWindowsInputHapticsBootstrap(w, { webview: v, onHost() {} }),
      code("busy"),
    );
  } finally {
    b.close();
  }
});
test("unarmed and foreign offers are ignored", () => {
  const w = new WindowsFrameWindow(),
    v = new WindowsWebViewFixture(),
    hosts = [],
    b = W.installWindowsInputHapticsBootstrap(w, {
      webview: v,
      onHost: (h) => hosts.push(h),
    });
  try {
    v.emit(
      JSON.stringify({
        channel: windowsFrameChannel,
        token: v.token,
        type: "port",
      }),
    );
    assert.equal(hosts.length, 0);
    w.__healthCodecWindowsInputBootstrap(v.token);
    v.emit(
      JSON.stringify({
        channel: windowsFrameChannel,
        token: "foreign",
        type: "port",
      }),
    );
    assert.equal(hosts.length, 0);
    v.emit(
      JSON.stringify({
        channel: windowsFrameChannel,
        token: v.token,
        type: "port",
      }),
    );
    assert.equal(hosts.length, 1);
  } finally {
    b.close();
  }
});
test("callback rejection closes its host and permits a fresh explicit offer", async () => {
  const w = new WindowsFrameWindow(),
    v = new WindowsWebViewFixture(),
    hosts = [],
    errors = [],
    b = W.installWindowsInputHapticsBootstrap(w, {
      webview: v,
      async onHost(h) {
        hosts.push(h);
        if (hosts.length === 1) throw Error("Callback");
      },
      onError: (e) => errors.push(e),
    });
  try {
    v.offer(w);
    await tick();
    assert.equal(hosts[0].closed, true);
    assert.equal(errors.length, 1);
    v.offer(w, "windows-token-000000000002");
    assert.equal(hosts[1].closed, false);
  } finally {
    b.close();
  }
});
test("retired native replies cannot close a replacement WebView host", async () => {
  const w = new WindowsFrameWindow(),
    v = new WindowsWebViewFixture(),
    hosts = [],
    b = W.installWindowsInputHapticsBootstrap(w, {
      webview: v,
      onHost: (h) => hosts.push(h),
    });
  try {
    v.offer(w);
    v.closeNative();
    v.offer(w, "windows-token-000000000002");
    v.emit(
      JSON.stringify({
        channel: windowsFrameChannel,
        token: "windows-token-000000000001",
        type: "closed",
      }),
    );
    assert.equal(hosts[1].closed, false);
  } finally {
    b.close();
  }
});
test("pagehide releases native listeners and the global arm slot", () => {
  const w = new WindowsFrameWindow(),
    v = new WindowsWebViewFixture(),
    hosts = [],
    b = W.installWindowsInputHapticsBootstrap(w, {
      webview: v,
      onHost: (h) => hosts.push(h),
    });
  v.offer(w);
  w.dispatchEvent(new Event("pagehide"));
  assert.equal(b.closed, true);
  assert.equal(hosts[0].closed, true);
  assert.equal(Object.hasOwn(w, "__healthCodecWindowsInputBootstrap"), false);
});
test("one-shot timeout and abort do not retain a bootstrap", async () => {
  const w = new WindowsFrameWindow(),
    v = new WindowsWebViewFixture();
  await assert.rejects(
    W.waitForWindowsInputHapticsHost(w, { webview: v, timeoutMs: 5 }),
    code("deadline"),
  );
  const a = new AbortController(),
    p = W.waitForWindowsInputHapticsHost(w, { webview: v, signal: a.signal });
  a.abort();
  await assert.rejects(p, code("aborted"));
  assert.equal(Object.hasOwn(w, "__healthCodecWindowsInputBootstrap"), false);
});
test("one-shot success removes the offer slot while retaining page lifetime", async () => {
  const w = new WindowsFrameWindow(),
    v = new WindowsWebViewFixture(),
    p = W.waitForWindowsInputHapticsHost(w, { webview: v });
  v.offer(w);
  const h = await p;
  assert.equal(Object.hasOwn(w, "__healthCodecWindowsInputBootstrap"), false);
  assert.equal(h.closed, false);
  w.dispatchEvent(new Event("pagehide"));
  assert.equal(h.closed, true);
});
test("native tick strings and immutable requests cross the port unchanged", async () => {
  const f = windowsFramePortFixture(MessageChannel),
    h = W.createWindowsInputHapticsPortHost(f.port, f.token);
  try {
    const c = await W.connectWindowsInputHaptics({
        bridge: W.createWindowsInputHapticsBridge(h),
      }),
      cue = {
        kind: "duration",
        waveform: 1,
        waveformFallback: 0,
        intensity: 0,
        playDurationTicks: "9223372036854775807",
      };
    const p = c.play(cue);
    cue.intensity = 1;
    await p;
    assert.equal(f.peer.requests.at(-1).request.cue.intensity, 0);
    let touched = 0;
    await assert.rejects(
      h.request("play", {
        session: "s",
        expiresAtMs: 1,
        get cue() {
          touched++;
          return {};
        },
      }),
      code("input"),
    );
    assert.equal(touched, 0);
    await c.close();
  } finally {
    h.close();
    f.close();
  }
});
