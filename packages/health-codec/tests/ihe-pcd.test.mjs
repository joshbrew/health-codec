import test from "node:test";
import assert from "node:assert/strict";
import {
  parsePcdReport,
  pcdParseOptions,
  PcdError,
  pcdPath,
  pcdTimestamp,
  pcdWaveformClock,
  pcdWaveformSamples,
  selectPcdMetrics,
  pcdWaveformAttributes,
  pcdDevice,
} from "../dist/clinical/ihe-pcd.js";
import {
  parseHl7V2,
  buildHl7Ack,
  matchHl7Ack,
} from "../dist/clinical/hl7-v2.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  packet,
  msh,
  pid,
  obr,
  obx,
  waveform,
  segment,
} from "./fixtures/pcd.mjs";
const v = (f) => (f.presence === "value" ? f.value : undefined),
  throws = (fn, code) =>
    assert.throws(fn, (e) => e instanceof PcdError && e.code === code);
test("current DEC profile,owned exact raw/native fields,scoped patient/order hierarchy and extra logs", () => {
  const input = packet(
      msh(),
      pid(),
      obr({ wave: false }),
      obx(),
      segment("NTE", ["1", "", "synthetic note"]),
      segment("PRT", ["1", "A", "", "DOR^Reporter^99TEST"]),
      segment("ZLG", ["verbatim", "0001", "log\\F\\content"]),
    ),
    before = input.slice(),
    r = parsePcdReport(input);
  input.fill(0);
  assert.deepEqual(r.message.raw, before);
  assert.equal(r.profileStatus, "declared");
  assert.equal(r.observations[0].value.value.decimal, "72");
  assert.equal(
    r.patients[0].identifiers.value[0].assigningAuthority.value.components[1],
    "1.2.3",
  );
  assert.deepEqual(r.observations[0].noteSegmentIndices, [4]);
  assert.deepEqual(r.observations[0].participationSegmentIndices, [5]);
  assert.deepEqual(r.unmodeledSegmentIndices, [6]);
  assert.ok(Object.isFrozen(r));
});
test("preparsed transport messages are reused rather than decoded/copied again", () => {
  const message = parseHl7V2(waveform()),
    r = parsePcdReport(message);
  assert.equal(r.message, message);
  assert.equal(r.message.raw, message.raw);
  throws(() => parsePcdReport(message, { maxMessageBytes: 16 }), "capacity");
});
test("explicit absent,empty and HL7 null stay distinct", () => {
  const r = parsePcdReport(
    packet(
      msh(),
      obr({ wave: false }),
      obx({ type: "ST", value: '""', units: "", time: '""' }),
    ),
  );
  assert.equal(r.observations[0].value.presence, "null");
  assert.equal(r.observations[0].units.presence, "empty");
  assert.equal(r.observations[0].analysisTime.presence, "empty");
  assert.equal(
    r.observations[0].identifier.value.originalText.presence,
    "absent",
  );
  assert.equal(r.observations[0].effectiveTime.field.presence, "null");
  assert.equal(r.patients[0].pidSegmentIndex, null);
});
test("repeated metric codes and tuples stay separate across channels,orders and patients", () => {
  const r = parsePcdReport(
    packet(
      msh(),
      pid("a"),
      obr({ wave: false }),
      obx({ path: "1.1.1.1" }),
      obx({ id: "2", path: "1.1.2.1", value: "73" }),
      obr({ id: "2", wave: false }),
      obx(),
      pid("b"),
      obr({ id: "3", wave: false }),
      obx(),
    ),
  );
  assert.equal(r.patients.length, 2);
  assert.equal(r.orders.length, 3);
  assert.equal(r.observations.length, 4);
  const s = selectPcdMetrics(r, {
    heartRate: {
      type: "NM",
      code: { identifier: "147842", codingSystem: "MDC" },
    },
  });
  assert.equal(s.heartRate.length, 4);
  assert.deepEqual(
    s.heartRate.map((o) => o.patientResultIndex),
    [0, 0, 0, 1],
  );
});
for (const [raw, key, level] of [
  ["1.0.0.0", "1.0.0.0", "mds"],
  ["1.2.0.0", "1.2.0.0", "vmd"],
  ["1.2.3.0", "1.2.3.0", "channel"],
  ["1.0.0.9", "1.0.0.9", "metric"],
  ["01.02.003.004.5", "1.2.3.4.5", "facet"],
  ["1.2.3.4.5.6", "1.2.3.4.5.6", "subfacet"],
])
  test("numeric hierarchy " + raw, () => {
    const p = pcdPath(raw);
    assert.equal(p.key, key);
    assert.equal(p.level, level);
  });
