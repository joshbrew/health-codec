import test from "node:test";
import assert from "node:assert/strict";
import {
  connectCapacitorHaptics,
  capacitorHapticsDevice,
  CapacitorHapticsError,
} from "../dist/local/capacitor-haptics.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  capacitorHapticsFixture,
  deferred,
} from "./capacitor-haptics-fixture.mjs";
const code = (c) => (e) => e instanceof CapacitorHapticsError && e.code === c;
test("lazy module boxing never reads the Capacitor plugin proxy then property", async () => {
  const f = capacitorHapticsFixture();
  let thenReads = 0;
  const proxy = new Proxy(f.plugin, {
    get(target, key, receiver) {
      if (key === "then") {
        thenReads++;
        throw Error("plugin proxy was awaited");
      }
      return Reflect.get(target, key, receiver);
    },
  });
  const c = await connectCapacitorHaptics({
    ...f.options,
    plugin: undefined,
    loadPlugin: async () => ({ Haptics: proxy }),
  });
  assert.equal(c.api.plugin, proxy);
  await c.play({ kind: "impact" });
  await c.close();
  assert.equal(thenReads, 0);
});
const tick = () => new Promise((r) => setTimeout(r, 0));
async function until(fn) {
  for (let i = 0; i < 100; i++) {
    if (fn()) return;
    await tick();
  }
  assert.fail("late cleanup did not settle");
}
test("inert registration/setup and idle close make no plugin call or lazy load before start", async () => {
  const f = capacitorHapticsFixture();
  let loads = 0;
  const d = capacitorHapticsDevice({
    ...f.options,
    plugin: undefined,
    loadPlugin: async () => {
      loads++;
      return { Haptics: f.plugin };
    },
  });
  assert.equal(loads, 0);
  assert.equal(f.listeners, 0);
  const s = await d.setup({}, { signal: new AbortController().signal });
  assert.equal(loads, 1);
  assert.equal(f.calls.length, 0);
  assert.equal(s.session.api.plugin, f.plugin);
  assert.equal((await s.session.close()).outputStop, "not-requested");
  assert.equal(f.calls.length, 0);
  assert.equal(f.listeners, 0);
});
for (const [kind, key, values] of [
  ["impact", "style", ["HEAVY", "MEDIUM", "LIGHT"]],
  ["notification", "type", ["SUCCESS", "WARNING", "ERROR"]],
])
  for (const value of values)
    test(kind + " " + value + " forwards exact native options", async () => {
      const f = capacitorHapticsFixture(),
        c = await connectCapacitorHaptics(f.options),
        r = await c.play({ kind, options: { [key]: value } });
      assert.equal(r.operation, kind);
      assert.equal(r.outcome, "resolved");
      assert.deepEqual(f.calls[0].args, [{ [key]: value }]);
      assert.equal(f.calls[0].receiver, f.plugin);
      assert.equal(r.raw, undefined);
      await c.close();
    });
for (const kind of ["impact", "notification", "vibrate"])
  test(kind + " omitted native options stay omitted in request", async () => {
    const f = capacitorHapticsFixture(),
      c = await connectCapacitorHaptics(f.options),
      r = await c.play({ kind });
    assert.equal(Object.hasOwn(r.request, "options"), false);
    assert.equal(f.calls[0].args[0], undefined);
    const close = await c.close();
    assert.equal(close.outputStop, "unsupported");
    assert.equal(f.calls.length, 1);
    assert.equal(close.forced, false);
  });
