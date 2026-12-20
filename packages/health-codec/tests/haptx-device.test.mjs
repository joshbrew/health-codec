import test from "node:test";
import assert from "node:assert/strict";
import { haptxRosDevice } from "../dist/local/haptx.js";
import { createHealthApi, consumeHealthStream } from "../dist/api/index.js";
import { hostFixture, pose, bio } from "./fixtures/haptx-device.mjs";
import { fixtures } from "./fixtures/haptx.mjs";
const tick = () => new Promise((r) => setImmediate(r)),
  code = (code) => (e) => e.code === code;
async function setup(options = {}, hostOptions = {}) {
  const f = hostFixture(hostOptions),
    definition = haptxRosDevice({
      host: f.host,
      sourceId: "bridge-A",
      bindings: [pose],
      ...options,
    }),
    api = createHealthApi({ glove: definition }),
    device = await api.device("glove").start();
  return { ...f, definition, api, device };
}

test("construction is inert;common startup pins bindings and retains exact native API/connection", async () => {
  const f = hostFixture(),
    selection = [structuredClone(pose)],
    definition = haptxRosDevice({
      host: f.host,
      sourceId: "bridge-A",
      bindings: selection,
    });
  selection[0].topic = "/changed";
  assert.equal(f.state.opens, 0);
  const api = createHealthApi({ glove: definition }),
    d = await api.device("glove").start();
  assert.equal(f.state.request.bindings[0].topic, pose.topic);
  assert.equal(d.api.native, f.host.api);
  assert.equal(d.api.connection(), f.state.connection);
  assert.equal(d.api.connection().nativeMethod().native, true);
  const p = await d.getProfile();
  assert.equal(p.data.profile.sourceId, "bridge-A");
  assert.equal(p.data.profile.subscriptionId, "subscription-1");
  assert.equal(f.state.sequence, 0);
  await api.close();
  assert.equal(d.api.lastCloseResult.forced, false);
  assert.equal(f.state.closes, 1);
});
test("common activity retains five independent finger transforms and raw source attribution", async () => {
  const f = await setup();
  try {
    const raw = f.envelope(pose, {
        extension: { deviceLog: new Uint8Array([1, 255]) },
      }),
      sent = f.state.callbacks.push(raw);
    raw.message.th.transform.translation.x = 77;
    const r = await f.device.getActivity();
    await sent;
    assert.equal(r.status, "ok");
    assert.equal(
      Object.is(r.data.activity.message.th.transform.translation.x, -0),
      true,
    );
    assert.equal(r.data.activity.message.lf.header.stamp.sec, 4);
    assert.equal(r.raw.publisherId, "publisher-A");
    assert.equal(r.raw.extension.deviceLog[1], 255);
    assert.equal(r.raw.message, r.data.activity.message);
  } finally {
    await f.api.close();
  }
});
test("events retain the selected message type and BioTac data without inventing physiological getters", async () => {
  const f = await setup({ bindings: [bio] });
  try {
    assert.equal(f.definition.getActivity, undefined);
    assert.equal((await f.device.getActivity()).status, "unsupported");
    const sent = f.emit(bio),
      r = await f.device.getEvents();
    await sent;
    assert.equal(
      r.data.events.messageType,
      "haptx_interfaces/msg/BiotacNormalized",
    );
    assert.ok(r.data.events.message.values instanceof Float64Array);
    assert.equal((await f.device.getPressure()).status, "unsupported");
    assert.equal(r.raw, r.data.events);
  } finally {
    await f.api.close();
  }
});
test("awaited consumers hold callback credit and one common consumer owns the session", async () => {
  const f = await setup();
  let release, entered;
  const enteredPromise = new Promise((r) => (entered = r)),
    waiting = new Promise((r) => (release = r));
  let acknowledged = false;
  try {
    const running = consumeHealthStream(
      f.device.stream("activity"),
      async (r) => {
        assert.equal(r.status, "ok");
        entered();
        await waiting;
        return false;
      },
    );
    const sent = f.emit().then(() => (acknowledged = true));
    await enteredPromise;
    await tick();
    assert.equal(acknowledged, false);
    assert.equal((await f.device.getEvents()).code, "busy");
    release();
    await running;
    await sent;
    assert.equal(acknowledged, true);
    assert.equal(f.state.closes, 0);
    assert.equal(f.device.api.stats().retainedReadings, 0);
  } finally {
    release?.();
    await f.api.close();
  }
});
test("nonmatching selected event types are explicitly counted while waiting for a pose", async () => {
  const f = await setup({ bindings: [pose, bio] });
  try {
    const read = f.device.getActivity();
    await tick();
    await f.emit(bio);
    const sent = f.emit(pose);
    assert.equal((await read).status, "ok");
    await sent;
    assert.equal(f.device.api.stats().ignored, 1);
    assert.equal(f.device.api.stats().validated, 2);
  } finally {
    await f.api.close();
  }
});
for (const [field, value] of [
  ["sourceId", "other"],
  ["subscriptionId", "other"],
  ["bindingId", "other"],
  ["topic", "/other"],
  ["publisherId", "other"],
  ["messageType", "haptx_interfaces/msg/TactorState"],
])
  test(`callback ${field} drift is terminal before delivery`, async () => {
    const f = await setup();
    const read = f.device.getActivity();
    await assert.rejects(f.emit(pose, { [field]: value }), code("identity"));
    assert.equal((await read).status, "source-error");
    await f.api.close();
    assert.equal(f.device.api.lastFailure, "identity");
    assert.equal(f.state.closes, 1);
  });
