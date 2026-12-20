import { test } from "node:test";
import assert from "node:assert/strict";
import { MessageChannel } from "node:worker_threads";
import * as T from "../dist/local/android-actuator-transport.js";
import * as D from "../dist/local/android-vibrator.js";
import * as M from "../dist/local/android-vibrator-manager.js";
import * as V from "../dist/local/android-view-feedback.js";
import { actuatorPortFixture } from "./android-actuator-port-fixture.mjs";
import { BootstrapWindow, tick } from "./android-view-port-fixture.mjs";
import { proveAndroidActuatorPort } from "./android-actuator-port-proof.mjs";
const make = (o) => actuatorPortFixture(MessageChannel, o),
  code = (c) => (e) => e instanceof D.AndroidVibratorError && e.code === c,
  bind = (f) =>
    T.createAndroidActuatorPortHost(f.port, f.token, { protocol: f.protocol }),
  connect = (f, h) =>
    f.protocol === "vibrator"
      ? D.connectAndroidVibrator({ bridge: D.createAndroidVibratorBridge(h) })
      : M.connectAndroidVibratorManager({
          bridge: M.createAndroidVibratorManagerBridge(h),
        });
test("portable real-channel proof for every actuator family/query", async () =>
  assert.equal(
    (
      await proveAndroidActuatorPort(
        () => import("../dist/local/android-actuator-transport.js"),
        () => import("../dist/local/android-vibrator.js"),
        () => import("../dist/local/android-vibrator-manager.js"),
        () => import("./android-actuator-port-fixture.mjs"),
        () => import("./android-envelope-fixture.mjs"),
        MessageChannel,
      )
    ).bothActuatorProtocols,
    true,
  ));