for (const raw of ["1.2.3", "1.2.3.4.5.6.7"])
  test("unsupported hierarchy depth " + raw, () =>
    throws(() => pcdPath(raw), "unsupported"),
  );
for (const raw of ["1.-2.3.4", "1..3.4", "1.2.a.4"])
  test("malformed hierarchy " + raw, () =>
    throws(() => pcdPath(raw), "format"),
  );
test("canonical duplicate paths reject within one OBR", () =>
  throws(
    () =>
      parsePcdReport(
        packet(
          msh(),
          obr({ wave: false }),
          obx({ path: "1.0.0.1" }),
          obx({ id: "2", path: "01.00.0.01" }),
        ),
      ),
    "ambiguous",
  ));
test("time/equipment ancestry stays within OBR and retains source indices", () => {
  const rows = [
    obx({
      type: "ST",
      code: "69798^MDC_DEV_MON_PHYSIO_MULTI_PARAM_MDS^MDC",
      path: "1.0.0.0",
      value: "synthetic",
      time: "20261024115959+0000",
      equipment: "source^^abc^EUI-64",
    }),
    obx({ id: "2", path: "1.1.1.1" }),
    obx({ id: "3", path: "1.1.2.1", time: "20261024120001+0000" }),
  ];
  const r = parsePcdReport(
    packet(
      msh(),
      pid(),
      obr({ wave: false }),
      ...rows,
      obr({ id: "2", wave: false }),
      obx(),
    ),
  );
  assert.equal(r.observations[1].effectiveTime.observationIndex, 0);
  assert.equal(r.observations[1].effectiveEquipment.observationIndex, 0);
  assert.equal(r.observations[2].effectiveTime.observationIndex, 2);
  assert.equal(r.observations[3].effectiveEquipment.observationIndex, null);
});
for (const [type, value, kind] of [
  ["NM", "071.0000000000000000001", "NM"],
  ["SN", ">^300", "SN"],
  ["SN", "^1^:^2", "SN"],
  ["NR", "-1.2^+3.4", "NR"],
  ["CWE", "x^Text^99TEST^y^Other^LOINC^v1^v2^original", "CWE"],
  ["EI", "entity^ns^1.2.3^ISO", "EI"],
  ["ED", "source&uid&ISO^application^octet-stream^Base64^AAEC", "ED"],
  ["TX", "text\\F\\literal", "TX"],
  ["ZAB", "native^unknown&detail", "opaque"],
])
  test("native value type " + type + " " + kind, () => {
    const r = parsePcdReport(
      packet(msh(), obr({ wave: false }), obx({ type, value })),
    );
    assert.equal(v(r.observations[0].value).kind, kind);
    assert.equal(r.observations[0].value.raw, value);
  });
