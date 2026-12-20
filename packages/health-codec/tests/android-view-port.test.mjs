import { test } from "node:test";
import assert from "node:assert/strict";
import { MessageChannel } from "node:worker_threads";
import * as m from "../dist/local/android-view-feedback.js";
import { androidViewFixture } from "./android-view-fixture.mjs";
import {
  viewPortFixture,
  BootstrapWindow,
  tick,
} from "./android-view-port-fixture.mjs";
import { proveAndroidViewPort } from "./android-view-port-proof.mjs";
const channel = "health-codec.android-view-feedback",
  make = (options) =>
    viewPortFixture(
      MessageChannel,
      m.androidViewFeedbackConstants,
      androidViewFixture,
      options,
    ),
  code = (c) => (e) => e instanceof m.AndroidViewFeedbackError && e.code === c;
test("portable real-channel/bootstrap protocol proof", async () =>
  assert.equal(
    (
      await proveAndroidViewPort(
        () => import("../dist/local/android-view-feedback.js"),
        () => import("./android-view-fixture.mjs"),
        () => import("./android-view-port-fixture.mjs"),
        MessageChannel,
      )
    ).readyHandshake,
    true,
  ));
test("one token/host per port,including closed tombstone", () => {
  const f = make(),
    h = m.createAndroidViewFeedbackPortHost(f.port, f.token);
  try {
    assert.equal(h, m.createAndroidViewFeedbackPortHost(f.port, f.token));
    assert.throws(
      () =>
        m.createAndroidViewFeedbackPortHost(f.port, "different-token-000000"),
      code("busy"),
    );
    h.close();
    assert.equal(
      m.createAndroidViewFeedbackPortHost(f.port, f.token).closed,
      true,
    );
  } finally {
    f.close();
  }
});
test("own scalar request snapshot rejects accessors,unknown methods and unexpected fields", async () => {
  const f = make(),
    h = m.createAndroidViewFeedbackPortHost(f.port, f.token);
  try {
    let touched = 0;
    await assert.rejects(
      h.request("play", {
        session: "s",
        get cue() {
          touched++;
          return {};
        },
        expiresAtMs: 1,
      }),
      code("input"),
    );
    await assert.rejects(h.request("invented", {}), code("input"));
    await assert.rejects(h.request("open", { probe: true }), code("input"));
    assert.equal(touched, 0);
    assert.equal(f.requests.length, 0);
  } finally {
    h.close();
    f.close();
  }
});
test("native close aborts active device and rejects subsequent operations", async () => {
  const f = make(),
    h = m.createAndroidViewFeedbackPortHost(f.port, f.token);
  try {
    const c = await m.connectAndroidViewFeedback({
      bridge: m.createAndroidViewFeedbackBridge(h),
    });
    f.closeNative();
    await tick();
    await tick();
    assert.equal(c.closed, true);
    await assert.rejects(c.play({ type: "CONFIRM" }), code("closed"));
  } finally {
    h.close();
    f.close();
  }
});
test("late open response receives exact-session close after device deadline", async () => {
  const f = make({ delayOpen: true }),
    h = m.createAndroidViewFeedbackPortHost(f.port, f.token);
  try {
    await assert.rejects(
      m.connectAndroidViewFeedback({
        bridge: m.createAndroidViewFeedbackBridge(h),
        requestTimeoutMs: 10,
      }),
      code("deadline"),
    );
    await f.finishOpen();
    await tick();
    await tick();
    assert.equal(f.requests.filter((r) => r.method === "close").length, 1);
    assert.equal(f.requests.at(-1).request.session, "view-session");
  } finally {
    h.close();
    f.close();
  }
});
test("reserved close slot remains available after15 raw work requests", async () => {
  const f = make({ delayOpen: true }),
    h = m.createAndroidViewFeedbackPortHost(f.port, f.token),
    requests = [];
  try {
    for (let i = 0; i < 15; i++)
      requests.push(h.request("open", {}).catch((e) => e));
    await assert.rejects(h.request("open", {}), code("busy"));
    const close = h.request("close", { session: "unknown" });
    assert.equal((await close).ok, false);
    h.close();
    await Promise.all(requests);
  } finally {
    h.close();
    f.close();
  }
});
for (const [name, payload] of [
  [
    "wrong token",
    { channel, token: "wrong", id: 1, reply: { ok: true, value: {} } },
  ],
  ["unknown response id", null],
  ["malformed envelope", "{broken"],
  ["duplicate key", null],
  ["oversized reply", " ".repeat(8193)],
  [
    "unsafe number",
    '{"channel":"health-codec.android-view-feedback","token":"fixture-token-000000000001","id":9007199254740993,"reply":{"ok":true}}',
  ],
]) {
  test(name + " closes the capability channel", async () => {
    const f = make({ delayOpen: true }),
      h = m.createAndroidViewFeedbackPortHost(f.port, f.token);
    try {
      const p = h.request("open", {});
      await tick();
      const value =
        name === "unknown response id"
          ? { channel, token: f.token, id: 99, reply: { ok: true, value: {} } }
          : name === "duplicate key"
            ? '{"channel":"' +
              channel +
              '","token":"' +
              f.token +
              '","id":1,"id":2,"reply":{"ok":true}}'
            : payload;
      f.send(value);
      await assert.rejects(p, code("closed"));
      assert.equal(h.signal.aborted, true);
    } finally {
      h.close();
      f.close();
    }
  });
}
test("messageerror tears down pending work and listener ownership", async () => {
  const f = make({ delayOpen: true }),
    h = m.createAndroidViewFeedbackPortHost(f.port, f.token);
  try {
    const p = h.request("open", {});
    f.port.dispatchEvent(new Event("messageerror"));
    await assert.rejects(p, code("closed"));
    assert.equal(h.closed, true);
  } finally {
    f.close();
  }
});
test("top-frame-only bootstrap rejects subframes before attaching", () => {
  const w = new BootstrapWindow();
  w.top = {};
  assert.throws(
    () => m.installAndroidViewFeedbackBootstrap(w, { onHost() {} }),
    code("input"),
  );
});
test("bootstrap refuses another owner of the global arm slot", () => {
  const w = new BootstrapWindow(),
    b = m.installAndroidViewFeedbackBootstrap(w, { onHost() {} });
  try {
    assert.throws(
      () => m.installAndroidViewFeedbackBootstrap(w, { onHost() {} }),
      code("busy"),
    );
  } finally {
    b.close();
    assert.equal(Object.hasOwn(w, "__healthCodecAndroidViewBootstrap"), false);
  }
});
test("bootstrap waits for an armed token and accepts only one port", () => {
  const w = new BootstrapWindow(),
    b = m.installAndroidViewFeedbackBootstrap(w, {
      onHost() {
        assert.fail();
      },
    });
  try {
    assert.equal(
      w.__healthCodecAndroidViewBootstrap("native-token-000000000001"),
      true,
    );
    w.emit(
      JSON.stringify({
        channel,
        token: "native-token-000000000001",
        type: "port",
      }),
      [],
    );
    assert.equal(b.closed, true);
  } finally {
    b.close();
  }
});
test("persistent bootstrap accepts a fresh native offer and closes its previous host", () => {
  const w = new BootstrapWindow(),
    hosts = [],
    b = m.installAndroidViewFeedbackBootstrap(w, {
      onHost: (h) => hosts.push(h),
    }),
    a = make(),
    z = make();
  try {
    for (const f of [a, z]) {
      assert.equal(w.__healthCodecAndroidViewBootstrap(f.token), true);
      w.emit(JSON.stringify({ channel, token: f.token, type: "port" }), [
        f.port,
      ]);
    }
    assert.equal(hosts.length, 2);
    assert.equal(hosts[0].closed, true);
    assert.equal(hosts[1].closed, false);
  } finally {
    b.close();
    a.close();
    z.close();
  }
});
test("pagehide closes persistent transport and removes the arm slot", () => {
  const w = new BootstrapWindow(),
    f = make(),
    b = m.installAndroidViewFeedbackBootstrap(w, { onHost() {} });
  try {
    w.__healthCodecAndroidViewBootstrap(f.token);
    w.emit(JSON.stringify({ channel, token: f.token, type: "port" }), [f.port]);
    w.dispatchEvent(new Event("pagehide"));
    assert.equal(b.closed, true);
    assert.equal(Object.hasOwn(w, "__healthCodecAndroidViewBootstrap"), false);
  } finally {
    b.close();
    f.close();
  }
});
test("one-shot setup times out without leaking its global/listener slot", async () => {
  const w = new BootstrapWindow();
  await assert.rejects(
    m.waitForAndroidViewFeedbackHost(w, { timeoutMs: 10 }),
    code("deadline"),
  );
  assert.equal(Object.hasOwn(w, "__healthCodecAndroidViewBootstrap"), false);
});
test("one-shot setup accepts and retains only the host lifetime", async () => {
  const w = new BootstrapWindow(),
    f = make();
  try {
    const pending = m.waitForAndroidViewFeedbackHost(w);
    w.__healthCodecAndroidViewBootstrap(f.token);
    w.emit(JSON.stringify({ channel, token: f.token, type: "port" }), [f.port]);
    const h = await pending;
    assert.equal(Object.hasOwn(w, "__healthCodecAndroidViewBootstrap"), false);
    assert.equal(h.closed, false);
    w.dispatchEvent(new Event("pagehide"));
    assert.equal(h.closed, true);
  } finally {
    f.close();
  }
});
test("abort signal removes a bootstrap before a native offer", async () => {
  const w = new BootstrapWindow(),
    a = new AbortController(),
    p = m.waitForAndroidViewFeedbackHost(w, { signal: a.signal });
  a.abort();
  await assert.rejects(p, code("aborted"));
  assert.equal(Object.hasOwn(w, "__healthCodecAndroidViewBootstrap"), false);
});
test("an armed handoff budget expires once without an idle poll loop", async () => {
  const w = new BootstrapWindow(),
    errors = [],
    b = m.installAndroidViewFeedbackBootstrap(w, {
      transferTimeoutMs: 5,
      onHost() {},
      onError: (e) => errors.push(e),
    });
  try {
    w.__healthCodecAndroidViewBootstrap("native-token-000000000001");
    await new Promise((r) => setTimeout(r, 15));
    assert.equal(errors.length, 1);
    assert.equal(errors[0].code, "deadline");
    assert.equal(b.closed, false);
    assert.equal(
      w.__healthCodecAndroidViewBootstrap("native-token-000000000002"),
      true,
    );
  } finally {
    b.close();
  }
});
