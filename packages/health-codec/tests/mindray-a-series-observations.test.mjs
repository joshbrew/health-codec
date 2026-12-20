import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseMindrayAseriesObservations as parse,
  mindrayAseriesWaveformValues as values,
  MindrayAseriesError,
  encodeMindrayAseriesSerial,
} from "../dist/clinical/mindray-a-series.js";
import { parsePcdReport } from "../dist/clinical/ihe-pcd.js";
import {
  profile,
  msh,
  pid,
  order,
  obx,
  packet,
  wave,
  rate,
  resolution,
  invalid,
  event,
  fixture,
  wavePath,
  segment,
} from "./fixtures/a-series.mjs";
const opts = { profile },
  val = (f) => (f.presence === "value" ? f.value : undefined);
const reject = (fn, code) =>
  assert.throws(fn, (e) => e instanceof MindrayAseriesError && e.code === code);
const report = (...rows) => parse(packet(msh(), pid, order(), ...rows), opts);
const waves = (...rows) =>
  parse(packet(msh(), pid, order({ wave: true }), ...rows), opts);
test("A-Series Ethernet observation and waveform blocks preserve the complete owned message", () => {
  const input = fixture(),
    copy = input.slice(),
    r = parse(input, opts);
  input.fill(0);
  assert.deepEqual(r.message.raw, copy);
  assert.equal(r.orders[0].kind, "observations");
  assert.equal(r.orders[1].kind, "waveform");
  assert.equal(r.observations.length, 7);
  assert.equal(r.waveforms.length, 1);
  assert.equal(r.patientSegmentIndex, 1);
  assert.equal(r.visitSegmentIndex, null);
  assert.equal(Object.isFrozen(r.observations[0]), true);
  assert.equal(r.waveforms[0].samples, val(r.observations[2].value).samples);
});
test("blank invalid tuple remains empty rather than a fabricated numeric zero", () => {
  const r = report(obx({ type: "", value: "", flags: "INV", status: "X" })),
    o = r.observations[0];
  assert.equal(o.value.presence, "empty");
  assert.equal(o.valueType.presence, "empty");
  assert.deepEqual(o.quality, {
    invalid: true,
    demo: false,
    standardInvalidTuple: true,
  });
});
test("inconsistent invalid tuple and demo data remain visible with native flags/status", () => {
  const o = report(obx({ value: "9", flags: "INV~DEMO", status: "R" }))
    .observations[0];
  assert.deepEqual(o.quality, {
    invalid: true,
    demo: true,
    standardInvalidTuple: false,
  });
  assert.equal(val(o.value).decimal, "9");
  assert.deepEqual(val(o.abnormalFlags), ["INV", "DEMO"]);
  assert.equal(val(o.resultStatus), "R");
});
test("CNE modes,SN ratios and ST escaped text have concrete typed values", () => {
  const r = report(
    obx({
      type: "CNE",
      code: "30001^MODE^99MNDRY",
      path: "1.1.1.30001",
      value: "50005^MNDRY_VENT_MODE_VCV^99MNDRY",
    }),
    obx({ type: "SN", path: "1.3.1.2", value: "^1^:^2" }),
    obx({ type: "ST", path: "1.3.1.3", value: "source\\F\\text" }),
  );
  assert.equal(val(r.observations[0].value).kind, "CNE");
  assert.equal(val(val(r.observations[0].value).coded.identifier), "50005");
  assert.equal(val(val(r.observations[1].value).separator), ":");
  assert.equal(val(r.observations[2].value).text, "source\\F\\text");
});
test("unknown value types,codes,segments and extra OBX fields survive", () => {
  const r = parse(
    packet(
      msh(),
      pid,
      order(),
      obx({
        type: "ZZ",
        code: "custom^Future^99OTHER",
        value: "native^parts",
        fields: { 21: "extra" },
      }),
      "ZXX|opaque|text",
    ),
    opts,
  );
  assert.deepEqual(val(r.observations[0].value), {
    kind: "opaque",
    dataType: "ZZ",
    raw: "native^parts",
  });
  assert.equal(r.message.segments[3].fields[20], "extra");
  assert.deepEqual(r.unmodeledSegmentIndices, [4]);
});
test("native time fallback retains partial precision and explicit null blocks inheritance", () => {
  const r = report(
    obx(),
    obx({ path: "1.3.1.2", time: '""' }),
    obx({ path: "1.3.1.3", time: "20261101120000.123-0500" }),
  );
  assert.deepEqual(r.observations[0].effectiveTime, {
    field: { presence: "value", raw: "2026110112", value: "2026110112" },
    source: "obr",
  });
  assert.equal(r.observations[1].effectiveTime.field.presence, "null");
  assert.equal(r.observations[1].effectiveTime.source, "obx");
  assert.equal(
    val(r.observations[2].effectiveTime.field),
    "20261101120000.123-0500",
  );
});
test("same code across channels or OBRs is separate,duplicate numeric paths are ambiguous", () => {
  const r = report(obx(), obx({ path: "1.3.2.151817" }));
  assert.equal(r.observations.length, 2);
  reject(() => report(obx(), obx({ path: "01.03.01.0151817" })), "ambiguous");
  assert.equal(
    parse(packet(msh(), pid, order(), obx(), order({ id: "2" }), obx()), opts)
      .observations.length,
    2,
  );
});
test("all20 OBX fields remain typed without assigning equipment to a different observation", () => {
  const o = report(
    obx({
      equipment: "native^^native^EUI-64",
      site: "40003^SITE^99MNDRY",
      fields: {
        7: "1-10",
        9: "0.1",
        10: "N",
        12: "native-reference",
        13: "access",
        15: "maker^Maker^99TEST",
        16: "operator^name",
        17: "M1^method^99TEST~M2^second^99TEST",
        19: "20261101",
      },
    }),
    obx({ path: "1.3.1.2" }),
  );
  assert.equal(val(o.observations[0].probability), "0.1");
  assert.equal(val(o.observations[0].methods).length, 2);
  assert.equal(
    val(o.observations[0].equipment).entityIdentifier.value,
    "native",
  );
  assert.equal(val(o.observations[0].sites)[0].codingSystem.value, "99MNDRY");
  assert.equal(o.observations[1].equipment.presence, "empty");
});
test("waveforms accept the guide's absent OBX11 and code0 sample rate without weakening generic PCD", () => {
  const native = packet(
    msh(),
    pid,
    order({ wave: true }),
    wave().split("|").slice(0, 7).join("|"),
    rate(),
    resolution(),
  );
  const r = parse(native, opts);
  assert.equal(r.waveforms[0].observation.resultStatus.presence, "absent");
  assert.equal(val(r.waveforms[0].sampleRate), "100");
  assert.throws(() => parsePcdReport(native));
});
test("events and sampling both use code0 but remain distinct;all events survive", () => {
  const w = waves(
    wave(),
    rate(),
    resolution(),
    event(),
    event({
      path: wavePath + ".5",
      value: "30904^MNDRY_EVT_SPONT_BREATH_END^99MNDRY",
    }),
  ).waveforms[0];
  assert.equal(val(w.sampleRate), "100");
  assert.equal(w.events.length, 2);
  assert.equal(val(w.events[1].value).coded.identifier.value, "30904");
  assert.equal(val(w.events[0].observationTime), "20261101120000.250+0000");
});
test("exact scaling preserves decimals,negative zero source and unsafe Float64 integers", () => {
  const w = parse(fixture(), opts).waveforms[0],
    result = values(w);
  assert.deepEqual(result, [
    { kind: "sample", count: "-0", value: { numerator: 0n, denominator: 1n } },
    {
      kind: "sample",
      count: "2.5",
      value: { numerator: 1n, denominator: 40n },
    },
    { kind: "invalid", count: "-32768" },
    {
      kind: "sample",
      count: "9007199254740993",
      value: { numerator: 9007199254740993n, denominator: 100n },
    },
  ]);
  assert.equal(val(w.units).identifier.value, "266048");
  assert.equal(val(w.observation.units).identifier.value, "262656");
});
test("missing resolution stays absent and blocks conversion;no sentinel is inferred", () => {
  const w = waves(wave(), rate()).waveforms[0];
  assert.equal(w.resolution.presence, "absent");
  reject(() => values(w), "unsupported");
  reject(() => values({ ...w, resolution: undefined }), "input");
  reject(
    () =>
      values({ ...waves(wave(), resolution()).waveforms[0], samples: [42] }),
    "input",
  );
  assert.equal(
    values(waves(wave(), resolution()).waveforms[0])[2].kind,
    "sample",
  );
});
test("facet identity includes channel and OBR,not just metric code", () => {
  const r = parse(
    packet(
      msh(),
      pid,
      order({ wave: true }),
      wave(),
      rate(),
      resolution(),
      wave({ path: "1.3.2.151784" }),
      resolution({ path: "1.3.2.151784.1", value: "2" }),
      order({ wave: true, id: "2" }),
      wave(),
      resolution({ value: "3" }),
    ),
    opts,
  );
  assert.deepEqual(
    r.waveforms.map((w) => val(w.resolution)),
    ["0.01", "2", "3"],
  );
  assert.equal(r.waveforms[1].sampleRate.presence, "absent");
});
test("duplicate semantic metadata is ambiguous,orphan facets and wrong native types fail", () => {
  reject(
    () => waves(wave(), rate(), rate({ path: wavePath + ".9" })),
    "ambiguous",
  );
  reject(() => waves(rate()), "format");
  reject(() => waves(wave(), resolution({ type: "ST" })), "format");
  reject(() => waves(wave(), event({ type: "ST" })), "format");
});
test("unknown code0 reference text stays opaque metadata rather than guessed sample rate", () => {
  const w = waves(
    wave(),
    rate({ code: "0^FUTURE_ATTRIBUTE^MDC" }),
    resolution(),
  ).waveforms[0];
  assert.equal(w.sampleRate.presence, "absent");
  assert.equal(w.facetIndices.length, 2);
  const future = waves(wave(), rate({ path: wavePath + ".9.1" }), resolution())
    .waveforms[0];
  assert.equal(future.sampleRate.presence, "absent");
  assert.equal(future.facetIndices.length, 2);
});
test("explicit profile,message,version,character set and route separation are enforced", () => {
  for (const change of [
    { type: "ORU^R40^ORU_R40" },
    { version: "2.5.1" },
    { oid: "other" },
  ])
    reject(
      () => parse(packet(msh(change), pid, order(), obx()), opts),
      "unsupported",
    );
  reject(() => parse(fixture(), { profile: "other" }), "input");
  reject(
    () => parse(encodeMindrayAseriesSerial(fixture(), opts).raw, opts),
    "format",
  );
});
test("UTF8 is explicit;ASCII and MSH18 mismatch never silently substitute", () => {
  const body = packet(
    msh({ charset: "UNICODE UTF-8" }),
    pid,
    order(),
    obx({ type: "ST", value: "sensor é" }),
  );
  reject(() => parse(body, opts), "unsupported");
  assert.equal(
    val(parse(body, { ...opts, encoding: "utf-8" }).observations[0].value).text,
    "sensor é",
  );
  reject(() => parse(fixture(), { ...opts, encoding: "iso-8859-1" }), "input");
});
test("bounded message,field,sample and total budgets reject rather than truncate", () => {
  reject(() => parse(fixture(), { ...opts, maxMessageBytes: 16 }), "capacity");
  reject(() => parse(fixture(), { ...opts, maxSegments: 2 }), "capacity");
  reject(() => parse(fixture(), { ...opts, maxFields: 12 }), "capacity");
  reject(() => parse(fixture(), { ...opts, maxSamples: 3 }), "capacity");
  reject(() => parse(fixture(), { ...opts, maxTotalSamples: 3 }), "capacity");
  for (const maxSamples of [0, NaN, 262145])
    reject(() => parse(fixture(), { ...opts, maxSamples }), "input");
});
test("aborted and shared-memory inputs fail without returned partial reports", () => {
  const controller = new AbortController();
  controller.abort();
  reject(
    () => parse(fixture(), { ...opts, signal: controller.signal }),
    "aborted",
  );
  reject(
    () => parse(new Uint8Array(new SharedArrayBuffer(100)), opts),
    "input",
  );
});
test("options are inert and patient/order structure cannot silently regroup data", () => {
  let calls = 0;
  reject(
    () =>
      parse(fixture(), {
        ...opts,
        get maxSamples() {
          calls++;
          return 3;
        },
      }),
    "input",
  );
  assert.equal(calls, 0);
  reject(() => parse(fixture(), { ...opts, unexpected: true }), "input");
  reject(() => parse(packet(msh(), order(), obx()), opts), "format");
  reject(() => parse(packet(msh(), pid, pid, order(), obx()), opts), "format");
  reject(() => parse(packet(msh(), pid, order()), opts), "format");
});