test("WCM exact integer counts and explicit conversion/masking", () => {
  const r = parsePcdReport(waveform({ samples: "-0^9007199254740993" })),
    w = r.waveforms[0];
  assert.deepEqual(w.samples, ["-0", "9007199254740993"]);
  assert.deepEqual(pcdWaveformSamples(w, { format: "bigint" }), [
    0n,
    9007199254740993n,
  ]);
  throws(() => pcdWaveformSamples(w), "precision");
  const small = parsePcdReport(waveform()).waveforms[0];
  assert.ok(Object.is(pcdWaveformSamples(small)[0], -0));
});
test("WCM timing option1 prefers OBX14+sampling and ignores incompatible OBR span", () => {
  const r = parsePcdReport(waveform({ ownTime: "20261024120010.1234+0000" })),
    w = r.waveforms[0],
    clock = pcdWaveformClock(r, w);
  assert.equal(w.timing.option, 1);
  assert.equal(clock.status, "resolved");
  assert.equal(
    clock.startUtcNanoseconds,
    pcdTimestamp("20261024120010.1234+0000").utcNanoseconds,
  );
  assert.deepEqual(clock.samplePeriodSeconds, {
    numerator: 1n,
    denominator: 500n,
  });
});
test("WCM timing option2 uses OBR7+sampling", () => {
  const r = parsePcdReport(waveform()),
    w = r.waveforms[0],
    c = pcdWaveformClock(r, w);
  assert.equal(w.timing.option, 2);
  assert.deepEqual(c.samplePeriodSeconds, { numerator: 1n, denominator: 500n });
  assert.equal(
    c.endUtcNanoseconds.numerator,
    pcdTimestamp("20261024120000.0040+0000").utcNanoseconds,
  );
  assert.equal(c.endUtcNanoseconds.denominator, 1n);
});
test("WCM timing option3 divides end-exclusive span by N,including one-sample blocks", () => {
  for (const samples of ["1^2", "3"]) {
    const r = parsePcdReport(waveform({ sampling: false, samples })),
      w = r.waveforms[0],
      c = pcdWaveformClock(r, w);
    assert.equal(w.timing.option, 3);
    assert.deepEqual(c.samplePeriodSeconds, {
      numerator: 1n,
      denominator: samples.includes("^") ? 500n : 250n,
    });
  }
});
test("local sampling alternative overrides global sampling alternative as one concept", () => {
  const extra = [
      obx({
        id: "3",
        code: "67981^MDC_ATTR_TIME_PD_SAMP^MDC",
        path: "1.1.1.1.1",
        value: "4",
        units: "ms^millisecond^UCUM",
      }),
    ],
    r = parsePcdReport(waveform({ extra })),
    w = r.waveforms[0];
  assert.equal(w.attributes.sampleRate, undefined);
  assert.ok(w.attributes.samplePeriod !== undefined);
  assert.deepEqual(pcdWaveformClock(r, w).samplePeriodSeconds, {
    numerator: 1n,
    denominator: 250n,
  });
});
test("conflicting explicit period/rate is not silently reconciled", () => {
  const r = parsePcdReport(
    waveform({
      extra: [
        obx({
          id: "3",
          code: "67981^MDC_ATTR_TIME_PD_SAMP^MDC",
          path: "1.1.1.1.1",
          value: "4",
          units: "ms^ms^UCUM",
        }),
        obx({
          id: "4",
          code: "68320^MDC_ATTR_SAMPLE_RATE^MDC",
          path: "1.1.1.1.2",
          value: "500",
          units: "/s^Hz^UCUM",
        }),
      ],
    }),
  );
  throws(() => pcdWaveformClock(r, r.waveforms[0]), "ambiguous");
});
test("unknown explicit sampling units do not fall back to an OBR span", () => {
  const r = parsePcdReport(waveform({ rateUnits: "ticks^ticks^99LOCAL" }));
  assert.deepEqual(pcdWaveformClock(r, r.waveforms[0]), {
    status: "unresolved",
    reason: "units",
    sourceOption: 2,
  });
});
test("unresolved wall clocks remain raw and are not assumed UTC", () => {
  const r = parsePcdReport(
    waveform({ start: "20261024120000", end: "20261024120000.0040" }),
  );
  assert.equal(pcdWaveformClock(r, r.waveforms[0]).status, "unresolved");
});
test("resolution facets override waveform units;legacy numeric resolution remains supported", () => {
  for (const [code, name] of [
    ["67945", "measurementResolution"],
    ["67917", "numericResolution"],
  ]) {
    const r = parsePcdReport(
        waveform({
          extra: [
            obx({
              id: "3",
              code: code + "^resolution^MDC",
              path: "1.1.1.1.1",
              value: "2.44",
              units: "266419^MDC_DIM_MICRO_VOLT^MDC",
            }),
          ],
        }),
      ),
      w = r.waveforms[0];
    assert.equal(w.resolution.source, "attribute");
    assert.equal(w.resolution.value.value, "2.44");
    assert.equal(w.resolution.units.value.identifier.value, "266419");
    assert.ok(w.attributes[name] !== undefined);
  }
});
test("sentinel mappings,source filter labels and global/local annotations are preserved without clinical reinterpretation", () => {
  const r = parsePcdReport(
      waveform({
        samples: "1^32767",
        extra: [
          obx({
            id: "3",
            type: "NR",
            code: "68323^MDC_ATTR_DATA_RANGE^MDC",
            path: "1.1.1.1.1",
            value: "-100^100",
            units: "",
          }),
          obx({
            id: "4",
            code: "262196^MDC_EVT_INOP^MDC",
            path: "1.1.1.1.1.1",
            value: "32767",
            units: "",
          }),
          obx({
            id: "5",
            type: "ST",
            code: "68162^MDC_ATTR_FILTER_LABEL_STRING^MDC",
            path: "1.1.1.1.2",
            value: "Monitoring{ecgRhy} 0.5-40 Hz",
            units: "",
          }),
          obx({
            id: "6",
            type: "ST",
            code: "196700^MDC_EVT_TEST^MDC",
            path: "1.1.1.1.3",
            value: "start-only",
            time: "20261024120000+0000",
          }),
          obx({
            id: "7",
            type: "ST",
            code: "196701^MDC_EVT_TEST2^MDC",
            path: "1.1.1.9",
            value: "tpoint",
            time: "20261024120000+0000",
          }),
        ],
      }),
    ),
    w = r.waveforms[0];
  assert.equal(w.technicalConditions[0].sampleValue, "32767");
  assert.deepEqual([...pcdWaveformSamples(w)], [1, 32767]);
  assert.ok(Number.isNaN(pcdWaveformSamples(w, { maskTechnical: true })[1]));
  assert.equal(w.annotationIndices.length, 1);
  assert.equal(r.orders[0].annotationIndices.length, 1);
  assert.equal(
    r.observations[w.attributes.filters].value.value.text,
    "Monitoring{ecgRhy} 0.5-40 Hz",
  );
});
for (const [raw, precision, kind] of [
  ["2026", "year", "absent"],
  ["202602", "month", "absent"],
  ["20260228", "day", "absent"],
  ["2026102412+0000", "hour", "known"],
  ["20261024120000-0000", "second", "unknown-local"],
  ["20261024120000.0001+0000", "fraction", "known"],
])
  test("timestamp precision/offset " + raw, () => {
    const t = pcdTimestamp(raw);
    assert.equal(t.precision, precision);
    assert.equal(t.offsetKind, kind);
    if (raw.includes(".0001"))
      assert.equal(t.utcNanoseconds % 1000000n, 100000n);
  });
