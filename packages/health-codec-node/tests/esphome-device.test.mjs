import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi, consumeHealthStream } from "health-codec/api";
import { EsphomeNativeError as E } from "health-codec/local/esphome/native";
import {
  connectEsphomeDevice,
  esphomeEntityProfiles,
} from "../src/esphome-session.mjs";
import { esphomeNativeDevice } from "../src/esphome-device.mjs";
import { startEsphomePeer } from "./esphome-test-peer.mjs";
import {
  selectedFixture,
  domainFixture,
  deviceBindings,
  packet,
} from "./esphome-selected-fixture.mjs";
const code = (c) => (e) => e instanceof E && e.code === c,
  turn = () => new Promise((r) => setTimeout(r, 0));
async function until(fn) {
  for (let i = 0; i < 200; i++) {
    if (fn()) return;
    await turn();
  }
  assert.fail("expected update");
}
async function peer(t, fixture = selectedFixture(), scenario = "happy") {
  const p = await startEsphomePeer({ ...fixture, scenario });
  t.after(() => p.close());
  return p;
}
async function open(
  t,
  bindings = deviceBindings,
  fixture = selectedFixture(),
  options = {},
  callbacks = {},
  scenario = "happy",
) {
  const p = await peer(t, fixture, scenario),
    c = await connectEsphomeDevice(
      bindings,
      { ...p.options, ...options },
      callbacks,
    );
  t.after(() => c.close());
  return c;
}
for (const [domain, p] of Object.entries(esphomeEntityProfiles))
  test(
    "selected native " + domain + " descriptor and data family",
    async (t) => {
      const f = domainFixture(domain),
        c = await open(t, { value: { domain, key: 0 } }, f);
      assert.equal(c.snapshot().catalog.length, 1);
      assert.equal(c.snapshot().selected.value.domain, domain);
      if (p.state) {
        const r = await c.current("value");
        assert.deepEqual(r.data, f.expected);
        assert.equal(r.kind, p.kind);
        assert.equal(r.entity.raw.event.name, p.info);
        assert.equal(r.raw.event.name, p.state);
        assert.equal(r.data.device_id, 0);
      } else {
        assert.deepEqual(c.snapshot().metadataOnlyKeys, ["value"]);
        assert.equal(c.snapshot().entities.value, undefined);
        await assert.rejects(() => c.current("value"), code("unsupported"));
      }
    },
  );