test("vibrate uses positive bounded integer milliseconds;zero never becomes fake cancellation", async () => {
  const f = capacitorHapticsFixture(),
    c = await connectCapacitorHaptics(f.options);
  for (const duration of [0, -1, 1.5, NaN, Infinity, 5001, "10"])
    await assert.rejects(
      c.play({ kind: "vibrate", options: { duration } }),
      code("input"),
    );
  assert.equal(f.calls.length, 0);
  await c.play({ kind: "vibrate", options: { duration: 1 } });
  assert.equal(f.calls[0].args[0].duration, 1);
  await c.close();
  assert.equal(f.calls.length, 1);
  assert.equal(c.stop, undefined);
});
test("omitted native300ms vibrate default obeys the host duration budget", async () => {
  const f = capacitorHapticsFixture(),
    c = await connectCapacitorHaptics({ ...f.options, maxDurationMs: 100 });
  await assert.rejects(c.play({ kind: "vibrate" }), code("input"));
  await c.play({ kind: "vibrate", options: { duration: 100 } });
  await c.close();
});
for (const raw of [undefined, null, { nativeAck: 0 }])
  test(
    "native acknowledgement " +
      JSON.stringify(raw) +
      " is preserved without synthetic boolean/completion",
    async () => {
      const f = capacitorHapticsFixture({ raw }),
        c = await connectCapacitorHaptics(f.options),
        r = await c.play({ kind: "impact" });
      assert.equal(r.raw, raw);
      assert.equal(Object.hasOwn(r, "result"), false);
      assert.equal(c.profile().capabilities.durationCompletion, false);
      assert.equal(c.profile().capabilities.hardwareAvailable, "unknown");
      await c.close();
    },
  );