for (const raw of [
  "19000229000000+0000",
  "20261301000000+0000",
  "20261024240000+0000",
  "20261024120000.00001+0000",
])
  test("invalid calendar/precision " + raw, () =>
    throws(() => pcdTimestamp(raw), raw.length > 24 ? "input" : "format"),
  );
test("leap-second conversion is explicit unsupported while native timestamps survive", () =>
  throws(() => pcdTimestamp("20161231235960+0000"), "unsupported"));
for (const [change, code] of [
  [{ allowedVersions: [] }, "input"],
  [{ maxSamples: 0 }, "input"],
  [{ signal: AbortSignal.abort() }, "aborted"],
  [{ waveforms: "other" }, "input"],
])
  test("invalid parser setting " + Object.keys(change)[0], () =>
    throws(() => parsePcdReport(waveform(), change), code),
  );
test("explicit older versions and undeclared profiles never claim conformance", () => {
  const data = packet(
    msh({ version: "2.5", profile: null }),
    obr({ wave: false }),
    obx(),
  );
  throws(() => parsePcdReport(data), "unsupported");
  throws(() => parsePcdReport(data, { allowedVersions: ["2.5"] }), "profile");
  const r = parsePcdReport(data, {
    allowedVersions: ["2.5"],
    requireProfile: false,
  });
  assert.equal(r.profileStatus, "not-declared");
});
test("unsupported waveform encoding and integer errors have an explicit native-only archival path", () => {
  const raw = waveform({
    extra: [
      obx({
        id: "3",
        code: "68322^MDC_ATTR_WAV_ENCODING^MDC",
        path: "1.1.1.1.1",
        value: "1",
      }),
    ],
  });
  throws(() => parsePcdReport(raw), "unsupported");
  assert.equal(
    parsePcdReport(raw, { waveforms: "preserve" }).waveforms.length,
    0,
  );
  throws(() => parsePcdReport(waveform({ samples: "1.5^2" })), "format");
});
test("numeric array/message/patient/order allocation budgets are enforced", () => {
  throws(() => parsePcdReport(waveform(), { maxSamples: 1 }), "capacity");
  throws(() => parsePcdReport(waveform(), { maxTotalSamples: 1 }), "capacity");
  throws(
    () =>
      parsePcdReport(
        packet(
          msh(),
          pid("a"),
          obr({ wave: false }),
          obx(),
          pid("b"),
          obr({ wave: false }),
          obx(),
        ),
        { maxPatients: 1 },
      ),
    "capacity",
  );
  throws(
    () =>
      parsePcdReport(
        packet(msh(), obr({ wave: false }), obx(), obr({ wave: false }), obx()),
        { maxOrders: 1 },
      ),
    "capacity",
  );
});
test("scalar selectors require explicit code/system/type and retain all native statuses by default", () => {
  const r = parsePcdReport(
      packet(msh(), obr({ wave: false }), obx({ status: "D" })),
    ),
    s = {
      hr: { type: "NM", code: { identifier: "147842", codingSystem: "MDC" } },
    };
  assert.equal(selectPcdMetrics(r, s).hr.length, 1);
  assert.equal(
    selectPcdMetrics(r, { hr: { ...s.hr, statuses: ["F"] } }).hr.length,
    0,
  );
  assert.equal(
    selectPcdMetrics(r, {
      hr: { ...s.hr, code: { identifier: "147842", codingSystem: "99LOCAL" } },
    }).hr.length,
    0,
  );
  throws(
    () => selectPcdMetrics(r, { hr: { type: "unknown", code: s.hr.code } }),
    "input",
  );
});
test("PCD common events handle and .api own one ordered report cursor", async () => {
  const report = parsePcdReport(waveform());
  let closed = false,
    done = false;
  const connection = {
    get closed() {
      return closed;
    },
    async read() {
      if (done) return null;
      done = true;
      return report;
    },
    async close() {
      closed = true;
    },
  };
  const api = createHealthApi({
      feed: pcdDevice({ connect: async () => connection }),
    }),
    feed = await api.start("feed");
  assert.equal(feed.api.connection(), connection);
  assert.equal("specific" in feed, false);
  const r = await feed.getEvents();
  assert.equal(r.data.events, report);
  assert.equal((await feed.getEvents()).data.events, null);
  await feed.disconnect();
  assert.equal(closed, true);
});
test("UTF-8 and custom delimiter feeds preserve native lexical content", () => {
  const normal = packet(
    msh({ encoding: "UNICODE UTF-8" }),
    obr({ wave: false }),
    obx({ type: "ST", value: "µ synthetic" }),
  );
  assert.equal(
    parsePcdReport(normal, { encoding: "utf-8" }).observations[0].value.value
      .text,
    "µ synthetic",
  );
  const plain = new TextDecoder().decode(waveform()),
    custom = plain
      .replaceAll("|", "!")
      .replaceAll("^", "@")
      .replaceAll("~", "%")
      .replaceAll("\\", "?")
      .replaceAll("&", "$");
  const r = parsePcdReport(new TextEncoder().encode(custom));
  assert.equal(r.waveforms[0].samples[1], "1");
  assert.equal(r.message.delimiters.component, "@");
});
test("global metadata resets at each OBR;an attribute never leaks into another waveform section", () => {
  const text = new TextDecoder().decode(waveform()),
    next =
      [
        obr({ id: "2" }),
        obx({
          type: "NA",
          code: "131330^ECG2^MDC",
          path: "1.1.1.1",
          value: "3^4",
        }),
      ].join("\r") + "\r",
    r = parsePcdReport(new TextEncoder().encode(text + next));
  assert.equal(r.waveforms[0].timing.option, 2);
  assert.equal(r.waveforms[1].timing.option, 3);
  assert.deepEqual(r.waveforms[1].globalAttributeIndices, []);
});
test("global attributes must precede waveform data and duplicate effective kinds reject", () => {
  const late = packet(
    msh(),
    obr(),
    obx({ type: "NA", path: "1.1.1.1", value: "1^2" }),
    obx({ code: "68320^rate^MDC", path: "1.1.1.0.1", value: "500" }),
  );
  throws(() => parsePcdReport(late), "format");
  const r = waveform({
    extra: [
      obx({ code: "68320^rate^MDC", path: "1.1.1.1.1" }),
      obx({ code: "68320^rate^MDC", path: "1.1.1.1.2" }),
    ],
  });
  throws(() => parsePcdReport(r), "ambiguous");
});
test("technical mappings are scoped MDC event data,not arbitrary local numeric facets", () => {
  const r = parsePcdReport(
    waveform({
      samples: "1^999",
      extra: [
        obx({
          type: "NR",
          code: "68323^range^MDC",
          path: "1.1.1.1.1",
          value: "-10^10",
        }),
        obx({
          code: "custom^local^99LOCAL",
          path: "1.1.1.1.1.1",
          value: "999",
        }),
      ],
    }),
  );
  assert.equal(r.waveforms[0].technicalConditions.length, 0);
  assert.deepEqual(
    [...pcdWaveformSamples(r.waveforms[0], { maskTechnical: true })],
    [1, 999],
  );
});
test("technical-map budget rejects oversized interpretation;preserve mode keeps raw records", () => {
  const extra = [
      obx({
        type: "NR",
        code: "68323^range^MDC",
        path: "1.1.1.1.1",
        value: "-100^100",
      }),
      ...Array.from({ length: 257 }, (_, i) =>
        obx({
          id: String(i + 3),
          code: "262196^MDC_EVT_INOP^MDC",
          path: "1.1.1.1.1." + (i + 1),
          value: String(1000 + i),
        }),
      ),
    ],
    bytes = waveform({ extra });
  throws(() => parsePcdReport(bytes), "capacity");
  assert.equal(
    parsePcdReport(bytes, { waveforms: "preserve" }).observations.length,
    260,
  );
});
test("negative/preliminary/correction statuses survive with no inferred latest-value cache", () => {
  const r = parsePcdReport(
    packet(
      msh(),
      obr({ wave: false }),
      obx({ status: "P" }),
      obx({ id: "2", path: "1.0.0.2", status: "C" }),
      obx({ id: "3", path: "1.0.0.3", status: "D" }),
    ),
  );
  assert.deepEqual(
    r.observations.map((o) => o.resultStatus.value),
    ["P", "C", "D"],
  );
});
test("required result status and conditional value type fail explicitly", () => {
  throws(
    () =>
      parsePcdReport(packet(msh(), obr({ wave: false }), obx({ status: "" }))),
    "format",
  );
  throws(
    () =>
      parsePcdReport(
        packet(msh(), obr({ wave: false }), obx({ type: "", status: "R" })),
      ),
    "format",
  );
});
test("fractional span calculations retain exact rational nanoseconds;unknown-local offset remains distinct", () => {
  const r = parsePcdReport(
      waveform({
        sampling: false,
        samples: "1^2^3",
        start: "20261024120000.0000-0000",
        end: "20261024120000.0001-0000",
      }),
    ),
    c = pcdWaveformClock(r, r.waveforms[0]);
  assert.equal(c.status, "resolved");
  assert.deepEqual(c.samplePeriodSeconds, {
    numerator: 1n,
    denominator: 30000n,
  });
  assert.equal(
    pcdTimestamp("20261024120000-0000").utcNanoseconds,
    pcdTimestamp("20261024120000+0000").utcNanoseconds,
  );
});