test("explicit parent/child frame policy rejects drift while preserve policy keeps native axes untouched", async () => {
  const frames = Object.fromEntries(
      ["th", "ff", "mf", "rf", "lf"].map((k) => [
        k,
        { parent: "operator", child: k },
      ]),
    ),
    f = await setup({ bindings: [{ ...pose, frames }] });
  try {
    const sent = f.emit();
    assert.equal((await f.device.getActivity()).status, "ok");
    await sent;
    const raw = f.envelope();
    raw.message.ff.child_frame_id = "wrong";
    await assert.rejects(f.state.callbacks.push(raw), code("identity"));
    assert.equal(f.device.api.lastFailure, "identity");
  } finally {
    await f.api.close();
  }
});
test("source ordering and receipt clocks are checked without enforcing monotonic ROS time", async () => {
  const f = await setup();
  try {
    let sent = f.emit(pose, { receivedMonotonicNs: 0n });
    assert.equal((await f.device.getActivity()).status, "ok");
    await sent;
    let raw = f.envelope(pose, { receivedMonotonicNs: 0n });
    raw.message.th.header.stamp.sec = -10;
    sent = f.state.callbacks.push(raw);
    assert.equal(
      (await f.device.getActivity()).data.activity.message.th.header.stamp.sec,
      -10,
    );
    await sent;
    await assert.rejects(f.emit(pose, { sequence: 2 }), code("identity"));
  } finally {
    await f.api.close();
  }
});
test("decreasing host clock,invalid payload and envelope capacity fail visibly", async () => {
  for (const variant of ["clock", "payload", "capacity"]) {
    const f = await setup(
      variant === "capacity" ? { decode: { maxBytes: 128 } } : {},
    );
    try {
      if (variant === "clock") {
        const sent = f.emit(pose, { receivedMonotonicNs: 20n });
        await f.device.getActivity();
        await sent;
        await assert.rejects(
          f.emit(pose, { receivedMonotonicNs: 19n }),
          code("identity"),
        );
      }
      if (variant === "payload") {
        const raw = f.envelope();
        delete raw.message.th;
        await assert.rejects(f.state.callbacks.push(raw), code("format"));
      }
      if (variant === "capacity")
        await assert.rejects(f.emit(), code("capacity"));
      await f.api.close();
      assert.equal(f.state.closes, 1);
    } finally {
      await f.api.close();
    }
  }
});
test("overflow terminates unpausable producers instead of silently dropping source records", async () => {
  const f = await setup({ maxBufferedReadings: 1 });
  const first = f.emit();
  try {
    await assert.rejects(f.emit(), code("capacity"));
    await first;
    await f.api.close();
    assert.equal(f.device.api.lastFailure, "capacity");
    assert.equal(f.device.api.stats().retainedBytes, 0);
    assert.equal(f.state.closes, 1);
  } finally {
    await f.api.close();
  }
});
test("source failure and read cancellation unsubscribe and sanitize native exception messages", async () => {
  for (const mode of ["fault", "abort"]) {
    const f = await setup();
    const abort = new AbortController(),
      read = f.device.getActivity({ signal: abort.signal });
    await tick();
    if (mode === "fault") f.state.callbacks.fail(Error("private payload"));
    else abort.abort();
    const result = await read;
    assert.ok(["source-error", "aborted"].includes(result.status));
    assert.ok(!JSON.stringify(result).includes("private"));
    await f.api.close();
    assert.equal(f.state.signal.aborted, true);
    assert.equal(f.state.closes, 1);
  }
});
test("descriptor mismatch closes acquired subscriptions and setup does not retarget native endpoints", async () => {
  const f = hostFixture({
      describe: (d) => (d.bindings[0].publisherId = "other"),
    }),
    definition = haptxRosDevice({
      host: f.host,
      sourceId: "bridge-A",
      bindings: [pose],
    }),
    api = createHealthApi({ glove: definition });
  await assert.rejects(api.device("glove").start());
  assert.equal(f.state.closes, 1);
  assert.equal(definition.api.lastFailure, "identity");
  assert.equal(definition.api.lastCloseResult.forced, false);
  await api.close();
});
test("malformed/forced cleanup preserves uncertainty and blocks reuse of the same host", async () => {
  for (const receipt of [
    { forced: false },
    {
      sourceId: "bridge-A",
      subscriptionId: "subscription-1",
      subscriptionsClosed: false,
      forced: true,
    },
  ]) {
    const f = await setup({}, { closeReceipt: receipt });
    await f.api.close();
    const original = f.definition.api.lastCloseResult;
    assert.equal(original.forced, true);
    await assert.rejects(
      f.device.start(),
      (error) => error.code === "source-error",
    );
    assert.equal(f.state.opens, 1);
    assert.equal(f.device.api.lastFailure, "ownership");
    assert.equal(f.device.api.lastCloseResult, original);
  }
});
test("native cleanup timeout retains ownership until its actual late receipt arrives", async () => {
  let release;
  const closeWait = new Promise((r) => (release = r)),
    f = await setup({ closeTimeoutMs: 10 }, { closeWait });
  await f.api.close();
  assert.equal(f.definition.api.lastCloseResult.status, "unconfirmed");
  assert.equal(f.definition.api.lastCloseResult.code, "deadline");
  release();
  await tick();
  assert.equal(f.definition.api.lastCloseResult.forced, false);
  await f.device.start();
  assert.equal(f.state.opens, 2);
  await f.api.close();
});
test("late open after setup cancellation is cleaned and never activates a stale common session", async () => {
  let release;
  const gate = new Promise((r) => (release = r)),
    f = hostFixture({ beforeOpen: () => gate }),
    definition = haptxRosDevice({
      host: f.host,
      sourceId: "bridge-A",
      bindings: [pose],
    }),
    api = createHealthApi({ glove: definition });
  const pending = api.device("glove").start();
  await tick();
  await api.close();
  await assert.rejects(pending);
  release();
  await tick();
  await tick();
  assert.equal(f.state.closes, 1);
  assert.equal(definition.api.lastCloseResult.forced, false);
  assert.equal(api.device("glove").state(), "setup-required");
});
test("setup callback identity is checked against the returned descriptor before readiness", async () => {
  let credit;
  const f = hostFixture({
      beforeOpen: ({ callbacks, request }) => {
        credit = callbacks.push({
          sourceId: request.sourceId,
          subscriptionId: "wrong",
          bindingId: pose.id,
          topic: pose.topic,
          publisherId: pose.publisherId,
          messageType: "haptx_interfaces/msg/HaptxState",
          sequence: 1,
          receivedMonotonicNs: 1n,
          message: fixtures().HaptxState,
        });
        credit.catch(() => {});
      },
    }),
    definition = haptxRosDevice({
      host: f.host,
      sourceId: "bridge-A",
      bindings: [pose],
    }),
    api = createHealthApi({ glove: definition });
  await assert.rejects(api.device("glove").start());
  await credit.catch(() => {});
  await api.close();
  assert.equal(f.state.closes, 1);
  assert.equal(definition.api.lastFailure, "identity");
  assert.equal(definition.api.lastCloseResult.forced, true);
});
test("a failed open with a checked host cleanup receipt is reusable;missing evidence remains unconfirmed", async () => {
  const failure = Object.assign(Error("private"), {
      closeResult: {
        sourceId: "bridge-A",
        subscriptionId: "attempt-1",
        subscriptionsClosed: true,
        forced: false,
      },
    }),
    f = hostFixture({ openError: failure }),
    definition = haptxRosDevice({
      host: f.host,
      sourceId: "bridge-A",
      bindings: [pose],
    }),
    api = createHealthApi({ glove: definition });
  await assert.rejects(api.device("glove").start());
  assert.equal(definition.api.lastCloseResult.forced, false);
  await assert.rejects(api.device("glove").start());
  assert.equal(f.state.opens, 2);
  await api.close();
  const g = hostFixture({ openError: Error("private") }),
    d = haptxRosDevice({
      host: g.host,
      sourceId: "bridge-A",
      bindings: [pose],
    }),
    other = createHealthApi({ glove: d });
  await assert.rejects(other.device("glove").start());
  assert.equal(d.api.lastCloseResult.forced, true);
  await assert.rejects(other.device("glove").start());
  assert.equal(g.state.opens, 1);
  await other.close();
});
test("bad configuration is rejected before opening and late callbacks cannot enter a new generation", async () => {
  const f = hostFixture();
  assert.doesNotThrow(() =>
    haptxRosDevice({
      host: f.host,
      sourceId: "bridge-A",
      bindings: [pose],
      decode: { maxBytes: 1 },
    }),
  );
  assert.throws(() =>
    haptxRosDevice({
      host: f.host,
      sourceId: "bridge-A",
      bindings: [pose],
      decode: null,
    }),
  );
  for (const bindings of [
    [],
    [{ ...pose, frames: undefined }],
    [pose, pose],
    [{ ...pose, topic: "/test/*" }],
    [{ ...bio, frames: "preserve" }],
  ])
    assert.throws(() =>
      haptxRosDevice({ host: f.host, sourceId: "bridge-A", bindings }),
    );
  assert.equal(f.state.opens, 0);
  const definition = haptxRosDevice({
      host: f.host,
      sourceId: "bridge-A",
      bindings: [pose],
    }),
    api = createHealthApi({ glove: definition }),
    d = await api.device("glove").start(),
    old = f.state.callbacks;
  await api.close();
  await d.start();
  await assert.rejects(old.push(f.envelope()), code("closed"));
  const sent = f.emit();
  assert.equal((await d.getActivity()).status, "ok");
  await sent;
  await api.close();
});

