import test from "node:test";
import assert from "node:assert/strict";
import { circularDevice } from "../dist/local/circular.js";
import { createHealthApi } from "../dist/api/index.js";
import { circularFixture as fixture } from "./circular-fixture.mjs";
const q = { fromTimeMs: 0, toTimeMs: 3000 },
  handle = (h, extra = {}) =>
    createHealthApi({
      ring: circularDevice({ ...h.options, ...extra }),
    }).device("ring");
test("inert profile requires selected publisher IDs;cloud credentials/accessors are not native setup", () => {
  const h = fixture();
  handle(h);
  assert.equal(h.calls.length, 0);
  for (const extra of [
    { originAppIds: [] },
    { provider: "cloud" },
    { apiKey: "not-accepted" },
    { temperatureRecord: "hrvRmssd" },
  ])
    assert.throws(() => circularDevice({ ...h.options, ...extra }));
  let reads = 0;
  assert.throws(() =>
    circularDevice({
      ...h.options,
      get originAppIds() {
        reads++;
        return ["guessed"];
      },
    }),
  );
  assert.equal(reads, 0);
});
test("default setup reads no data,prompts only when requested and profile identifies the store contract", async () => {
  for (const provider of ["health-connect", "healthkit"]) {
    const h = fixture(provider),
      d = handle(h);
    await d.start({});
    assert.deepEqual(
      h.calls.map((c) => c[0]),
      ["availability", "access"],
    );
    assert.deepEqual(h.calls[1][1].metrics, ["sleep", "heartRate"]);
    const p = (await d.getProfile()).data.profile;
    assert.equal(p.brand, "Circular");
    assert.equal(p.deviceIdentity, "publisher-only");
    assert.equal(p.temperatureRecord, undefined);
    assert.equal(p.rawEcg, false);
    assert.equal(h.calls.length, 2);
    await d.disconnect();
    assert.equal(d.api.closed, true);
  }
});
test("each provider keeps its actual HRV statistic,native type,units and source clocks without conversion", async () => {
  for (const [provider, metric] of [
    ["health-connect", "hrvRmssd"],
    ["healthkit", "hrvSdnn"],
  ]) {
    const h = fixture(provider),
      d = handle(h);
    await d.start({ metrics: [metric] });
    const r = await d.getHrv(q);
    assert.equal(r.status, "ok");
    assert.equal(r.raw.metric, metric);
    const x = r.raw.changes[0].record;
    assert.equal(x.value, 31.25);
    assert.equal(x.unit, "ms");
    assert.equal(x.metric, metric);
    assert.equal(x.nativeType, h.record(metric).nativeType);
    assert.equal(x.startZoneOffsetSeconds, -3600);
    assert.equal(x.origin.appId, "observed.circular.publisher");
    assert.equal(x.source.deviceId, "phone-store");
    await d.disconnect();
  }
});
test("sleep,heart-rate,steps,SpO2 and respiration use the same canonical page without brand reshaping", async () => {
  const h = fixture(),
    d = handle(h),
    pairs = [
      ["getSleep", "sleep"],
      ["getHeartRate", "heartRate"],
      ["getSteps", "steps"],
      ["getOxygenSaturation", "bloodOxygen"],
      ["getRespiration", "respiratoryRate"],
    ];
  await d.start({ metrics: pairs.map((p) => p[1]) });
  for (const [method, metric] of pairs) {
    const r = await d[method](q);
    assert.equal(r.status, "ok");
    assert.equal(r.raw.metric, metric);
    assert.equal(Object.values(r.data)[0], r.raw);
    assert.equal(r.raw.nextCursor.version, 2);
    assert.deepEqual(r.raw.originAppIds, ["observed.circular.publisher"]);
  }
  await d.disconnect();
});
test("sport sessions preserve native composite fields and provider-specific routes/events", async () => {
  for (const provider of ["health-connect", "healthkit"]) {
    const h = fixture(provider),
      d = handle(h);
    await d.start({ metrics: ["exercise"] });
    const r = await d.getActivity(q),
      x = r.raw.changes[0].record;
    assert.equal(x.kind, "exercise");
    assert.equal(x.activityType, 55);
    assert.equal(x.laps[0].lengthMeters, 0);
    assert.equal(x.segments[0].repetitions, 3);
    if (provider === "health-connect") {
      assert.equal(x.route[0].altitudeMeters, 0);
      assert.equal(x.routeState, "available");
    } else {
      assert.equal(x.routeState, "not-requested");
      assert.equal(x.events[0].type, 4);
    }
    await d.disconnect();
  }
});
test("temperature is unadvertised unless the host selects an actual observed native type", async () => {
  const h = fixture(),
    definition = circularDevice(h.options);
  assert.equal("getTemperature" in definition, false);
  const d = handle(h);
  await d.start({});
  assert.equal((await d.getTemperature(q)).status, "unsupported");
  assert.equal(h.calls.filter((c) => c[0] === "history").length, 0);
  await d.disconnect();
  assert.throws(() =>
    circularDevice({
      ...fixture("healthkit").options,
      temperatureRecord: "skinTemperature",
    }),
  );
});
test("explicit Android skin deltas remain distinct from an explicit scalar temperature route", async () => {
  for (const [type, kind] of [
    ["skinTemperature", "skin-temperature"],
    ["bodyTemperature", "quantity"],
  ]) {
    const h = fixture(),
      d = handle(h, { temperatureRecord: type });
    await d.start({ metrics: [type] });
    const r = await d.getTemperature(q),
      x = r.raw.changes[0].record;
    assert.equal(x.kind, kind);
    assert.equal(r.raw.metric, type);
    if (type === "skinTemperature") {
      assert.deepEqual([...x.deltasCelsius], [-0.25, 0.5]);
      assert.equal("baselineCelsius" in x, false);
      assert.equal("value" in x, false);
    } else {
      assert.equal(x.value, 35.125);
      assert.equal("deltasCelsius" in x, false);
    }
    await d.disconnect();
  }
});
test("Apple explicit temperature supports only selected observed quantities and keeps read access unknown", async () => {
  const h = fixture("healthkit"),
    d = handle(h, { temperatureRecord: "bodyTemperature" });
  const s = await d.setup({
    metrics: ["bodyTemperature"],
    requestPermissions: true,
  });
  assert.equal(s.session.permissions.readAccess.bodyTemperature, "unknown");
  assert.equal((await d.getTemperature(q)).raw.changes[0].record.value, 35.125);
  assert.equal("beginChanges" in d.api, false);
  await d.disconnect();
});
test("untyped getter record overrides cannot retarget even another selected metric", async () => {
  const h = fixture(),
    d = handle(h, { temperatureRecord: "skinTemperature" });
  await d.start({ metrics: ["heartRate", "hrvRmssd", "skinTemperature"] });
  for (const method of ["getHrv", "getTemperature"])
    assert.equal(
      (await d[method]({ ...q, record: "heartRate" })).status,
      "source-error",
    );
  assert.equal(h.calls.filter((c) => c[0] === "history").length, 0);
  await d.disconnect();
});
test("unsupported setup choices fail before native I/O;missing native feature is an actionable setup state", async () => {
  for (const input of [
    { metrics: [] },
    { metrics: ["bodyMass"] },
    { metrics: ["skinTemperature"] },
    { requestPermissions: "yes" },
  ]) {
    const h = fixture(),
      d = handle(h);
    await assert.rejects(d.start(input));
    assert.equal(h.calls.length, 0);
  }
  const h = fixture(),
    old = h.bridge.availability;
  h.bridge.availability = async (x) => ({
    ...(await old(x)),
    metrics: ["heartRate", "sleep"],
  });
  const d = handle(h, { temperatureRecord: "skinTemperature" }),
    s = await d.setup({
      metrics: ["skinTemperature"],
      requestPermissions: true,
    });
  assert.equal(s.status, "action-required");
  assert.deepEqual(
    h.calls.map((c) => c[0]),
    ["availability"],
  );
  await d.disconnect();
});
test("native changes/deletions remain scoped and cursor reuse across publishers fails before I/O", async () => {
  const h = fixture(),
    d = handle(h);
  await d.start({});
  const cursor = await d.api.beginChanges("sleep"),
    page = await d.api.changesPage({ metric: "sleep", cursor });
  assert.equal(page.changes[0].type, "delete");
  assert.deepEqual(page.nextCursor.originAppIds, [
    "observed.circular.publisher",
  ]);
  await assert.rejects(
    d.api.changesPage({
      metric: "sleep",
      cursor: { ...cursor, originAppIds: ["different.publisher"] },
    }),
    /scope/,
  );
  await d.disconnect();
});
test("native sample budget rejects a full page without delivery or an accepted cursor", async () => {
  const h = fixture(),
    d = handle(h, {
      temperatureRecord: "skinTemperature",
      maxPointsPerResponse: 1,
    });
  await d.start({ metrics: ["skinTemperature"] });
  const r = await d.getTemperature(q);
  assert.equal(r.status, "source-error");
  assert.equal("data" in r, false);
  assert.equal("raw" in r, false);
  await d.disconnect();
});
