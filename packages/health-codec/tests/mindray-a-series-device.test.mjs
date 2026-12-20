import { test } from "node:test";
import assert from "node:assert/strict";
import { createHealthApi, consumeHealthStream } from "../dist/api/index.js";
import { parseHl7V2 } from "../dist/clinical/hl7-v2.js";
import {
  mindrayAseriesDevice,
  parseMindrayAseriesObservations,
  parseMindrayAseriesAlerts,
  selectMindrayAseriesMetrics,
  mindrayAseriesParseOptions,
} from "../dist/clinical/mindray-a-series.js";
import {
  profile,
  packet,
  msh,
  pid,
  order,
  obx,
  alertFixture,
} from "./fixtures/a-series.mjs";
const options = { profile },
  body = () =>
    packet(
      msh(),
      pid,
      order(),
      obx({
        code: "151976^MDC_VENT_PRESS_AWAY_END_EXP_POS^MDC",
        path: "1.3.2.151976",
        flags: "INV~DEMO",
      }),
      obx({
        code: "188736^MDC_MASS_BODY_ACTUAL^MDC",
        path: "1.2.1.188736",
        value: "75",
        units: "263875^MDC_DIM_KILO_G^MDC",
      }),
    );
const reading = () => ({
    done: false,
    report: parseMindrayAseriesObservations(body(), options),
    native: { receipt: "synthetic" },
  }),
  end = Object.freeze({ done: true, report: null, native: null });
async function start(rows = [reading(), end], hook) {
  let pulls = 0,
    closes = 0,
    closed = false;
  const receipt = { forced: false, source: "native" };
  const c = {
    api: { nativeMethod: () => 42 },
    get closed() {
      return closed;
    },
    async read() {
      pulls++;
      return hook ? hook() : (rows.shift() ?? end);
    },
    async close() {
      closes++;
      closed = true;
      return receipt;
    },
  };
  const definition = mindrayAseriesDevice({ connect: () => c }),
    device = await createHealthApi({ feed: definition }).start("feed", {});
  return { device, c, receipt, pulls: () => pulls, closes: () => closes };
}
test("preparsed canonical HL7 retains exact message/raw identity and obeys budgets", () => {
  const m = parseHl7V2(body()),
    r = parseMindrayAseriesObservations(m, options);
  assert.equal(r.message, m);
  assert.equal(r.message.raw, m.raw);
  assert.throws(
    () =>
      parseMindrayAseriesObservations(m, { ...options, maxMessageBytes: 16 }),
    (e) => e.code === "capacity",
  );
  assert.throws(
    () => parseMindrayAseriesObservations({ ...m }, options),
    (e) => e.code === "input",
  );
});
test("parser option snapshot validates all bounds before opening any source", () => {
  assert.equal(Object.isFrozen(mindrayAseriesParseOptions(options)), true);
  for (const key of [
    "maxMessageBytes",
    "maxSegments",
    "maxFields",
    "maxFieldsPerSegment",
  ])
    assert.throws(
      () => mindrayAseriesParseOptions({ ...options, [key]: 0 }),
      (e) => e.code === "input",
    );
});
test("common native connection and full report are returned without extra pulls or copies", async () => {
  const r = reading(),
    s = await start([r, end]);
  const value = await s.device.getEvents();
  assert.equal(value.status, "ok");
  assert.equal(value.raw, r);
  assert.equal(value.data.events, r);
  assert.equal(s.device.api.connection(), s.c);
  assert.equal(s.device.api.connection().api.nativeMethod(), 42);
  assert.equal(s.pulls(), 1);
  await s.device.disconnect();
  assert.equal(s.device.api.lastCloseResult, s.receipt);
});
test("select multiple metrics once,retaining invalid/demo/native units and raw row identity", () => {
  const r = reading(),
    selected = selectMindrayAseriesMetrics(r, [
      "pressure",
      "weight",
      "respiration",
    ]);
  assert.equal(selected.pressure.observations[0], r.report.observations[0]);
  assert.equal(selected.pressure.observations[0].quality.invalid, true);
  assert.equal(
    selected.weight.observations[0].units.value.identifier.value,
    "263875",
  );
  assert.equal(selected.respiration.observations.length, 1);
});
test("selection rejects a foreign code system or wrong containment instead of guessing by label", () => {
  const r = reading();
  for (const [code, path] of [
    ["151976^same^99OTHER", "1.3.2.151976"],
    ["151976^same^MDC", "1.3.1.151976"],
  ]) {
    r.report = parseMindrayAseriesObservations(
      packet(msh(), pid, order(), obx({ code, path })),
      options,
    );
    assert.equal(
      selectMindrayAseriesMetrics(r, ["pressure"]).pressure.observations.length,
      0,
    );
  }
});
test("metric getter is flat,one report per call,and raw still contains every other metric", async () => {
  const s = await start();
  const r = await s.device.getPressure();
  assert.equal(r.status, "ok");
  assert.equal(r.data.pressure.observations.length, 1);
  assert.equal(r.raw.report.observations.length, 2);
  assert.equal(s.pulls(), 1);
  await s.device.disconnect();
});
test("alert-only report is delivered with empty metric arrays,not silently discarded", async () => {
  const r = {
    done: false,
    report: parseMindrayAseriesAlerts(alertFixture(), options),
    native: {},
  };
  const s = await start([r, end]);
  const value = await s.device.getRespiration();
  assert.equal(value.status, "ok");
  assert.equal(value.data.respiration.done, false);
  assert.equal(value.data.respiration.observations.length, 0);
  assert.equal(value.raw.report.kind, "alerts");
  assert.equal(s.pulls(), 1);
  await s.device.disconnect();
});
test("checked EOF is delivered once by a stream and does not cause an empty polling loop", async () => {
  const s = await start(),
    rows = [];
  for await (const row of s.device.stream("events")) rows.push(row);
  assert.equal(rows.length, 2);
  assert.equal(rows[1].data.events.done, true);
  assert.equal(s.pulls(), 2);
  assert.equal(s.closes(), 0);
  await s.device.disconnect();
});
test("awaited callback has no prefetch,and false releases reader without disconnecting source", async () => {
  const s = await start();
  let release, entered;
  const hold = new Promise((r) => (release = r)),
    inside = new Promise((r) => (entered = r));
  const done = consumeHealthStream(s.device.stream("events"), async () => {
    entered();
    await hold;
    return false;
  });
  await inside;
  assert.equal(s.pulls(), 1);
  const busy = await s.device.getPressure();
  assert.equal(busy.code, "busy");
  release();
  assert.equal((await done).reason, "stopped");
  assert.equal(s.closes(), 0);
  const next = await s.device.getEvents();
  assert.equal(next.data.events.done, true);
  await s.device.disconnect();
});
test("read failure closes source and preserves forced cleanup evidence", async () => {
  const s = await start([], () => {
    throw Error("synthetic");
  });
  s.receipt.forced = true;
  const r = await s.device.getEvents();
  assert.equal(r.status, "source-error");
  await s.device.disconnect();
  assert.equal(s.closes(), 1);
  assert.equal(s.device.api.lastCloseResult, s.receipt);
  assert.equal(s.device.api.lastCloseResult.forced, true);
});
