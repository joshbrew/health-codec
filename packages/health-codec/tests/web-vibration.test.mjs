import test from "node:test";
import assert from "node:assert/strict";
import {
  connectWebVibration,
  webVibrationDevice,
  WebVibrationError,
} from "../dist/local/web-vibration.js";
import { createHealthApi } from "../dist/api/index.js";
import { vibrationFixture } from "./web-vibration-fixture.mjs";
const code = (c) => (e) => e instanceof WebVibrationError && e.code === c;
test("registration is inert,connect/idle close issue no vibration or cancellation", async () => {
  const f = vibrationFixture();
  let reads = 0;
  const method = f.navigator.vibrate;
  Object.defineProperty(f.navigator, "vibrate", {
    get() {
      reads++;
      return method;
    },
    configurable: true,
  });
  webVibrationDevice(f.options);
  assert.equal(reads, 0);
  assert.equal(f.listeners, 0);
  const c = connectWebVibration(f.options);
  assert.equal(c.api.navigator, f.navigator);
  assert.equal(f.calls.length, 0);
  assert.equal((await c.close()).reset, "not-needed");
  assert.equal(f.calls.length, 0);
  assert.equal(f.listeners, 0);
});
for (const pattern of [50, 0, [], [0], [0, 0, 0], [50, 20], [50, 0, 25]])
  test(
    "requested pattern " +
      JSON.stringify(pattern) +
      " is preserved without padding or trailing-pause removal",
    async () => {
      const f = vibrationFixture(),
        c = connectWebVibration(f.options),
        r = await c.play({ pattern });
      assert.deepEqual(r.request, { pattern });
      assert.deepEqual(f.calls[0].pattern, pattern);
      assert.equal(f.calls[0].receiver, f.navigator);
      assert.equal(r.result, true);
      assert.equal(r.raw, true);
      await c.close();
    },
  );
test("owned pattern copy is immutable and does not follow caller edits", async () => {
  const f = vibrationFixture(),
    c = connectWebVibration(f.options),
    p = [10, 20, 30],
    pending = c.play({ pattern: p });
  p[0] = 99;
  const r = await pending;
  assert.deepEqual(r.request.pattern, [10, 20, 30]);
  assert.equal(Object.isFrozen(r.request.pattern), true);
  assert.equal(f.calls[0].pattern, r.request.pattern);
  await c.close();
});
for (const raw of [true, false])
  test(
    "native " +
      raw +
      " is not relabeled duration completion or hardware detection",
    async () => {
      const f = vibrationFixture({ vibrate: () => raw }),
        c = connectWebVibration(f.options),
        r = await c.play({ pattern: 100 });
      assert.equal(r.raw, raw);
      assert.equal(c.stats().ownedEffectMayBeActive, true);
      assert.equal(c.profile().capabilities.hardwareAvailable, "unknown");
      const close = await c.close();
      assert.equal(close.reset, raw);
      assert.equal(close.forced, !raw);
      assert.equal(f.calls.at(-1).pattern, 0);
    },
  );