test("current2.6 PCD general ACK uses host acceptance,new clock/ID,reciprocal routing and native ERR", () => {
  const report = parsePcdReport(waveform());
  const ack = buildHl7Ack(report.message, {
    decision: { code: "AA", responsibility: "application-accepted" },
    controlId: "synthetic-ack",
    timestamp: "20261024120001+0000",
  });
  assert.equal(ack.header.version, "2.6");
  assert.equal(ack.header.messageType, "ACK^R01^ACK");
  assert.equal(matchHl7Ack(report.message, ack).successful, true);
  const error = buildHl7Ack(report.message, {
    decision: { code: "AE" },
    controlId: "synthetic-error",
    timestamp: "20261024120001+0000",
    errorSegments: ["ERR|||207^Application error^HL70357|E"],
  });
  assert.equal(matchHl7Ack(report.message, error).successful, false);
  assert.equal(matchHl7Ack(report.message, error).errors.length, 1);
});
test("NTE/PRT after an unknown extension remain unmodeled rather than attaching to an unrelated observation", () => {
  const r = parsePcdReport(
    packet(
      msh(),
      obr({ wave: false }),
      obx(),
      segment("ZLG", ["unknown"]),
      segment("NTE", ["1", "", "log note"]),
    ),
  );
  assert.deepEqual(r.observations[0].noteSegmentIndices, []);
  assert.equal(r.unmodeledSegmentIndices.length, 2);
});