test("all six selected message families remain available as typed events", async () => {
  const selections = [
      "HaptxState",
      "BiotacNormalized",
      "FingerBrakeState",
      "FullHandState",
      "TactorGroupState",
      "TactorState",
    ].map((type, i) => ({
      id: "topic" + i,
      type,
      topic: "/test/topic" + i,
      publisherId: "publisher" + i,
      ...(type === "HaptxState" ? { frames: "preserve" } : {}),
    })),
    f = await setup({ bindings: selections });
  try {
    for (const selected of selections) {
      const sent = f.emit(selected),
        r = await f.device.getEvents();
      await sent;
      assert.equal(
        r.data.events.messageType,
        "haptx_interfaces/msg/" + selected.type,
      );
      assert.equal(r.data.events.message, r.raw.message);
    }
  } finally {
    await f.api.close();
  }
});
test("a valid initial callback can queue before open completes without fabricating readiness or waiting for credit", async () => {
  let credit;
  const f = hostFixture({
      beforeOpen: ({ connection, callbacks, request }) => {
        credit = callbacks.push({
          sourceId: request.sourceId,
          subscriptionId: connection.descriptor.subscriptionId,
          bindingId: pose.id,
          topic: pose.topic,
          publisherId: pose.publisherId,
          messageType: "haptx_interfaces/msg/HaptxState",
          sequence: 1,
          receivedMonotonicNs: 0n,
          message: fixtures().HaptxState,
        });
      },
    }),
    definition = haptxRosDevice({
      host: f.host,
      sourceId: "bridge-A",
      bindings: [pose],
    }),
    api = createHealthApi({ glove: definition });
  try {
    const d = await api.device("glove").start();
    assert.equal(d.api.stats().retainedReadings, 1);
    assert.equal((await d.getActivity()).status, "ok");
    await credit;
  } finally {
    await api.close();
  }
});
test("profile calls with stale source contexts cannot read a newer native subscription", async () => {
  const f = hostFixture(),
    definition = haptxRosDevice({
      host: f.host,
      sourceId: "bridge-A",
      bindings: [pose],
    }),
    api = createHealthApi({ glove: definition }),
    d = api.device("glove");
  const first = await d.setup();
  await d.disconnect();
  await d.start();
  try {
    assert.throws(
      () =>
        definition.getProfile(undefined, {
          source: d.source,
          session: first.session,
          signal: new AbortController().signal,
        }),
      code("closed"),
    );
    const abort = new AbortController();
    abort.abort();
    assert.throws(
      () =>
        definition.getProfile(undefined, {
          source: d.source,
          session: undefined,
          signal: abort.signal,
        }),
      code("aborted"),
    );
  } finally {
    await api.close();
  }
});
test("one host cannot be opened concurrently through different common definitions", async () => {
  const f = hostFixture(),
    a = haptxRosDevice({
      host: f.host,
      sourceId: "bridge-A",
      bindings: [pose],
    }),
    b = haptxRosDevice({
      host: f.host,
      sourceId: "bridge-A",
      bindings: [pose],
    }),
    api = createHealthApi({ a, b });
  await api.device("a").start();
  await assert.rejects(api.device("b").start());
  assert.equal(f.state.opens, 1);
  await api.device("a").disconnect();
  await api.device("b").start();
  assert.equal(f.state.opens, 2);
  await api.close();
});
test("setup deadline retains pending ownership until late native cleanup is actually reported", async () => {
  let release;
  const gate = new Promise((r) => (release = r)),
    f = hostFixture({ beforeOpen: () => gate }),
    definition = haptxRosDevice({
      host: f.host,
      sourceId: "bridge-A",
      bindings: [pose],
    }),
    api = createHealthApi({ glove: definition }, { setupTimeoutMs: 10 });
  await assert.rejects(api.device("glove").start(), code("deadline"));
  assert.equal(definition.api.lastCloseResult.forced, true);
  release();
  await tick();
  await tick();
  assert.equal(definition.api.lastCloseResult.forced, false);
  await api.device("glove").start();
  assert.equal(f.state.opens, 2);
  await api.close();
});
test("a host open error cannot claim cleanup for another source or execute a receipt getter", async () => {
  let calls = 0;
  const e = Error("private");
  Object.defineProperty(e, "closeResult", {
    get() {
      calls++;
      return {};
    },
  });
  const f = hostFixture({ openError: e }),
    d = haptxRosDevice({
      host: f.host,
      sourceId: "bridge-A",
      bindings: [pose],
    }),
    api = createHealthApi({ glove: d });
  await assert.rejects(api.device("glove").start());
  assert.equal(calls, 0);
  assert.equal(d.api.lastCloseResult.forced, true);
  await api.close();
  const error = Object.assign(Error("private"), {
      closeResult: {
        sourceId: "other",
        subscriptionId: "attempt",
        subscriptionsClosed: true,
        forced: false,
      },
    }),
    g = hostFixture({ openError: error }),
    other = haptxRosDevice({
      host: g.host,
      sourceId: "bridge-A",
      bindings: [pose],
    }),
    second = createHealthApi({ glove: other });
  await assert.rejects(second.device("glove").start());
  assert.equal(other.api.lastCloseResult.forced, true);
  await second.close();
});

