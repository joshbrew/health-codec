import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseMindrayAseriesAlerts as parse,
  parseMindrayAseriesObservations,
  MindrayAseriesError,
  findMindrayAseriesTerms as find,
  mindrayAseriesCatalog as catalog,
  mindrayAseriesAlertVocabulary as vocabulary,
} from "../dist/clinical/mindray-a-series.js";
import {
  profile,
  alertFixture,
  alertMsh,
  alertOrder,
  alertFacet,
  alertPath,
  packet,
  pid,
  obx,
  fixture,
} from "./fixtures/a-series.mjs";
const options = { profile },
  v = (f) => (f.presence === "value" ? f.value : undefined),
  reject = (fn, code) =>
    assert.throws(
      fn,
      (e) => e instanceof MindrayAseriesError && e.code === code,
    );
const report = (...facets) =>
  parse(packet(alertMsh(), alertOrder(), ...facets), options);
test("R40 native report owns bytes and has optional patient metadata without invented association", () => {
  const bytes = alertFixture(),
    copy = bytes.slice(),
    r = parse(bytes, options);
  bytes.fill(0);
  assert.deepEqual(r.message.raw, copy);
  assert.equal(r.kind, "alerts");
  assert.equal(r.patientSegmentIndex, null);
  assert.equal(r.visitSegmentIndex, null);
  assert.equal(r.alerts.length, 1);
  assert.equal(r.observations.length, 7);
  assert.equal(Object.isFrozen(r.alerts[0]), true);
});
test("all seven alert facets retain native event,source,phase,state,inactivation,priority and type", () => {
  const r = parse(alertFixture(), options),
    a = r.alerts[0];
  assert.equal(v(a.event).identifier.value, "196652");
  assert.equal(a.threshold, "high");
  assert.deepEqual(v(a.phase), { kind: "known", value: "start" });
  assert.deepEqual(v(a.state), { kind: "known", value: "active" });
  assert.equal(v(a.priority).value, "PH");
  assert.equal(v(a.type).value, "SP");
  assert.equal(v(a.source.value)[0].value.decimal, "12.5");
  assert.equal(v(a.source.units).identifier.value, "265216");
  assert.deepEqual(v(a.limits), { kind: "range", low: "5", high: "10" });
  assert.equal(a.facetIndices.length, 7);
});
test("three repeated inactivation values stay separate and source acknowledgement does not emit an ACK", () => {
  const r = parse(alertFixture(), options),
    a = r.alerts[0];
  assert.deepEqual(
    v(a.inactivation).map((f) => v(f).value),
    ["audio-paused", "alarm-off", "alert-acknowledged"],
  );
  assert.equal(a.source.value.raw, "12.5");
  assert.equal(
    r.observations[4].value.raw,
    "audio-paused~alarm-off~alert-acknowledged",
  );
  assert.equal(r.send, undefined);
});
test("missing,empty,null and blank repeated states remain distinct with no enabled/acknowledged defaults", () => {
  const absent = report(alertFacet(1)).alerts[0];
  assert.equal(absent.inactivation.presence, "absent");
  assert.equal(absent.phase.presence, "absent");
  assert.equal(absent.source, null);
  assert.equal(
    report(alertFacet(5, { value: "" })).alerts[0].inactivation.presence,
    "empty",
  );
  assert.equal(
    report(alertFacet(5, { value: '""' })).alerts[0].inactivation.presence,
    "null",
  );
  const reps = v(
    report(alertFacet(5, { value: '~audio-paused~""' })).alerts[0].inactivation,
  );
  assert.deepEqual(
    reps.map((r) => r.presence),
    ["empty", "value", "null"],
  );
});
test("unknown phase,state,priority,type and inactivation are visible without known interpretation", () => {
  for (const [facet, key] of [
    [3, "phase"],
    [4, "state"],
    [6, "priority"],
    [7, "type"],
  ])
    assert.deepEqual(
      v(report(alertFacet(facet, { value: "future-native" })).alerts[0][key]),
      { kind: "unknown", value: "future-native" },
    );
  assert.equal(
    v(
      v(
        report(alertFacet(5, { value: "future-state" })).alerts[0].inactivation,
      )[0],
    ).kind,
    "unknown",
  );
});
test("initial empty parent and later PRL subcomponent EI remain native,not synthesized from MSH control id", () => {
  const r = parse(alertFixture(), options),
    p = v(r.orders[0].parentAlert);
  assert.equal(v(p.entityIdentifier), "77");
  assert.equal(v(p.namespaceId), "A5");
  assert.equal(v(p.universalId), "SYNTHETIC");
  assert.equal(v(p.universalIdType), "EUI-64");
  assert.equal(r.message.header.controlId, "123");
  const start = parse(
    packet(alertMsh(), alertOrder({ parent: "" }), alertFacet(3)),
    options,
  );
  assert.equal(start.orders[0].parent.presence, "empty");
  assert.equal(start.orders[0].parentAlert.presence, "absent");
});
test("patient/location groups are retained if present and cannot silently change after an alert order", () => {
  const r = parse(
    packet(alertMsh(), pid, "PV1|1|I|SYNTHETIC", alertOrder(), alertFacet(1)),
    options,
  );
  assert.equal(r.patientSegmentIndex, 1);
  assert.equal(r.visitSegmentIndex, 2);
  reject(
    () =>
      parse(
        packet(alertMsh(), "PV1|1|I", alertOrder(), alertFacet(1)),
        options,
      ),
    "format",
  );
  reject(
    () => parse(packet(alertMsh(), alertOrder(), pid, alertFacet(1)), options),
    "format",
  );
});
test("source invalid/demo/status/equipment/time survive without repairing an invalid observation to zero", () => {
  const a = report(
    alertFacet(1),
    alertFacet(2, {
      type: "",
      value: "",
      flags: "INV~DEMO",
      status: "X",
      equipment: "test^^test^EUI-64",
      time: "20261101",
    }),
  ).alerts[0];
  assert.equal(a.source.value.presence, "empty");
  assert.equal(a.source.quality.standardInvalidTuple, true);
  assert.equal(a.source.quality.demo, true);
  assert.equal(v(a.source.equipment).entityIdentifier.value, "test");
  assert.equal(v(a.source.effectiveTime.field), "20261101");
});
test("high/low classification uses only exact native event id and coding system", () => {
  assert.equal(
    report(alertFacet(1, { value: "196674^MDC_EVT_LO_VAL_LT_LIM^MDC" }))
      .alerts[0].threshold,
    "low",
  );
  assert.equal(
    report(alertFacet(1, { value: "196674^Other^99TEST" })).alerts[0].threshold,
    null,
  );
  const a = report(
    alertFacet(1, { value: "199680^MDC_EVT_APNEA^MDC" }),
    alertFacet(2, {
      type: "CWE",
      code: "68480^MDC_ATTR_ALERT_SOURCE^MDC",
      value: "70041^MDC_DEV_SYS_ANESTH_MDS^MDC",
    }),
  ).alerts[0];
  assert.equal(a.threshold, null);
  assert.equal(v(a.source.value)[0].value.coded.identifier.value, "70041");
});
test("native threshold text retains negative ranges,upper/lower limits and opaque syntax", () => {
  const cases = [
    ["-10--2", { kind: "range", low: "-10", high: "-2" }],
    ["<120", { kind: "upper", high: "120" }],
    [">-1.5", { kind: "lower", low: "-1.5" }],
    ["future range", { kind: "opaque", text: "future range" }],
  ];
  for (const [raw, expected] of cases) {
    const a = report(alertFacet(2, { fields: { 7: raw } })).alerts[0];
    assert.equal(a.limits.raw, raw);
    assert.deepEqual(v(a.limits), expected);
  }
});
test("unknown facet fields,segments and escaped literal repetition characters survive", () => {
  const r = parse(
    packet(
      alertMsh(),
      alertOrder(),
      alertFacet(5, { value: "future\\R\\text~audio-off" }),
      obx({
        type: "ZZ",
        code: "99^future^99TEST",
        path: alertPath + ".8",
        value: "native^parts",
        status: "F",
        fields: { 21: "extra" },
      }),
      "ZXX|native",
    ),
    options,
  );
  assert.equal(v(v(r.alerts[0].inactivation)[0]).value, "future\\R\\text");
  assert.equal(r.alerts[0].facetIndices.length, 2);
  assert.equal(r.observations[1].value.value[0].value.kind, "opaque");
  assert.equal(r.message.segments[3].fields[20], "extra");
  assert.equal(r.unmodeledSegmentIndices.length, 1);
});
test("same code across containments and OBRs does not merge alert identity", () => {
  const r = parse(
    packet(
      alertMsh(),
      alertOrder(),
      alertFacet(3),
      alertFacet(3, { path: "1.14.0.199680.3" }),
      alertOrder({ id: "2" }),
      alertFacet(3),
    ),
    options,
  );
  assert.deepEqual(
    r.alerts.map((a) => [a.orderIndex, a.path]),
    [
      [0, alertPath],
      [0, "1.14.0.199680"],
      [1, alertPath],
    ],
  );
});
test("duplicate paths and mispositioned facet identifiers fail explicitly", () => {
  reject(
    () => report(alertFacet(3), alertFacet(3, { path: "01.03.02.0151880.03" })),
    "ambiguous",
  );
  reject(
    () => report(alertFacet(3, { code: "68482^MDC_ATTR_ALARM_STATE^MDC" })),
    "format",
  );
});
test("wrong known facet types or excessive repetition cannot masquerade as a valid state", () => {
  reject(() => report(alertFacet(3, { type: "NM", value: "1" })), "format");
  reject(() => report(alertFacet(3, { value: "start~end" })), "format");
  reject(() => report(alertFacet(5, { value: "a~b~c~d" })), "format");
  reject(() => report(alertFacet(1, { type: "ST" })), "format");
});
test("missing/null/empty scalar states remain lexical states rather than known enum values", () => {
  assert.equal(
    report(alertFacet(3, { value: "" })).alerts[0].phase.presence,
    "empty",
  );
  assert.equal(
    report(alertFacet(3, { value: '""' })).alerts[0].phase.presence,
    "null",
  );
  assert.equal(
    report(alertFacet(1, { value: "" })).alerts[0].event.presence,
    "empty",
  );
});
test("R01/R40 parsers enforce distinct message type and profile,without header rewriting", () => {
  reject(() => parse(fixture(), options), "unsupported");
  reject(
    () => parseMindrayAseriesObservations(alertFixture(), options),
    "unsupported",
  );
  reject(
    () =>
      parse(
        packet(alertMsh({ oid: "other" }), alertOrder(), alertFacet(1)),
        options,
      ),
    "unsupported",
  );
  reject(
    () =>
      parse(
        packet(alertMsh({ version: "2.5.1" }), alertOrder(), alertFacet(1)),
        options,
      ),
    "unsupported",
  );
});
test("message/sample budgets and aborted/shared input reject with typed public errors", () => {
  reject(
    () => parse(alertFixture(), { ...options, maxMessageBytes: 16 }),
    "capacity",
  );
  reject(
    () => parse(alertFixture(), { ...options, maxSegments: 1 }),
    "capacity",
  );
  reject(
    () =>
      parse(
        packet(
          alertMsh(),
          alertOrder(),
          obx({
            type: "NA",
            value: "1^2~3^4",
            path: alertPath + ".8",
            status: "F",
          }),
        ),
        { ...options, maxTotalSamples: 3 },
      ),
    "capacity",
  );
  reject(() => report(alertFacet(3, { status: "" })), "format");
  const c = new AbortController();
  c.abort();
  reject(
    () => parse(alertFixture(), { ...options, signal: c.signal }),
    "aborted",
  );
  reject(
    () => parse(new Uint8Array(new SharedArrayBuffer(64)), options),
    "input",
  );
});
test("UTF8 alert metadata requires explicit matching encoding", () => {
  const bytes = packet(
    alertMsh({ charset: "UNICODE UTF-8" }),
    alertOrder(),
    alertFacet(3, { value: "état" }),
  );
  reject(() => parse(bytes, options), "unsupported");
  assert.equal(
    v(parse(bytes, { ...options, encoding: "utf-8" }).alerts[0].phase).value,
    "état",
  );
});
test("catalog exposes the audited full functional categories as immutable facts", () => {
  const counts = {};
  for (const t of catalog) counts[t.kind] = (counts[t.kind] ?? 0) + 1;
  assert.equal(catalog.length, 286);
  assert.equal(counts.measurement, 47);
  assert.equal(counts.setting, 28);
  assert.equal(counts.waveform, 12);
  assert.equal(counts["ventilation-mode-value"], 17);
  assert.equal(counts["threshold-source"], 40);
  assert.equal(counts["alert-event"], 108);
  assert.equal(counts.unit, 18);
  assert.equal(Object.isFrozen(catalog[0].sourcePages), true);
  assert.equal(Object.isFrozen(vocabulary.phase), true);
});
test("catalog preserves the source pressure-id distinction rather than silently correcting it", () => {
  assert.equal(
    find({ kind: "measurement", identifier: "151784" })[0].referenceId,
    "MDC_PRESS_RESP_PLAT",
  );
  assert.equal(
    find({ kind: "waveform", identifier: "151792" })[0].path,
    "1.11.1.151792",
  );
  assert.equal(
    find({
      kind: "threshold-source",
      identifier: "151972",
      threshold: "high",
    })[0].path,
    "1.3.2.151972",
  );
  assert.equal(find({ kind: "waveform", identifier: "151784" }).length, 0);
});
test("ambiguous source alert code/path returns every reference candidate,never one preferred meaning", () => {
  const result = find({
    kind: "alert-event",
    identifier: "30714",
    codingSystem: "99MNDRY",
    path: "1.14.0.30714",
  });
  assert.equal(result.length, 2);
  assert.deepEqual(
    result.map((t) => t.referenceId),
    [
      "MNDRY_EVT_ANES_HEATING_MODULE_FAILURE",
      "MNDRY_EVT_ANES_POWER_CIRCUIT_NO_MOUNT",
    ],
  );
  assert.equal(find({ kind: "alert-event", identifier: "30720" }).length, 2);
});
test("catalog filters preserve channel scope,code system,unknown ids and functional enum ids", () => {
  assert.equal(
    find({ kind: "setting", path: "01.03.02.016929192" })[0].identifier,
    "16929192",
  );
  assert.equal(
    find({ kind: "measurement", identifier: "151708", codingSystem: "99MNDRY" })
      .length,
    0,
  );
  assert.equal(find({ kind: "measurement", identifier: "unknown" }).length, 0);
  assert.equal(
    find({ kind: "ventilation-mode-value", identifier: "50005" })[0]
      .referenceId,
    "MNDRY_VENT_MODE_VCV",
  );
  assert.equal(
    find({ kind: "patient-type-value", identifier: "202888" })[0].codingSystem,
    "MDC",
  );
  assert.deepEqual(
    find({ kind: "measurement", identifier: "152100" })[0].sourcePages,
    [59, 60],
  );
});
test("catalog validation is inert,bounded and rejects malformed scope/options", () => {
  let called = 0;
  reject(
    () =>
      find({
        kind: "measurement",
        get identifier() {
          called++;
          return "1";
        },
      }),
    "input",
  );
  assert.equal(called, 0);
  reject(() => find({ kind: "unknown" }), "input");
  reject(() => find({ kind: "measurement", path: "1.3.2.1.1" }), "input");
  reject(
    () => find({ kind: "measurement", identifier: "x".repeat(257) }),
    "input",
  );
  reject(() => find({ kind: "measurement", extra: true }), "input");
});