test("profile separates reference/native limits from adapter limits and preserves absent activation", async () => {
  const f = vibrationFixture(),
    c = connectWebVibration(f.options);
  delete f.navigator.userActivation;
  let p = c.profile();
  assert.equal(
    Object.hasOwn(p.capabilities, "stickyActivationObserved"),
    false,
  );
  assert.deepEqual(p.referenceLimits, {
    w3cPatternEntries: 10,
    chromiumPatternEntries: 99,
    segmentMs: 10000,
  });
  f.navigator.userActivation = { hasBeenActive: false };
  p = c.profile();
  assert.equal(p.capabilities.stickyActivationObserved, false);
  assert.equal(p.capabilities.amplitudeControl, false);
  assert.equal(f.calls.length, 0);
  await c.close();
});
test("default length/segment/total budgets reject instead of silently normalizing", async () => {
  const f = vibrationFixture(),
    c = connectWebVibration(f.options);
  for (const pattern of [Array(11).fill(0), 10001, [5000, 1, 5000]])
    await assert.rejects(c.play({ pattern }), code("input"));
  assert.equal(f.calls.length, 0);
  await c.close();
});
test("explicit Chromium-sized budget forwards99 entries as requested,not an inferred applied pattern", async () => {
  const f = vibrationFixture(),
    c = connectWebVibration({ ...f.options, maxPatternEntries: 99 }),
    pattern = Array(99).fill(0);
  const r = await c.play({ pattern });
  assert.equal(r.request.pattern.length, 99);
  assert.equal(f.calls[0].pattern.length, 99);
  await c.close();
  assert.throws(
    () => webVibrationDevice({ ...f.options, maxPatternEntries: 100 }),
    code("input"),
  );
});
test("negative,fractional,nonfinite,coerced and iterable values are rejected before output", async () => {
  const f = vibrationFixture(),
    c = connectWebVibration(f.options);
  for (const pattern of [
    -1,
    1.2,
    NaN,
    Infinity,
    "10",
    true,
    [0, -1],
    [0, 1.5],
    new Uint32Array([10]),
    new Set([10]),
  ])
    await assert.rejects(c.play({ pattern }), code("input"));
  assert.equal(f.calls.length, 0);
  await c.close();
});
test("sparse/accessor/symbol/extra array properties reject without invoking values", async () => {
  const f = vibrationFixture(),
    c = connectWebVibration(f.options);
  let invoked = 0;
  const a = [10];
  Object.defineProperty(a, "0", {
    get() {
      invoked++;
      return 1;
    },
    enumerable: true,
  });
  const extra = [10];
  extra.note = "ignored";
  const symbol = [10];
  symbol[Symbol.iterator] = function* () {
    invoked++;
    yield 1;
  };
  for (const pattern of [Array(2), a, extra, symbol])
    await assert.rejects(c.play({ pattern }), code("input"));
  assert.equal(invoked, 0);
  assert.equal(f.calls.length, 0);
  await c.close();
});
test("body/options accessors and prototype keys reject without reading them", async () => {
  let reads = 0;
  const f = vibrationFixture();
  assert.throws(
    () =>
      webVibrationDevice({
        ...f.options,
        get maxTotalMs() {
          reads++;
          return 1;
        },
      }),
    code("input"),
  );
  const c = connectWebVibration(f.options);
  await assert.rejects(
    c.play({
      get pattern() {
        reads++;
        return 10;
      },
    }),
    code("input"),
  );
  await assert.rejects(
    c.play(JSON.parse('{"pattern":10,"__proto__":{}}')),
    code("input"),
  );
  assert.equal(reads, 0);
  await c.close();
});
test("missing native API and hidden startup return guidance without probing output", async () => {
  const f = vibrationFixture();
  delete f.navigator.vibrate;
  const d = webVibrationDevice(f.options),
    r = await d.setup({}, { signal: new AbortController().signal });
  assert.equal(r.status, "action-required");
  assert.match(r.action.description, /presence or a true receipt/);
  assert.equal(f.calls.length, 0);
  assert.equal(f.listeners, 0);
  const other = vibrationFixture();
  other.document.visibilityState = "hidden";
  assert.throws(() => connectWebVibration(other.options), code("unavailable"));
  assert.equal(other.calls.length, 0);
});
test("observed inactive user activation does not suppress the native false receipt", async () => {
  const f = vibrationFixture({ activation: false, vibrate: () => false }),
    c = connectWebVibration(f.options),
    r = await c.play({ pattern: 1 });
  assert.equal(r.raw, false);
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("native method replacement is fenced and cleanup uses the original captured receiver/method", async () => {
  const f = vibrationFixture(),
    c = connectWebVibration(f.options);
  await c.play({ pattern: 1 });
  let replacement = 0;
  f.navigator.vibrate = () => {
    replacement++;
    return true;
  };
  await assert.rejects(c.play({ pattern: 1 }), code("identity"));
  await c.close();
  assert.equal(replacement, 0);
  assert.equal(f.calls.at(-1).pattern, 0);
});
test("visibility loss cancels owned output and releases only owned listeners", async () => {
  const f = vibrationFixture(),
    c = connectWebVibration(f.options);
  await c.play({ pattern: 1 });
  f.hide();
  assert.equal(c.closed, true);
  await c.close();
  assert.equal(f.calls.at(-1).pattern, 0);
  assert.equal(f.listeners, 0);
});
test("pagehide closes idle ownership without causing output", async () => {
  const f = vibrationFixture(),
    c = connectWebVibration(f.options);
  f.events.dispatchEvent(new Event("pagehide"));
  await c.close();
  assert.equal(c.closed, true);
  assert.equal(f.calls.length, 0);
  assert.equal(f.listeners, 0);
});
test("pre-aborted lifecycle or request cannot dispatch output", async () => {
  const f = vibrationFixture(),
    a = new AbortController();
  a.abort();
  assert.throws(
    () => connectWebVibration(f.options, a.signal),
    code("aborted"),
  );
  const c = connectWebVibration(f.options);
  await assert.rejects(c.play({ pattern: 10 }, a.signal), code("aborted"));
  assert.equal(f.calls.length, 0);
  await c.close();
});
test("abort after synchronous dispatch fences the wrapper and explicitly cancels", async () => {
  const f = vibrationFixture(),
    a = new AbortController(),
    c = connectWebVibration(f.options);
  const play = c.play({ pattern: 100 }, a.signal);
  assert.equal(f.calls[0].pattern, 100);
  a.abort();
  await assert.rejects(play, code("aborted"));
  await c.close();
  assert.equal(f.calls.at(-1).pattern, 0);
  assert.equal(c.stats().pendingWaiters, 0);
});
test("outstanding wrapper credits are bounded without pattern queues", async () => {
  const f = vibrationFixture(),
    c = connectWebVibration({ ...f.options, maxPendingPatterns: 1 });
  const a = c.play({ pattern: 1 });
  await assert.rejects(c.play({ pattern: 1 }), code("busy"));
  assert.equal(f.calls.length, 1);
  await a;
  await c.close();
});
test("synchronous reentrant play consumes dispatch credit before native invocation", async () => {
  let c, inner;
  const f = vibrationFixture({
    vibrate: (p) => {
      if (p) inner = c.play({ pattern: 1 });
      return true;
    },
  });
  c = connectWebVibration({ ...f.options, maxPendingPatterns: 1 });
  await c.play({ pattern: 1 });
  await assert.rejects(inner, code("busy"));
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("reentrant stop joins the already published zero-pattern call", async () => {
  let c,
    inner,
    once = false;
  const f = vibrationFixture({
    vibrate: () => {
      if (!once) {
        once = true;
        inner = c.stop();
      }
      return true;
    },
  });
  c = connectWebVibration(f.options);
  assert.equal((await c.stop()).raw, true);
  assert.equal((await inner).raw, true);
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("close promise is idempotent and visible before native cancellation reentry", async () => {
  let c, reentry;
  const f = vibrationFixture({
    vibrate: (p) => {
      if (p === 0) reentry = c.close();
      return true;
    },
  });
  c = connectWebVibration(f.options);
  await c.play({ pattern: 1 });
  const p = c.close();
  assert.equal(p, reentry);
  assert.equal(p, c.close());
  assert.equal((await p).forced, false);
  assert.equal(f.listeners, 0);
});
test("synchronous native errors retain cause and unknown/nonboolean/Promise results are rejected", async () => {
  for (const raw of [1, "true", Promise.resolve(true), "throw"]) {
    const cause = new DOMException("native error", "NotAllowedError"),
      f = vibrationFixture({
        vibrate: () => {
          if (raw === "throw") throw cause;
          return raw;
        },
      }),
      c = connectWebVibration(f.options);
    await assert.rejects(
      c.play({ pattern: 1 }),
      (e) => e.code === "native" && (raw !== "throw" || e.cause === cause),
    );
    await c.close();
    assert.equal(c.closed, true);
    assert.equal(f.listeners, 0);
  }
});
test("one navigator lease prevents parallel definitions and releases after clean close", async () => {
  const f = vibrationFixture(),
    a = connectWebVibration(f.options);
  assert.throws(() => connectWebVibration(f.options), code("busy"));
  await a.close();
  const b = connectWebVibration(f.options);
  await b.close();
});
test("explicit native false cancellation remains false and forced cleanup when output may remain", async () => {
  const f = vibrationFixture({ vibrate: (p) => p !== 0 }),
    c = connectWebVibration(f.options);
  await c.play({ pattern: 1 });
  assert.equal((await c.stop()).raw, false);
  const r = await c.close();
  assert.equal(r.reset, false);
  assert.equal(r.forced, true);
});
test("common profile/play/stop use canonical authorization with raw boolean and native navigator", async () => {
  const f = vibrationFixture();
  let allow = false;
  const h = createHealthApi(
    { phone: webVibrationDevice(f.options) },
    {
      authorize: ({ operation }) => {
        if (operation === "command:play" && !allow) throw Error("denied");
      },
    },
  ).device("phone");
  await h.start({});
  const p = await h.getProfile();
  assert.equal(p.status, "ok");
  assert.equal(p.raw, f.navigator);
  assert.equal(p.data.profile.capabilities.hardwareAvailable, "unknown");
  assert.equal(
    (await h.command("play", { pattern: 1 })).status,
    "source-error",
  );
  assert.equal(f.calls.length, 0);
  allow = true;
  const r = await h.command("play", { pattern: [10, 20, 30] });
  assert.equal(r.status, "ok");
  assert.equal(r.data.raw, true);
  assert.equal((await h.command("stop")).data.raw, true);
  await h.disconnect();
  assert.equal(h.api.lastCloseResult.forced, false);
});