test("complete native discovery catalog retains buttons,services,args and separate measurement units", async (t) => {
  const c = await open(t),
    r = await c.current("heartRate");
  assert.equal(c.snapshot().catalog.length, 5);
  assert.equal(r.data.state, 0);
  assert.equal(r.data.unit_of_measurement, undefined);
  assert.equal(r.entity.data.unit_of_measurement, "bpm");
  assert.equal(
    c.snapshot().catalog.find((d) => d.domain === "service").data.args[0].name,
    "label",
  );
  assert.equal(r.raw.source.targetUserId, "participant");
  assert.ok(r.raw.wireBytes instanceof Uint8Array);
  assert.equal(r.raw.event.message.raw.message, undefined);
});
test("empty selected owner discovers all metadata without inventing getters or state subscriptions", async (t) => {
  const c = await open(t, {});
  assert.equal(c.snapshot().catalog.length, 5);
  assert.deepEqual(c.snapshot().unobservedKeys, []);
  assert.equal(c.stats().discoveryComplete, true);
});
test("native deviceId and key0 defaults only affect identity lookup;raw wire absence stays absent", async (t) => {
  const f = {
      catalog: [
        packet("ListEntitiesSensorResponse", {
          key: 0,
          name: "Zero",
          object_id: "zero",
        }),
        packet("ListEntitiesSensorResponse", {
          key: 0,
          name: "Zero",
          object_id: "zero",
          device_id: 2,
        }),
      ],
      states: [
        packet("SensorStateResponse", { key: 0, state: 0 }),
        packet("SensorStateResponse", { key: 0, state: 2, device_id: 2 }),
      ],
    },
    c = await open(
      t,
      {
        main: { domain: "sensor", name: "Zero" },
        sub: { domain: "sensor", key: 0, deviceId: 2 },
      },
      f,
    );
  assert.equal((await c.current("main")).data.state, 0);
  assert.equal((await c.current("main")).data.device_id, undefined);
  assert.equal((await c.current("sub")).data.state, 2);
});
test("duplicate bindings share one original record;later native payloads never inherit omitted scalar fields", async (t) => {
  const f = selectedFixture(),
    c = await open(
      t,
      { a: deviceBindings.heartRate, b: deviceBindings.heartRate },
      f,
    );
  await c.current("a");
  assert.equal(c.entity("a").raw, c.entity("b").raw);
  const p = c.session.send("SubscribeStatesRequest", {});
  await p;
  assert.equal(c.entity("a").data.missing_state, false);
});
test("states arriving during discovery retain original receipts and are resolved only after Done", async (t) => {
  const c = await open(
    t,
    deviceBindings,
    selectedFixture(),
    {},
    {},
    "early-state",
  );
  assert.equal((await c.current("heartRate")).data.state, 0);
  assert.equal(c.snapshot().unobservedKeys.length, 0);
});
for (const kind of ["missing", "ambiguous", "duplicate"])
  test(
    kind + " native selection fails rather than guessing an entity",
    async (t) => {
      const f = selectedFixture();
      if (kind === "ambiguous")
        f.catalog.push(
          packet("ListEntitiesSensorResponse", {
            key: 99,
            name: "Pulse & 温度",
            object_id: "other",
          }),
        );
      if (kind === "duplicate") f.catalog.push(f.catalog[0]);
      const p = await peer(t, f);
      const bindings = {
        value:
          kind === "missing"
            ? { domain: "sensor", name: "unknown" }
            : kind === "ambiguous"
              ? { domain: "sensor", name: "Pulse & 温度" }
              : deviceBindings.heartRate,
      };
      await assert.rejects(
        () => connectEsphomeDevice(bindings, p.options),
        (e) => code("identity")(e) && e.closeResult.forced === false,
      );
    },
  );
