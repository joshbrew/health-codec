import test from "node:test";
import assert from "node:assert/strict";
import { wire, samsungFixture } from "./samsung-history-fixture.mjs";
import { samsungHealthDevice } from "../dist/local/samsung.js";
import { createHealthApi } from "../dist/api/index.js";
const q = { fromTimeMs: wire.fromTimeMs, toTimeMs: wire.toTimeMs },
  handle = (h) =>
    createHealthApi({ phone: samsungHealthDevice(h.options) }).device("phone");
test("inert construction requires observed publishers and accepts no cloud/provider/watch configuration", () => {
  const h = samsungFixture();
  samsungHealthDevice(h.options);
  assert.equal(h.calls.length, 0);
  for (const x of [
    { originAppIds: [] },
    { provider: "healthkit" },
    { apiKey: "not-used" },
    { nodeId: "watch" },
  ])
    assert.throws(() => samsungHealthDevice({ ...h.options, ...x }));
  let count = 0;
  assert.throws(() =>
    samsungHealthDevice({
      ...h.options,
      get originAppIds() {
        count++;
        return ["guessed"];
      },
    }),
  );
  assert.equal(count, 0);
});
test("small setup selects only sleep and heart rate,with no records or prompt;profile remains static", async () => {
  const h = samsungFixture(),
    d = handle(h);
  await d.start({});
  assert.deepEqual(
    h.calls.map((c) => c[0]),
    ["availability", "access"],
  );
  assert.deepEqual(h.calls[1][1].metrics, ["sleep", "heartRate"]);
  const p = (await d.getProfile()).data.profile;
  assert.equal(p.metrics.length, 17);
  assert.equal(p.provider, "health-connect");
  assert.equal(p.deviceIdentity, "publisher-only");
  assert.equal(p.directSamsungDataSdk, false);
  assert.equal(h.calls.length, 2);
  await d.disconnect();
});
test("all17 documented mappings retain actual SDK-generated pages,kinds,units and source fields", async () => {
  const h = samsungFixture(),
    definition = samsungHealthDevice(h.options),
    metrics = definition.getProfile().data.metrics,
    e = createHealthApi({ phone: definition }).device("phone");
  await e.start({ metrics });
  for (const metric of metrics) {
    const p = await e.api.historyPage({ ...q, metric }),
      x = p.changes[0].record,
      n = wire.pages.find((p) => p.metric === metric).page.changes[0].record;
    assert.equal(x.kind, n.kind);
    assert.equal(x.metric, metric);
    assert.equal(x.nativeType, n.nativeType);
    assert.equal(x.id, n.id);
    assert.equal(x.origin.appId, "org.healthcodec.fixtures");
    assert.equal(x.source.deviceId, "phone-store");
    if (x.kind === "quantity") {
      assert.equal(x.value, n.value);
      assert.equal(x.unit, n.unit);
    }
  }
  await e.disconnect();
});
test("common getters keep canonical page identity and select exact native families", async () => {
  const h = samsungFixture(),
    d = handle(h),
    pairs = [
      ["getSleep", "sleep"],
      ["getHeartRate", "heartRate"],
      ["getSteps", "steps"],
      ["getOxygenSaturation", "bloodOxygen"],
      ["getBloodPressure", "bloodPressure"],
      ["getGlucose", "bloodGlucose"],
      ["getWeight", "bodyMass"],
      ["getNutrition", "nutrition"],
      ["getBodyComposition", "bodyFat"],
      ["getPower", "power"],
      ["getSpeed", "speed"],
    ];
  await d.start({ metrics: pairs.map((p) => p[1]) });
  for (const [method, metric] of pairs) {
    const r = await d[method](q);
    assert.equal(r.status, "ok");
    assert.equal(r.raw.metric, metric);
    assert.equal(Object.values(r.data)[0], r.raw);
  }
  await d.disconnect();
});
test("activity preserves sessions and explicitly selected exercise totals,BMR watts and VO2max units", async () => {
  const h = samsungFixture(),
    d = handle(h);
  await d.start({
    metrics: [
      "exercise",
      "totalEnergy",
      "distance",
      "basalMetabolicRate",
      "vo2Max",
    ],
  });
  assert.equal((await d.getActivity(q)).raw.changes[0].record.kind, "exercise");
  for (const [metric, unit] of [
    ["totalEnergy", "kcal"],
    ["distance", "m"],
    ["basalMetabolicRate", "W"],
    ["vo2Max", "mL/kg/min"],
  ]) {
    const r = await d.getActivity({ ...q, record: metric });
    assert.equal(r.raw.metric, metric);
    assert.equal(r.raw.changes[0].record.unit, unit);
  }
  await d.disconnect();
});
test("untyped selectors cannot retarget a getter to another selected native record", async () => {
  const h = samsungFixture(),
    d = handle(h);
  await d.start({ metrics: ["heartRate", "exercise"] });
  assert.equal(
    (await d.getHeartRate({ ...q, record: "exercise" })).status,
    "source-error",
  );
  assert.equal(
    (await d.getActivity({ ...q, record: "heartRate" })).status,
    "source-error",
  );
  assert.equal(h.calls.filter((c) => c[0] === "history").length, 0);
  await d.disconnect();
});
test("permissions are explicit and unavailable selected data guides setup before a prompt", async () => {
  const h = samsungFixture(),
    d = handle(h);
  await d.start({ requestPermissions: true });
  assert.equal(h.calls.filter((c) => c[0] === "prompt").length, 1);
  await d.disconnect();
  const h2 = samsungFixture(),
    old = h2.bridge.availability;
  h2.bridge.availability = async (x) => ({
    ...(await old(x)),
    metrics: ["sleep"],
  });
  const e = handle(h2),
    s = await e.setup({ requestPermissions: true });
  assert.equal(s.status, "action-required");
  assert.deepEqual(
    h2.calls.map((c) => c[0]),
    ["availability"],
  );
  await e.disconnect();
});
test("HRV,skin temperature,energy scores and direct-device streams are not invented by the shared-store mapping", async () => {
  const h = samsungFixture(),
    def = samsungHealthDevice(h.options);
  for (const key of [
    "getHrv",
    "getTemperature",
    "getPpg",
    "getEcg",
    "getEnergyScore",
  ])
    assert.equal(key in def, false);
  for (const metrics of [
    [],
    ["hrvRmssd"],
    ["skinTemperature"],
    ["restingHeartRate"],
  ]) {
    const h = samsungFixture(),
      d = handle(h);
    await assert.rejects(d.start({ metrics }));
    assert.equal(h.calls.length, 0);
  }
});
test("publisher scope is immutable and exact on native reads/changes/cursors", async () => {
  const h = samsungFixture(),
    d = handle(h);
  h.options.originAppIds.push("other");
  await d.start({});
  await d.getSleep(q);
  assert.deepEqual(h.calls.find((c) => c[0] === "history")[1].originAppIds, [
    "org.healthcodec.fixtures",
  ]);
  const c = await d.api.beginChanges("sleep"),
    p = await d.api.changesPage({ metric: "sleep", cursor: c });
  assert.equal(p.changes[0].type, "delete");
  assert.equal(p.nextCursor.version, 2);
  await assert.rejects(
    d.api.changesPage({
      metric: "sleep",
      cursor: { ...c, originAppIds: ["other"] },
    }),
    /scope/,
  );
  await d.disconnect();
});
test("whole-page composite budgets reject before a response or cursor is delivered", async () => {
  const h = samsungFixture(),
    d = createHealthApi({
      p: samsungHealthDevice({ ...h.options, maxPointsPerResponse: 1 }),
    }).device("p");
  await d.start({ metrics: ["nutrition"] });
  const r = await d.getNutrition(q);
  assert.equal(r.status, "source-error");
  assert.equal("raw" in r, false);
  await d.disconnect();
});
