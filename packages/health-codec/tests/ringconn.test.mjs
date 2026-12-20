import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ringConnDevice } from "../dist/local/ringconn.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  createHealthConnect,
  createHealthKit,
} from "../dist/local/health/index.js";
import { ringConnFixture as fixture } from "./ringconn-fixture.mjs";
const query = { fromTimeMs: 0, toTimeMs: 3000 };
const handle = (h) =>
  createHealthApi({ ring: ringConnDevice(h.options) }).device("ring");
test("construction is inert,requires explicit publisher selection and rejects accessor/unknown configuration", () => {
  const h = fixture(),
    d = handle(h);
  assert.equal(h.calls.length, 0);
  assert.equal(typeof d.getSleep, "function");
  for (const extra of [
    { originAppIds: [] },
    { originAppIds: undefined },
    { provider: "bluetooth" },
    { cloudToken: "not-a-route" },
  ])
    assert.throws(() => ringConnDevice({ ...h.options, ...extra }));
  let calls = 0;
  assert.throws(() =>
    ringConnDevice({
      ...h.options,
      get originAppIds() {
        calls++;
        return ["guessed"];
      },
    }),
  );
  assert.equal(calls, 0);
  assert.equal("getHrv" in ringConnDevice(h.options), false);
  assert.equal("getPpg" in ringConnDevice(h.options), false);
});
test("small setup defaults only sleep/heartRate,no prompt or data read;profile is a software contract", async () => {
  const h = fixture(),
    d = handle(h);
  await d.start({});
  assert.deepEqual(
    h.calls.map((c) => c[0]),
    ["availability", "access"],
  );
  assert.deepEqual(h.calls[1][1].metrics, ["sleep", "heartRate"]);
  const p = (await d.getProfile()).data.profile;
  assert.equal(p.kind, "shared-health-store-contract");
  assert.equal(p.deviceIdentity, "publisher-only");
  assert.deepEqual(p.originAppIds, h.options.originAppIds);
  assert.equal(h.calls.length, 2);
  assert.equal(d.api.provider, "health-connect");
  await d.disconnect();
  assert.equal(d.api.closed, true);
});
test("publisher IDs are canonical,immutable and caller edits cannot broaden a device or its scoped changes", async () => {
  const h = fixture();
  h.options.originAppIds = [
    "selected.ring.publisher",
    "selected.ring.publisher",
  ];
  const d = handle(h);
  h.options.originAppIds.push("other.publisher");
  await d.start({});
  await d.getSleep(query);
  assert.deepEqual(h.calls.find((c) => c[0] === "history")[1].originAppIds, [
    "selected.ring.publisher",
  ]);
  const cursor = await d.api.beginChanges("sleep"),
    page = await d.api.changesPage({ metric: "sleep", cursor });
  assert.equal(page.changes[0].type, "delete");
  assert.deepEqual(page.nextCursor.originAppIds, ["selected.ring.publisher"]);
  await d.disconnect();
});
test("all shared getters route exact native records,retain raw/page identity,units and source provenance", async () => {
  const h = fixture(),
    d = handle(h),
    pairs = [
      ["getSleep", "sleep"],
      ["getHeartRate", "heartRate"],
      ["getSteps", "steps"],
      ["getWeight", "bodyMass"],
      ["getOxygenSaturation", "bloodOxygen"],
      ["getRespiration", "respiratoryRate"],
      ["getActivity", "activeEnergy"],
    ];
  await d.start({ metrics: pairs.map((p) => p[1]) });
  for (const [method, metric] of pairs) {
    const r = await d[method](query);
    assert.equal(r.status, "ok");
    assert.equal(r.raw.metric, metric);
    assert.equal(Object.values(r.data)[0], r.raw);
    const rec = r.raw.changes[0].record;
    assert.equal(rec.source.deviceId, "phone-store");
    assert.equal(rec.origin.appId, "selected.ring.publisher");
    assert.equal(rec.origin.model, "unverified-native-value");
    assert.equal(rec.startZoneOffsetSeconds, 10800);
  }
  await d.disconnect();
});
test("resting heart rate is explicit and never synthesized from a heart-rate series", async () => {
  const h = fixture(),
    d = handle(h);
  await d.start({ metrics: ["heartRate", "restingHeartRate"] });
  assert.equal(
    (await d.getHeartRate(query)).raw.changes[0].record.kind,
    "series",
  );
  const r = await d.getHeartRate({ ...query, record: "restingHeartRate" });
  assert.equal(r.raw.metric, "restingHeartRate");
  assert.equal(r.raw.changes[0].record.kind, "quantity");
  await d.disconnect();
});
test("untyped record arguments cannot retarget a getter to another authorized record shape", async () => {
  const h = fixture(),
    d = handle(h);
  await d.start({ metrics: ["height", "heartRate", "skinTemperature"] });
  const r = await d.getHeartRate({ ...query, record: "height" });
  assert.equal(r.status, "source-error");
  assert.equal(h.calls.filter((c) => c[0] === "history").length, 0);
  await d.disconnect();
});
test("Android skin getter retains signed deltas,duplicate times,zero optional baseline and owned arrays", async () => {
  const h = fixture(),
    native = h.record("skinTemperature");
  h.bridge.readHistory = async (q) => ({
    provider: "health-connect",
    originAppIds: q.originAppIds,
    changes: [{ type: "upsert", record: native }],
    hasMore: false,
  });
  const d = handle(h);
  await d.start({ metrics: ["skinTemperature"] });
  const r = await d.getTemperature(query),
    rec = r.raw.changes[0].record;
  assert.equal(r.status, "ok");
  assert.equal(rec.kind, "skin-temperature");
  assert.equal(rec.baselineCelsius, 0);
  assert.deepEqual([...rec.deltasCelsius], [-0.5, 0, 0.75]);
  assert.deepEqual([...rec.timestampsMs], [1100, 1100, 1900]);
  assert.equal(rec.measurementLocation, 1);
  native.deltas[0].deltaCelsius = 5;
  assert.equal(rec.deltasCelsius[0], -0.5);
  assert.equal("value" in rec, false);
  await d.disconnect();
});
test("native unavailable feature guides setup before permissions;explicit prompts stay opt-in", async () => {
  const h = fixture(),
    normal = h.bridge.availability;
  h.bridge.availability = async (q) => ({
    ...(await normal(q)),
    metrics: ["sleep", "heartRate"],
  });
  const d = handle(h),
    r = await d.setup({
      metrics: ["skinTemperature"],
      requestPermissions: true,
    });
  assert.equal(r.status, "action-required");
  assert.match(r.action.description, /unavailable/);
  assert.deepEqual(
    h.calls.map((c) => c[0]),
    ["availability"],
  );
  await d.disconnect();
  const h2 = fixture(),
    d2 = handle(h2);
  await d2.start({ requestPermissions: true });
  assert.equal(h2.calls.filter((c) => c[0] === "prompt").length, 1);
  await d2.disconnect();
});
test("invalid setup or undocumented metrics cannot open a permission or record workflow", async () => {
  for (const input of [
    { metrics: [] },
    { metrics: ["hrvRmssd"] },
    { metrics: ["bodyTemperature"] },
    { requestPermissions: "yes" },
    { metrics: ["sleep"], originAppIds: ["other"] },
  ]) {
    const h = fixture(),
      d = handle(h);
    await assert.rejects(d.start(input));
    assert.equal(h.calls.length, 0);
  }
});
test("iOS omits Android skin and HRV handles and preserves unknown read grants and native APIs", async () => {
  const h = fixture("healthkit"),
    d = handle(h),
    definition = ringConnDevice(h.options);
  assert.equal("getTemperature" in definition, false);
  assert.equal("getHrv" in definition, false);
  assert.equal("beginChanges" in d.api, false);
  const r = await d.setup({
    metrics: ["respiratoryRate"],
    requestPermissions: true,
  });
  assert.equal(r.status, "ready");
  assert.equal(r.session.permissions.readAccess.respiratoryRate, "unknown");
  assert.equal((await d.getRespiration(query)).raw.metric, "respiratoryRate");
  await d.disconnect();
});
test("skin response budgets,malformed intervals and wrong quantity shapes reject without accepting a cursor", async () => {
  for (const change of [
    (r) => ({ ...r, deltas: [...r.deltas, ...r.deltas] }),
    (r) => ({ ...r, deltas: [{ timeMs: 999, deltaCelsius: 0 }] }),
    (r) => ({ ...r, deltas: [{ timeMs: 1200, deltaCelsius: Infinity }] }),
    (r) => ({ ...r, kind: "quantity", value: 36 }),
  ]) {
    const h = fixture(),
      record = change(h.record("skinTemperature"));
    h.bridge.readHistory = async (q) => ({
      provider: "health-connect",
      originAppIds: q.originAppIds,
      changes: [{ type: "upsert", record }],
      hasMore: true,
      nextToken: "not-accepted",
    });
    const client = createHealthConnect({
      ...h.options,
      maxPointsPerResponse: 3,
    });
    await assert.rejects(
      client.historyPage({ ...query, metric: "skinTemperature" }),
    );
    client.close();
  }
  const h = fixture("healthkit"),
    c = createHealthKit(h.options);
  await assert.rejects(
    c.historyPage({ ...query, metric: "skinTemperature" }),
    /Unsupported/,
  );
  assert.equal(h.calls.length, 0);
  c.close();
});
test("actual Android SDK fixture passes canonical skin normalization without filling an absent baseline", async () => {
  const wire = JSON.parse(
      await readFile(
        new URL(
          "./fixtures/android-health-skin-temperature.json",
          import.meta.url,
        ),
        "utf8",
      ),
    ),
    h = fixture();
  h.bridge.readHistory = async () => wire.page;
  const c = createHealthConnect({
      ...h.options,
      originAppIds: ["org.healthcodec.fixtures"],
    }),
    p = await c.historyPage({
      metric: "skinTemperature",
      fromTimeMs: wire.fromTimeMs,
      toTimeMs: wire.toTimeMs,
    });
  assert.equal(p.changes.length, 2);
  const [a, b] = p.changes.map((c) => c.record);
  assert.equal(a.baselineCelsius, 0);
  assert.deepEqual([...a.deltasCelsius], [-0.5, 0, 0.75]);
  assert.equal(a.startZoneOffsetSeconds, 10800);
  assert.equal("baselineCelsius" in b, false);
  assert.equal("startZoneOffsetSeconds" in b, false);
  assert.equal(b.measurementLocation, 0);
  c.close();
});