test("shared IR/RF native key ambiguity is fenced even if only one of the two domains is selected", async (t) => {
  const f = {
      catalog: [
        packet("ListEntitiesInfraredResponse", { key: 1, name: "IR" }),
        packet("ListEntitiesRadioFrequencyResponse", { key: 1, name: "RF" }),
      ],
      states: [packet("InfraredRFReceiveEvent", { key: 1, timings: [1, -2] })],
    },
    p = await peer(t, f);
  let c;
  try {
    c = await connectEsphomeDevice(
      { ir: { domain: "infrared", key: 1 } },
      p.options,
    );
    t.after(() => c.close());
    await assert.rejects(() => c.current("ir"), code("identity"));
  } catch (e) {
    assert.equal(e.code, "identity");
  }
  const scalar=selectedFixture();scalar.catalog.push(...f.catalog);scalar.states.unshift(...f.states);
  const other=await open(t,{pulse:deviceBindings.heartRate},scalar);
  assert.equal((await other.current('pulse')).data.state,0);
  assert.equal(other.closed,false);
});
test("catalog and retained memory bounds close acquisition during discovery", async (t) => {
  for (const options of [{ maxEntities: 1 }, { maxRetainedBytes: 1024 }]) {
    const p = await peer(t);
    await assert.rejects(
      () => connectEsphomeDevice(deviceBindings, { ...p.options, ...options }),
      (e) => code("capacity")(e) && e.closeResult.forced === false,
    );
  }
});
test("discovery completion and first-state deadlines are separate and owned", async (t) => {
  const p = await peer(t, selectedFixture(), "missing-done");
  await assert.rejects(
    () =>
      connectEsphomeDevice(deviceBindings, {
        ...p.options,
        discoveryTimeoutMs: 10,
      }),
    code("deadline"),
  );
  const f = selectedFixture();
  f.states = [];
  const c = await open(t, deviceBindings, f, { firstStateTimeoutMs: 10 });
  await assert.rejects(() => c.current("heartRate"), code("deadline"));
  assert.equal(c.closed, true);
});
test("native observers preserve proxy records and full typed send while the owner holds its single cursor", async (t) => {
  const f = selectedFixture();
  f.responses = {
    73: [
      packet("BluetoothGATTReadResponse", {
        address: 1n,
        handle: 2,
        data: Uint8Array.of(0, 255),
      }),
    ],
  };
  const c = await open(t, deviceBindings, f);
  let value;
  const stop = c.subscribe((r) => (value = r), {
    filter: (r) =>
      r.event.kind === "message" &&
      r.event.name === "BluetoothGATTReadResponse",
  });
  await c.session.send("BluetoothGATTReadRequest", { address: 1n, handle: 2 });
  await until(() => !!value);
  assert.deepEqual([...value.event.message.data.data], [0, 255]);
  assert.equal(stop(), true);
  assert.equal(c.stats().nativeSubscribers, 0);
});
test("logs are opt-in binary native events without a cached archive", async (t) => {
  const seen = [],
    c = await open(
      t,
      deviceBindings,
      selectedFixture(),
      { includeLogs: true },
      { push: (r) => seen.push(r) },
    );
  await c.session.send("SubscribeLogsRequest", { level: 3 });
  await until(() =>
    seen.some(
      (r) =>
        r.kind === "native" && r.raw.event.name === "SubscribeLogsResponse",
    ),
  );
  assert.equal(
    seen.find((r) => r.kind === "native").raw.event.message.data.message[0],
    255,
  );
  assert.equal(
    c.snapshot().events.some((r) => r.kind === "native"),
    false,
  );
});
test("node-global camera acquisition is explicit and retains native chunks without image assembly", async (t) => {
  const f = domainFixture("camera");
  f.camera = f.states;
  f.states = [];
  const c = await open(t, { image: { domain: "camera", key: 0 } }, f);
  assert.equal(c.entity("image"), undefined);
  await c.session.send("CameraImageRequest", { single: true });
  const r = await c.current("image");
  assert.equal(r.kind, "camera-chunk");
  assert.deepEqual([...r.data.data], [0, 255]);
  assert.equal(r.data.done, false);
});
test("first-state abort fences acquisition and clears retained caches before close completes", async (t) => {
  const f = selectedFixture();
  f.states = [];
  const c = await open(t, deviceBindings, f),
    abort = new AbortController(),
    p = c.current("heartRate", { signal: abort.signal });
  abort.abort();
  await assert.rejects(() => p, code("closed"));
  assert.throws(() => c.snapshot(), code("closed"));
  assert.equal((await c.close()).forced, false);
  assert.equal(c.stats().retainedBytes, 0);
});
test("common setup guidance,concrete cache getters,profile,devices and full native .api", async (t) => {
  const p = await peer(t),
    definition = esphomeNativeDevice(deviceBindings, p.options),
    h = createHealthApi({ node: definition }).device("node");
  t.after(() => h.disconnect());
  assert.equal(
    (await h.setup({ apiReady: false })).action.kind,
    "native-permission",
  );
  await h.start({});
  const r = await h.getHeartRate();
  assert.equal(r.status, "ok");
  assert.equal(r.data.heartRate.state, 0);
  assert.equal(r.raw.entity.data.unit_of_measurement, "bpm");
  assert.equal((await h.getSleep()).data.sleep.state, "");
  assert.equal((await h.getActivity()).data.activity.state, false);
  assert.equal((await h.getProfile()).data.profile.catalog.length, 5);
  assert.equal((await h.getDevices()).data.devices.name, "fixture");
  await h.api.connection().session.send("PingRequest", {});
  assert.equal(h.capabilities().read.includes("eeg"), false);
  await h.disconnect();
  assert.equal(h.api.lastCloseResult.forced, false);
});
test("common first replay and live callback use the same selected native cache", async (t) => {
  const p = await peer(t),
    h = createHealthApi({
      node: esphomeNativeDevice(
        { heartRate: deviceBindings.heartRate },
        p.options,
      ),
    }).device("node");
  t.after(() => h.disconnect());
  await h.start({});
  await h.getHeartRate();
  let seen = 0;
  await consumeHealthStream(h.stream("heartRate", {}), async (r) => {
    assert.equal(r.status, "ok");
    seen++;
    if (seen === 1) {
      assert.equal(r.raw.kind, "cache-replay");
      queueMicrotask(
        () =>
          void h.api.connection().session.send("SubscribeStatesRequest", {}),
      );
      return;
    }
    assert.equal(r.data.heartRate.state, 0);
    await turn();
    return false;
  });
  assert.equal(seen, 2);
});
test("common definition supplies token setup without forcing a connection or conflicting credential sources", async () => {
  const h = createHealthApi({
    node: esphomeNativeDevice(
      { heartRate: deviceBindings.heartRate },
      { host: "127.0.0.1", targetUserId: "p", connectionId: "c" },
    ),
  }).device("node");
  assert.equal((await h.setup({})).action.kind, "token");
  await h.disconnect();
  assert.throws(
    () =>
      esphomeNativeDevice(
        { heartRate: { domain: "button", name: "Button" } },
        { host: "127.0.0.1", targetUserId: "p", connectionId: "c" },
      ),
    code("unsupported"),
  );
});
test("later state fields remain wire-present only and never inherit prior scalar/default fields", async (t) => {
  const f = selectedFixture();
  f.statesNext = [
    packet("SensorStateResponse", { key: 0x89abcdef, missing_state: true }),
  ];
  const c = await open(t, { value: deviceBindings.heartRate }, f);
  await c.current("value");
  await c.session.send("SubscribeStatesRequest", {});
  await until(() => c.entity("value").data.missing_state === true);
  assert.equal(c.entity("value").data.state, undefined);
  assert.equal(c.entity("value").entity.data.unit_of_measurement, "bpm");
});
test("slow selected callbacks close on bounded credits while irrelevant updates are filtered before credit", async (t) => {
  const c = await open(
    t,
    { value: deviceBindings.heartRate },
    selectedFixture(),
    { maxPendingCallbacks: 1 },
    { filter: (r) => r.kind !== "native", push: () => new Promise(() => {}) },
  );
  await c.current("value");
  await c.session.send("SubscribeStatesRequest", {});
  await c.session.send("SubscribeStatesRequest", {});
  await until(() => c.closed);
  assert.equal((await c.close()).forced, false);
  const other = await open(
    t,
    { value: deviceBindings.heartRate },
    selectedFixture(),
    { maxPendingCallbacks: 1 },
    { filter: () => false, push: () => new Promise(() => {}) },
  );
  for (let i = 0; i < 5; i++)
    await other.session.send("SubscribeStatesRequest", {});
  await turn();
  assert.equal(other.closed, false);
  assert.equal(other.stats().pendingCallbacks, 0);
});
test("common credit overflow stops source instead of silently dropping selected values", async (t) => {
  const p = await peer(t),
    h = createHealthApi({
      node: esphomeNativeDevice(
        { heartRate: deviceBindings.heartRate },
        { ...p.options, maxBufferedReadings: 1 },
      ),
    }).device("node");
  t.after(() => h.disconnect());
  await h.start({});
  await h.getHeartRate();
  const c = h.api.connection(),
    it = h.stream("heartRate", {})[Symbol.asyncIterator]();
  await it.next();
  await c.session.send("SubscribeStatesRequest", {});
  await until(() => c.closed);
  await it.return();
});
test("native listener filters and unsubscribe do not consume unrelated credits or hide session methods", async (t) => {
  const c = await open(t);
  const remove = c.subscribe(() => new Promise(() => {}), {
    filter: (r) =>
      r.event.kind === "message" && r.event.name === "SubscribeLogsResponse",
  });
  for (let i = 0; i < 5; i++)
    await c.session.send("SubscribeStatesRequest", {});
  await turn();
  assert.equal(c.closed, false);
  assert.equal(c.stats().pendingCallbacks, 0);
  assert.equal(remove(), true);
  const stops = [];
  for (let i = 0; i < 16; i++) stops.push(c.subscribe(() => {}));
  assert.throws(() => c.subscribe(() => {}), code("capacity"));
  for (const s of stops) s();
});
test("explicit native re-list responses remain accessible without mutating active selection identities", async (t) => {
  const c = await open(t);
  let seen = 0;
  c.subscribe(() => seen++, {
    filter: (r) =>
      r.event.kind === "message" &&
      r.event.name === "ListEntitiesSensorResponse",
  });
  const initial = c.snapshot().selected.heartRate;
  await c.session.send("ListEntitiesRequest", {});
  await until(() => seen === 1);
  assert.equal(c.snapshot().selected.heartRate, initial);
  assert.equal(c.snapshot().catalog.length, 5);
});
test("setup-supplied encryption uses one credential source and retains failed-start cleanup receipt", async (t) => {
  const p = await peer(t),
    { encryption, ...options } = p.options,
    h = createHealthApi({
      node: esphomeNativeDevice(deviceBindings, options),
    }).device("node");
  t.after(() => h.disconnect());
  await h.start({ encryption });
  assert.equal((await h.getHeartRate()).data.heartRate.state, 0);
  const other = createHealthApi({
    node: esphomeNativeDevice(
      { heartRate: { domain: "sensor", name: "missing" } },
      p.options,
    ),
  }).device("node");
  await assert.rejects(() => other.start({ encryption }));
  assert.equal(other.api.lastCloseResult, undefined);
  await h.disconnect();
  const second = await peer(t),
    bad = createHealthApi({
      node: esphomeNativeDevice(
        { heartRate: { domain: "sensor", name: "missing" } },
        second.options,
      ),
    }).device("node");
  await assert.rejects(() => bad.start({}));
  assert.equal(bad.api.lastCloseResult.forced, false);
  await bad.disconnect();
});
test("malformed selectors/options reject without executing accessors or retargeting setup", async () => {
  const opts = {
    host: "127.0.0.1",
    targetUserId: "p",
    connectionId: "c",
    encryption: { mode: "plaintext", allowInsecureLocal: true },
  };
  for (const selector of [
    { domain: "sensor", name: "Value", key: 1 },
    { domain: "no-such-domain", key: 0 },
    { domain: "sensor", key: -1 },
    { domain: "sensor", objectId: "" },
  ])
    assert.throws(
      () => esphomeNativeDevice({ heartRate: selector }, opts),
      code("input"),
    );
  let called = false;
  assert.throws(
    () =>
      esphomeNativeDevice(
        {
          get heartRate() {
            called = true;
            return deviceBindings.heartRate;
          },
        },
        opts,
      ),
    code("input"),
  );
  assert.equal(called, false);
  await assert.rejects(()=>connectEsphomeDevice(JSON.parse('{"__proto__":{"domain":"sensor","key":0}}'),opts),code('input'));
  await assert.rejects(()=>connectEsphomeDevice({value:{domain:'service',objectId:'not-a-native-field'}},opts),code('input'));
  await assert.rejects(
    () => connectEsphomeDevice(deviceBindings, { ...opts, logLevel: 5 }),
    code("input"),
  );
});