test("startup accepts a caller signal without forwarding it or permitting a source override", async () => {
  let release;
  const gate = new Promise((r) => (release = r)),
    f = hostFixture({ beforeOpen: () => gate }),
    definition = haptxRosDevice({
      host: f.host,
      sourceId: "bridge-A",
      bindings: [pose],
    }),
    api = createHealthApi({ glove: definition }),
    d = api.device("glove"),
    abort = new AbortController();
  const pending = d.start({ signal: abort.signal });
  await tick();
  abort.abort();
  await assert.rejects(pending, code("aborted"));
  assert.equal(f.state.request.signal, undefined);
  release();
  await tick();
  await tick();
  assert.equal(f.state.closes, 1);
  const invalid = await d.setup({ sourceId: "retarget" });
  assert.equal(invalid.status, "source-error");
  assert.equal(f.state.opens, 1);
  await api.close();
});

test("factory inspection never invokes API/open getters;prototype methods keep their native receiver", async () => {
  let calls = 0;
  for (const key of ["api", "open"]) {
    const f = hostFixture();
    Object.defineProperty(f.host, key, {
      get() {
        calls++;
        throw Error("should not run");
      },
    });
    assert.throws(
      () =>
        haptxRosDevice({
          host: f.host,
          sourceId: "bridge-A",
          bindings: [pose],
        }),
      code("input"),
    );
  }
  assert.equal(calls, 0);
  const f = hostFixture(),
    method = f.host.open;
  class Host {
    api = f.host.api;
    open(request, callbacks, signal) {
      assert.ok(this instanceof Host);
      return method(request, callbacks, signal);
    }
  }
  const host = new Host(),
    definition = haptxRosDevice({
      host,
      sourceId: "bridge-A",
      bindings: [pose],
    }),
    api = createHealthApi({ glove: definition });
  await api.device("glove").start();
  await api.close();
  assert.equal(f.state.closes, 1);
});