test("original concrete plugin/proxy is neither enumerated nor required to return stable method wrappers", async () => {
  const f = capacitorHapticsFixture(),
    proxy = new Proxy(f.plugin, {
      ownKeys() {
        throw Error("do not enumerate");
      },
      get(target, key) {
        const value = Reflect.get(target, key);
        return typeof value === "function"
          ? function (...args) {
              return value.apply(this, args);
            }
          : value;
      },
    }),
    c = await connectCapacitorHaptics({ ...f.options, plugin: proxy });
  assert.equal(c.api.plugin, proxy);
  await c.play({ kind: "impact" });
  await c.play({ kind: "notification" });
  assert.equal(f.calls[0].receiver, proxy);
  await c.close();
});
test("selection requires an acknowledged start;all six native APIs remain available", async () => {
  const f = capacitorHapticsFixture(),
    c = await connectCapacitorHaptics(f.options);
  await assert.rejects(c.selectionChanged(), code("selection-required"));
  await c.selectionStart();
  assert.equal(c.profile().selection, "active");
  await assert.rejects(c.selectionStart(), code("busy"));
  await c.selectionChanged();
  await c.selectionEnd();
  assert.equal(c.profile().selection, "inactive");
  await c.close();
  assert.deepEqual(
    f.calls.map((x) => x.method),
    ["selectionStart", "selectionChanged", "selectionEnd"],
  );
});
test("close ends owned selection once without claiming physical cancellation", async () => {
  const ack = { cleanup: true },
    f = capacitorHapticsFixture({
      run: (method) =>
        Promise.resolve(method === "selectionEnd" ? ack : undefined),
    }),
    c = await connectCapacitorHaptics(f.options);
  await c.selectionStart();
  await c.selectionChanged();
  const r = await c.close();
  assert.equal(r.selectionEnd, "resolved");
  assert.equal(r.selectionEndRaw, ack);
  assert.equal(r.outputStop, "unsupported");
  assert.equal(r.forced, false);
  assert.equal(f.calls.filter((x) => x.method === "selectionEnd").length, 1);
  assert.equal(f.listeners, 0);
});
test("prepared selection cleanup is not labeled an output-stop request", async () => {
  const f = capacitorHapticsFixture(),
    c = await connectCapacitorHaptics(f.options);
  await c.selectionStart();
  const r = await c.close();
  assert.equal(r.selectionEnd, "resolved");
  assert.equal(r.outputStop, "not-requested");
});
test("one in-flight plugin operation rejects overlap without queueing", async () => {
  const p = deferred(),
    f = capacitorHapticsFixture({ run: () => p.promise }),
    c = await connectCapacitorHaptics(f.options);
  const first = c.play({ kind: "impact" });
  await assert.rejects(c.play({ kind: "notification" }), code("busy"));
  assert.equal(f.calls.length, 1);
  p.resolve();
  await first;
  await c.close();
});
test("native dispatch reserves credit before synchronous reentrant output", async () => {
  let c, inner;
  const f = capacitorHapticsFixture({
    run: (method) => {
      if (method === "impact") inner = c.play({ kind: "notification" });
      return Promise.resolve();
    },
  });
  c = await connectCapacitorHaptics(f.options);
  await c.play({ kind: "impact" });
  await assert.rejects(inner, code("busy"));
  assert.equal(f.calls.length, 1);
  await c.close();
});
test("late selection start cannot reopen selection after cleanup;lease stays quarantined through late end", async () => {
  const start = deferred(),
    end = deferred(),
    f = capacitorHapticsFixture({
      run: (method) =>
        method === "selectionStart"
          ? start.promise
          : method === "selectionEnd"
            ? end.promise
            : Promise.resolve(),
    }),
    c = await connectCapacitorHaptics({ ...f.options, closeTimeoutMs: 5 });
  const pending = c.selectionStart(),
    closed = c.close();
  await assert.rejects(pending, code("closed"));
  const r = await closed;
  assert.equal(r.forced, true);
  assert.equal(r.pendingRequests, 1);
  assert.equal(r.selectionEnd, "pending");
  assert.deepEqual(
    f.calls.map((x) => x.method),
    ["selectionStart"],
  );
  await assert.rejects(connectCapacitorHaptics(f.options), code("busy"));
  start.resolve();
  await until(() => f.calls.some((x) => x.method === "selectionEnd"));
  await assert.rejects(connectCapacitorHaptics(f.options), code("busy"));
  const ack = { late: 0 };
  end.resolve(ack);
  await until(() => c.stats().leaseReleased);
  assert.equal(c.stats().selection, "inactive");
  assert.equal(c.stats().selectionEndRaw, ack);
  assert.equal(r.pendingRequests, 1);
  const next = await connectCapacitorHaptics(f.options);
  await next.close();
});
test("explicit pending selection end is awaited during close without a duplicate end call", async () => {
  const end = deferred(),
    f = capacitorHapticsFixture({
      run: (method) =>
        method === "selectionEnd" ? end.promise : Promise.resolve(),
    }),
    c = await connectCapacitorHaptics(f.options);
  await c.selectionStart();
  const ending = c.selectionEnd(),
    close = c.close();
  await assert.rejects(ending, code("closed"));
  end.resolve({ done: true });
  const r = await close;
  assert.equal(r.selectionEnd, "resolved");
  assert.equal(r.forced, false);
  assert.equal(f.calls.filter((x) => x.method === "selectionEnd").length, 1);
});
test("late output acknowledgement is fenced and cannot trigger a fabricated stop call", async () => {
  const p = deferred(),
    f = capacitorHapticsFixture({ run: () => p.promise }),
    c = await connectCapacitorHaptics({ ...f.options, closeTimeoutMs: 5 });
  const output = c.play({ kind: "vibrate" }),
    close = c.close();
  await assert.rejects(output, code("closed"));
  assert.equal((await close).outputStop, "unsupported");
  p.resolve();
  await until(() => c.stats().leaseReleased);
  assert.equal(f.calls.length, 1);
});
test("operation timeout fences output and keeps an unsettled plugin lease until acknowledgement", async () => {
  const p = deferred(),
    f = capacitorHapticsFixture({ run: () => p.promise }),
    c = await connectCapacitorHaptics({
      ...f.options,
      operationTimeoutMs: 5,
      closeTimeoutMs: 5,
    });
  await assert.rejects(c.play({ kind: "impact" }), code("deadline"));
  assert.equal((await c.close()).pendingRequests, 1);
  await assert.rejects(connectCapacitorHaptics(f.options), code("busy"));
  p.resolve();
  await until(() => c.stats().leaseReleased);
});
test("failed selection-end cleanup quarantines the generator without a retry loop", async () => {
  const cause = Error("end failed"),
    f = capacitorHapticsFixture({
      run: (method) =>
        method === "selectionEnd" ? Promise.reject(cause) : Promise.resolve(),
    }),
    c = await connectCapacitorHaptics(f.options);
  await c.selectionStart();
  const r = await c.close();
  assert.equal(r.selectionEnd, "failed");
  assert.equal(r.forced, true);
  assert.equal(c.stats().leaseReleased, false);
  await assert.rejects(connectCapacitorHaptics(f.options), code("busy"));
  assert.equal(f.calls.filter((x) => x.method === "selectionEnd").length, 1);
});
test("close promise is published before native selection-end reentry", async () => {
  let c, reentry;
  const f = capacitorHapticsFixture({
    run: (method) => {
      if (method === "selectionEnd") reentry = c.close();
      return Promise.resolve();
    },
  });
  c = await connectCapacitorHaptics(f.options);
  await c.selectionStart();
  const p = c.close();
  assert.equal(p, reentry);
  assert.equal(p, c.close());
  await p;
});
test("loader abort/deadline fences late plugin acquisition without native calls", async () => {
  for (const kind of ["abort", "deadline"]) {
    const p = deferred(),
      f = capacitorHapticsFixture(),
      a = new AbortController();
    const connection = connectCapacitorHaptics(
      {
        ...f.options,
        plugin: undefined,
        loadPlugin: () => p.promise,
        operationTimeoutMs: 5,
      },
      a.signal,
    );
    if (kind === "abort") a.abort();
    await assert.rejects(
      connection,
      code(kind === "abort" ? "aborted" : "deadline"),
    );
    p.resolve({ Haptics: f.plugin });
    await tick();
    assert.equal(f.calls.length, 0);
    assert.equal(f.listeners, 0);
  }
});
test("pre-aborted setup/output never dispatches;in-flight abort ends selection after acknowledgement", async () => {
  const f = capacitorHapticsFixture(),
    a = new AbortController();
  a.abort();
  await assert.rejects(
    connectCapacitorHaptics(f.options, a.signal),
    code("aborted"),
  );
  const c = await connectCapacitorHaptics(f.options);
  await assert.rejects(c.play({ kind: "impact" }, a.signal), code("aborted"));
  assert.equal(f.calls.length, 0);
  await c.close();
  const p = deferred(),
    g = capacitorHapticsFixture({
      run: (method) =>
        method === "selectionStart" ? p.promise : Promise.resolve(),
    }),
    life = new AbortController(),
    owner = await connectCapacitorHaptics(g.options, life.signal);
  const start = owner.selectionStart();
  life.abort();
  await assert.rejects(start, code("closed"));
  p.resolve();
  await owner.close();
  assert.equal(g.calls.at(-1).method, "selectionEnd");
});
test("visibility/pagehide end owned selection without positive fallback or zero vibration", async () => {
  for (const kind of ["hidden", "pagehide"]) {
    const f = capacitorHapticsFixture(),
      c = await connectCapacitorHaptics(f.options);
    await c.selectionStart();
    if (kind === "hidden") f.hide();
    else f.events.dispatchEvent(new Event("pagehide"));
    await c.close();
    assert.deepEqual(
      f.calls.map((x) => x.method),
      ["selectionStart", "selectionEnd"],
    );
    assert.equal(f.listeners, 0);
  }
});
test("host output pacing rejects rapid calls but permits non-output selection cleanup", async () => {
  const f = capacitorHapticsFixture(),
    c = await connectCapacitorHaptics({
      ...f.options,
      minOutputIntervalMs: 60000,
    });
  await c.play({ kind: "impact" });
  await assert.rejects(c.play({ kind: "notification" }), code("busy"));
  await c.selectionStart();
  await c.selectionEnd();
  await c.close();
});
test("malformed fields/accessors/style names/unknown options reject before plugin calls", async () => {
  let getters = 0;
  const f = capacitorHapticsFixture();
  assert.throws(
    () =>
      capacitorHapticsDevice({
        ...f.options,
        get maxDurationMs() {
          getters++;
          return 1;
        },
      }),
    code("input"),
  );
  const c = await connectCapacitorHaptics(f.options);
  for (const r of [
    { kind: "impact", options: { style: "heavy" } },
    { kind: "notification", options: { type: "ERROR", foo: 1 } },
    { kind: "vibrate", options: {} },
    { kind: "stop" },
    {
      get kind() {
        getters++;
        return "impact";
      },
    },
    { kind: "impact", options: JSON.parse('{"style":"HEAVY","__proto__":{}}') },
  ])
    await assert.rejects(c.play(r), code("input"));
  assert.equal(getters, 0);
  assert.equal(f.calls.length, 0);
  await c.close();
});
test("native rejection/invalid nonpromise implementation preserve cause and close ownership", async () => {
  for (const kind of ["reject", "throw", "nonpromise"]) {
    const cause = Error("native detail"),
      f = capacitorHapticsFixture({
        run: () => {
          if (kind === "throw") throw cause;
          if (kind === "reject") return Promise.reject(cause);
          return undefined;
        },
      }),
      c = await connectCapacitorHaptics(f.options);
    await assert.rejects(
      c.play({ kind: "impact" }),
      (e) =>
        e.code === "native" && (kind === "nonpromise" || e.cause === cause),
    );
    await c.close();
    assert.equal(c.closed, true);
  }
});
test("missing plugin gives setup guidance,setup injection is singular,and concurrent lazy starts are busy", async () => {
  const f = capacitorHapticsFixture(),
    d = capacitorHapticsDevice({ ...f.options, plugin: undefined });
  assert.equal(
    (await d.setup({}, { signal: new AbortController().signal })).status,
    "action-required",
  );
  const ready = await d.setup(
    { plugin: f.plugin },
    { signal: new AbortController().signal },
  );
  await ready.session.close();
  const fixed = capacitorHapticsDevice(f.options);
  const unchanged = await fixed.setup(
    { plugin: undefined },
    { signal: new AbortController().signal },
  );
  assert.equal(unchanged.status, "ready");
  assert.equal(unchanged.session.api.plugin, f.plugin);
  await unchanged.session.close();
  await assert.rejects(
    fixed.setup({ plugin: f.plugin }, { signal: new AbortController().signal }),
    code("input"),
  );
  const p = deferred();
  let loads = 0;
  const lazy = capacitorHapticsDevice({
      ...f.options,
      plugin: undefined,
      loadPlugin: () => {
        loads++;
        return p.promise;
      },
    }),
    first = lazy.setup({}, { signal: new AbortController().signal });
  await assert.rejects(
    lazy.setup({}, { signal: new AbortController().signal }),
    code("busy"),
  );
  assert.equal(loads <= 1, true);
  p.resolve({ Haptics: f.plugin });
  const s = await first;
  await s.session.close();
});
test("same plugin cannot be owned twice;captured native method wrappers remain original SDK tools", async () => {
  const f = capacitorHapticsFixture(),
    c = await connectCapacitorHaptics(f.options);
  await assert.rejects(connectCapacitorHaptics(f.options), code("busy"));
  assert.equal(c.api.plugin.nativeExtra(), "native");
  await c.close();
  const next = await connectCapacitorHaptics(f.options);
  await next.close();
});
test("canonical common commands authorize output and retain raw plugin/profile/cleanup", async () => {
  const f = capacitorHapticsFixture();
  let allow = false;
  const h = createHealthApi(
    { phone: capacitorHapticsDevice(f.options) },
    {
      authorize: ({ operation }) => {
        if (operation === "command:play" && !allow) throw Error("denied");
      },
    },
  ).device("phone");
  await h.start({});
  const p = await h.getProfile();
  assert.equal(p.raw, f.plugin);
  assert.equal(p.data.profile.capabilities.physicalStop, false);
  assert.equal(
    (await h.command("play", { kind: "impact" })).status,
    "source-error",
  );
  assert.equal(f.calls.length, 0);
  allow = true;
  const r = await h.command("play", { kind: "impact" });
  assert.equal(r.status, "ok");
  assert.equal(r.data.raw, undefined);
  await h.command("selectionStart");
  await h.command("selectionChanged");
  await h.disconnect();
  assert.equal(h.api.lastCloseResult.selectionEnd, "resolved");
  assert.equal(h.api.lastCloseResult.outputStop, "unsupported");
});