test("one canonical port owner across UI/direct/manager,including tombstones", () => {
  const f = make(),
    h = bind(f);
  try {
    assert.equal(bind(f), h);
    assert.throws(
      () => V.createAndroidViewFeedbackPortHost(f.port, f.token),
      (e) => e.code === "busy",
    );
    assert.throws(
      () =>
        T.createAndroidActuatorPortHost(f.port, f.token, {
          protocol: "vibrator-manager",
        }),
      code("busy"),
    );
    assert.throws(
      () =>
        T.createAndroidActuatorPortHost(f.port, "other-token-000000000001", {
          protocol: f.protocol,
        }),
      code("busy"),
    );
    h.close();
    assert.equal(bind(f).closed, true);
  } finally {
    h.close();
    f.close();
  }
});
for (const manager of [false, true]) {
  const label = manager ? "manager" : "direct";
  test(label + " private SDK gates survive structural transport", async () => {
    const f = make({ manager, sdk: 30, sdkFull: 3000000 }),
      h = bind(f);
    try {
      if (manager) await assert.rejects(connect(f, h), code("protocol"));
      else {
        const c = await connect(f, h);
        await assert.rejects(
          c.play({
            effect: {
              kind: "waveform-envelope",
              points: [{ amplitude: 1, frequencyHz: 100, durationMs: 20 }],
            },
          }),
          code("unsupported"),
        );
        await c.close();
      }
      assert.ok(f.requests.every((r) => r.method !== "play"));
    } finally {
      h.close();
      f.close();
    }
  });
  test(
    label + " delayed native open receives exact cleanup after deadline",
    async () => {
      const f = make({ manager, delayOpen: true }),
        h = bind(f);
      try {
        const options = {
          requestTimeoutMs: 10,
          bridge: manager
            ? M.createAndroidVibratorManagerBridge(h)
            : D.createAndroidVibratorBridge(h),
        };
        await assert.rejects(
          (manager
            ? M.connectAndroidVibratorManager
            : D.connectAndroidVibrator)(options),
          code("deadline"),
        );
        await f.finishOpen();
        for (
          let i = 0;
          i < 6 && !f.requests.some((r) => r.method === "close");
          i++
        )
          await tick();
        assert.equal(f.requests.filter((r) => r.method === "close").length, 1);
        assert.ok(f.requests.at(-1).request.session);
      } finally {
        h.close();
        f.close();
      }
    },
  );
  test(label + " native closure aborts idle client", async () => {
    const f = make({ manager }),
      h = bind(f);
    try {
      const c = await connect(f, h),
        closed = new Promise((r) =>
          h.signal.addEventListener("abort", r, { once: true }),
        );
      f.closeNative();
      await closed;
      assert.equal(c.closed, true);
      assert.equal(h.closed, true);
    } finally {
      h.close();
      f.close();
    }
  });
}
test("ordinary credits cannot consume the reserved close", async () => {
  const f = make({ delayOpen: true }),
    h = bind(f),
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
test("request capture never invokes getters and typed integers remain safe", async () => {
  const f = make(),
    h = bind(f);
  let touched = 0;
  try {
    await assert.rejects(
      h.request("play", {
        session: "s",
        get effect() {
          touched++;
          return {};
        },
        expiresAtMs: Date.now() + 1000,
      }),
      code("input"),
    );
    await assert.rejects(
      h.request("play", {
        session: "s",
        effect: {
          kind: "one-shot",
          durationMs: 9007199254740992,
          amplitude: -1,
        },
        expiresAtMs: Date.now() + 1000,
      }),
      code("input"),
    );
    await assert.rejects(
      h.request("play", {
        session: "s",
        effect: { kind: "one-shot", durationMs: 1, amplitude: -1 },
        expiresAtMs: 9007199254740992,
      }),
      code("input"),
    );
    await assert.rejects(h.request("invented", {}), code("input"));
    assert.equal(touched, 0);
    assert.equal(f.requests.length, 0);
  } finally {
    h.close();
    f.close();
  }
});
test("large frequency reply and finite SDK float32 values are retained", async () => {
  const f = make(),
    original = f.fixture.bridge.request;
  f.fixture.bridge.request = async (method, r) => {
    const v = await original(method, r);
    if (method === "frequencyProfile") {
      v.profile.maxOutputAccelerationGs = Math.fround(3.4028234663852886e38);
      v.profile.frequenciesOutputAcceleration = Array.from(
        { length: 4096 },
        (_, i) => ({ frequencyHz: i + 1, maxOutputAccelerationGs: 0.5 }),
      );
      v.envelope.maxDurationMs = "9223372036854775807";
    }
    return v;
  };
  const h = bind(f);
  try {
    const c = await connect(f, h),
      r = await c.getFrequencyProfile();
    assert.equal(r.profile.frequenciesOutputAcceleration.length, 4096);
    assert.equal(
      r.profile.maxOutputAccelerationGs,
      Math.fround(3.4028234663852886e38),
    );
    assert.equal(r.envelope.maxDurationMs, "9223372036854775807");
    await c.close();
  } finally {
    h.close();
    f.close();
  }
});
for (const [name, reply] of [
  [
    "wrong channel",
    (f) => ({
      channel: "health-codec.android-view-feedback",
      token: f.token,
      id: 1,
      reply: { ok: true, value: {} },
    }),
  ],
  [
    "wrong token",
    (f) => ({
      channel: f.channel,
      token: "wrong",
      id: 1,
      reply: { ok: true, value: {} },
    }),
  ],
  [
    "unknown response ID",
    (f) => ({
      channel: f.channel,
      token: f.token,
      id: 99,
      reply: { ok: true, value: {} },
    }),
  ],
  [
    "duplicate ID",
    (f) =>
      '{"channel":"' +
      f.channel +
      '","token":"' +
      f.token +
      '","id":1,"id":1,"reply":{"ok":true}}',
  ],
  ["malformed JSON", () => "{broken"],
  [
    "fraction rounded to integer",
    (f) =>
      '{"channel":"' +
      f.channel +
      '","token":"' +
      f.token +
      '","id":1.0000000000000000001,"reply":{"ok":true}}',
  ],
  [
    "unpaired surrogate",
    (f) =>
      '{"channel":"' +
      f.channel +
      '","token":"' +
      f.token +
      '","id":1,"reply":{"ok":true,"value":"\\uD800"}}',
  ],
  ["oversized response", () => " ".repeat(1048577)],
  [
    "overdepth response",
    (f) =>
      '{"channel":"' +
      f.channel +
      '","token":"' +
      f.token +
      '","id":1,"reply":{"ok":true,"value":' +
      "[".repeat(65) +
      "0" +
      "]".repeat(65) +
      "}}",
  ],
]) {
  test(name + " closes only this channel", async () => {
    const f = make({ delayOpen: true }),
      h = bind(f);
    try {
      const p = h.request("open", {});
      f.send(reply(f));
      await assert.rejects(p, code("closed"));
      assert.equal(h.signal.aborted, true);
    } finally {
      h.close();
      f.close();
    }
  });
}
test("top-frame bootstrap rejects another actuator owner and closes discarded ports", () => {
  const w = new BootstrapWindow(),
    errors = [],
    b = T.installAndroidActuatorBootstrap(w, {
      protocol: "vibrator",
      onHost() {},
      onError: (e) => errors.push(e),
    });
  let discarded = 0;
  const port = {
    close() {
      discarded++;
    },
  };
  try {
    w.emit("unarmed", [port]);
    assert.equal(discarded, 1);
    assert.throws(
      () =>
        T.installAndroidActuatorBootstrap(w, {
          protocol: "vibrator-manager",
          onHost() {},
        }),
      code("busy"),
    );
    w.__healthCodecAndroidActuatorBootstrap("native-token-000000000001");
    w.emit(
      JSON.stringify({
        channel: "health-codec.android-vibrator-manager",
        token: "native-token-000000000001",
        type: "port",
      }),
      [port],
    );
    assert.equal(discarded, 2);
    assert.equal(errors.length, 0);
  } finally {
    b.close();
  }
  w.top = {};
  assert.throws(
    () =>
      T.installAndroidActuatorBootstrap(w, {
        protocol: "vibrator",
        onHost() {},
      }),
    code("input"),
  );
});
test("callback rejection releases its host and allows a fresh explicit offer", async () => {
  const w = new BootstrapWindow(),
    hosts = [],
    errors = [],
    b = T.installAndroidActuatorBootstrap(w, {
      protocol: "vibrator",
      async onHost(h) {
        hosts.push(h);
        if (hosts.length === 1) throw Error("Injected callback failure");
      },
      onError: (e) => errors.push(e),
    }),
    a = make(),
    z = make();
  try {
    const offer = (f) => {
      assert.equal(w.__healthCodecAndroidActuatorBootstrap(f.token), true);
      w.emit(
        JSON.stringify({ channel: f.channel, token: f.token, type: "port" }),
        [f.port],
      );
    };
    offer(a);
    await tick();
    assert.equal(hosts[0].closed, true);
    assert.equal(errors.length, 1);
    assert.equal(b.closed, false);
    offer(z);
    const c = await connect(z, hosts[1]);
    assert.equal(z.requests.length, 1);
    assert.equal(z.requests[0].method, "open");
    await c.close();
    w.dispatchEvent(new Event("pagehide"));
    assert.equal(hosts[1].closed, true);
    assert.equal(b.closed, true);
  } finally {
    b.close();
    a.close();
    z.close();
  }
});
test("one-shot timeout and abort release the native arm slot", async () => {
  const w = new BootstrapWindow();
  await assert.rejects(
    T.waitForAndroidActuatorHost(w, { protocol: "vibrator", timeoutMs: 5 }),
    code("deadline"),
  );
  const a = new AbortController(),
    p = T.waitForAndroidActuatorHost(w, {
      protocol: "vibrator-manager",
      signal: a.signal,
    });
  a.abort();
  await assert.rejects(p, code("aborted"));
  assert.equal(
    Object.hasOwn(w, "__healthCodecAndroidActuatorBootstrap"),
    false,
  );
});
