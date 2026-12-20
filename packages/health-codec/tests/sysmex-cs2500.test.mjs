import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseSysmexCs2500Message as parse,
  sysmexCs2500Results as results,
  sysmexCs2500Calibrations as calibrations,
  sysmexCs2500ReagentLots as lots,
} from "../dist/clinical/sysmex-cs2500.js";
import { astmTextBytes, AstmError } from "../dist/clinical/astm.js";
const rec = (type, fields = {}) => {
  const a = Array(Math.max(1, ...Object.keys(fields).map(Number))).fill("");
  a[0] = type;
  for (const [i, v] of Object.entries(fields)) a[+i - 1] = v;
  return a.join("|") + "\r";
};
const header =
  "H|\\^&|||CS-2500^synthetic-1^00123^^^SYNTHETIC^BV981798||||||||E1394-97\r";
const p = rec("P", { 2: "1", 6: "^synthetic^operator" }),
  o = rec("O", {
    2: "1",
    4: "000001^01^    SYNTHETIC-1^B^E^N",
    6: "R",
    12: "N",
  });
const r = (overrides = {}) =>
  rec("R", {
    2: "1",
    3: "^^^041^TEST^100.00^9^^R^^2",
    4: "  12.3",
    5: "sec",
    7: "N",
    9: "F",
    13: "20261101013000",
    ...overrides,
  });
const wrap = (body, h = header) =>
  astmTextBytes(h + body + rec("L", { 2: "1", 3: "N" }));
const parseResult = (fields = {}) => results(parse(wrap(p + o + r(fields))))[0];
const code = (c) => (e) => e instanceof AstmError && e.code === c;

test("typed report preserves source bytes,source pointers,padding,clock and all native test components", () => {
  const b = wrap(p + o + r()),
    m = parse(b),
    v = results(m)[0];
  assert.equal(m.profile, "sysmex-cs2500-us-3.01-e1394-97");
  assert.deepEqual(m.original.raw, b);
  assert.equal(v.native, m.records[3].native);
  assert.equal(m.records[3].record, m.original.records[3]);
  assert.equal(v.native.value.raw, "  12.3");
  assert.equal(v.native.completedTime.raw, "20261101013000");
  assert.deepEqual(v.test, {
    code: "041",
    parameter: "TEST",
    dilutionRatio: "100.00",
    analysisResultType: "9",
    extendedRequest: "",
    extendedResult: "R",
    reflexRequest: "",
    replication: "2",
    extraComponents: [],
  });
  assert.equal(v.sampleKind, "sample");
  assert.equal(v.patientRecordIndex, 1);
  assert.equal(v.orderRecordIndex, 2);
  assert.equal(v.recordIndex, 3);
  assert.equal(
    m.records[2].native.instrumentSpecimenId.raw,
    "000001^01^    SYNTHETIC-1^B^E^N",
  );
  assert.equal("patientId" in v, false);
  assert.equal("receivedTimeMs" in v, false);
});
test("all ten result types plus future,blank and absent retain source spelling", () => {
  for (const t of [
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    "A",
    "future",
    "",
  ])
    assert.equal(
      parseResult({ 3: "^^^999^custom^^" + t }).test.analysisResultType,
      t,
    );
  assert.equal(
    parseResult({ 3: "^^^999^custom" }).test.analysisResultType,
    undefined,
  );
});
test("all masks,large integers,nonfinite words and blanks remain text", () => {
  for (const value of [
    "****.*",
    "////./",
    "++++.+",
    "----.-",
    "XXXX.X",
    "      ",
    "",
    "9007199254740993",
    "NaN",
    "Infinity",
    "0",
  ])
    assert.equal(parseResult({ 4: value }).native.value.raw, value);
});
test("partial group status and missing completion time do not become final reports", () => {
  const v = parseResult({ 9: "S", 13: "" });
  assert.equal(v.native.status.raw, "S");
  assert.equal(v.native.completedTime.state, "empty");
  const m = parse(
    wrap(
      p +
        o +
        r({ 9: "S", 13: "" }) +
        r({ 2: "2", 9: "F", 13: "20261101000000" }),
    ),
  );
  assert.equal(results(m).length, 2);
});
test("QC source action is distinct from caller account ownership and sample-id prefixes", () => {
  const m = parse(
    wrap(
      p +
        rec("O", { 2: "1", 4: "STAT  ^01^QC  SYNTHETIC123456^A", 12: "Q" }) +
        r(),
    ),
  );
  assert.equal(results(m)[0].sampleKind, "quality-control");
  const unknown = parse(
    wrap(
      p +
        rec("O", {
          2: "1",
          4: "000001^01^QC  SYNTHETIC123456^A",
          12: "future",
        }) +
        r(),
    ),
  );
  assert.equal(results(unknown)[0].sampleKind, "uninterpreted");
});
test("HIL flags,image references and escaped CSV paths all remain results without file access", () => {
  for (const [parameter, value] of [
    ["Hemolytic Sample", "*"],
    ["Defective Sample Volume", "0"],
    ["Normal", "PNG&R&20261101&R&synthetic.Png"],
    ["DelayedMixing", "CSV&R&20261101&R&synthetic.csv"],
    ["Delayed Mixing", "PNG&R&20261101&R&synthetic.Png"],
  ]) {
    const v = parseResult({
      3: "^^^050^" + parameter,
      4: value,
      5: "",
      7: "A",
    });
    assert.equal(v.test.parameter, parameter);
    assert.equal(v.native.value.raw, value);
  }
});
test("bracketed diagnostics,unknown error codes,commas and unused/extra native fields are retained", () => {
  const v = parseResult({
    7:
      "A^[0008.0001.0000 synthetic],[new synthetic]^[" +
      String.fromCharCode(0x81) +
      "]",
    14: "unused-native",
    15: "extension",
  });
  assert.deepEqual(v.native.abnormalFlags.repetitions[0], [
    "A",
    "[0008.0001.0000 synthetic],[new synthetic]",
    "[" + String.fromCharCode(0x81) + "]",
  ]);
  assert.equal(v.native.instrument.raw, "unused-native");
  const m = parse(wrap(p + o + r({ 15: "extension" })));
  assert.equal(m.records[3].record.fields[14], "extension");
});
test("CAL followed by LOT is valid; calibration belongs to result while lots belong to the order", () => {
  const cal = rec("C", {
      2: "1",
      3: "I",
      4: "CAL^041^^0000003^^extra\\future",
      5: "I",
    }),
    lot = rec("C", {
      2: "2",
      3: "I",
      4: "LOT^040^ FIRST ^001234\\SECOND^000002^extra\\^",
      5: "I",
    });
  const m = parse(wrap(p + o + r() + cal + lot)),
    c = calibrations(m)[0],
    l = lots(m)[0];
  assert.deepEqual(results(m)[0].calibrationCommentRecordIndices, [4]);
  assert.equal(m.records[4].kind, "calibration-comment");
  assert.equal(m.records[5].kind, "reagent-lot-comment");
  assert.equal(c.resultRecordIndex, 3);
  assert.equal(c.calibrationId, "0000003");
  assert.equal(c.analyzedDate, "");
  assert.equal(c.calibratorLot, "");
  assert.deepEqual(c.extraComponents, ["extra"]);
  assert.deepEqual(c.extraRepetitions, [["future"]]);
  assert.equal(c.native, m.records[4].native);
  assert.equal(l.orderRecordIndex, 2);
  assert.equal(l.groupCode, "040");
  assert.equal(l.native, m.records[5].native);
  assert.deepEqual(l.reagents, [
    { name: " FIRST ", lot: "001234", extraComponents: [] },
    { name: "SECOND", lot: "000002", extraComponents: ["extra"] },
    { name: "", lot: "", extraComponents: [] },
  ]);
});
test("multiple patients and orders never merge by repeating record sequence", () => {
  const m = parse(
    wrap(
      p +
        o +
        r() +
        rec("O", { 2: "1", 4: "000002^01^    SYNTHETIC-2^B", 12: "N" }) +
        r() +
        p +
        o +
        r(),
    ),
  );
  assert.deepEqual(
    results(m).map((v) => [v.patientRecordIndex, v.orderRecordIndex]),
    [
      [1, 2],
      [1, 4],
      [6, 7],
    ],
  );
});
test("query-only and re-analysis inquiries retain every configured test and native date", () => {
  const m = parse(
    wrap(
      rec("Q", {
        2: "1",
        3: "000001^01^   SYNTHETIC-1^M",
        5: "^^^040^CUSTOM\\^^^050^CUSTOM2",
        6: "0",
        7: "20261101013000",
        13: "C",
      }),
    ),
  );
  assert.equal(m.records[1].kind, "query");
  assert.equal(m.records[1].native.inquiryType.raw, "C");
  assert.equal(m.records[1].native.testId.repetitions.length, 2);
  assert.deepEqual(results(m), []);
});
test("query breaks previous order scope and cannot attach a following result", () =>
  assert.throws(
    () => parse(wrap(p + o + r() + rec("Q", { 2: "1" }) + r())),
    code("format"),
  ));
test("unrecognized native records remain raw scope barriers", () => {
  const m = parse(
    wrap(p + o + r() + rec("M", { 2: "native", 3: "opaque" }) + p + o + r()),
  );
  assert.equal(m.records[4].kind, "unknown");
  assert.deepEqual(m.records[4].native, {});
  assert.equal(m.records[4].parentRecordIndex, null);
  assert.equal(results(m)[1].patientRecordIndex, 5);
  assert.throws(
    () => parse(wrap(p + o + r() + rec("M", { 2: "future" }) + r())),
    code("format"),
  );
});
test("unknown or mismatched C-source/format comments cannot claim CAL/LOT semantics", () => {
  for (const fields of [
    { 3: "X", 4: "CAL^041^^3^", 5: "I" },
    { 3: "I", 4: "CAL^041^^3^", 5: "X" },
    { 3: "I", 4: "future^041", 5: "I" },
  ]) {
    const m = parse(wrap(p + o + r() + rec("C", { 2: "1", ...fields })));
    assert.equal(m.records[4].kind, "comment-unknown");
    assert.equal(m.records[4].parentRecordIndex, null);
    assert.deepEqual(calibrations(m), []);
    assert.deepEqual(lots(m), []);
  }
});
test("orphan orders/results and comments cannot borrow a patient from another message", () => {
  assert.throws(() => parse(wrap(o + r())), code("format"));
  assert.throws(() => parse(wrap(p + r())), code("format"));
  const m = parse(wrap(rec("C", { 2: "1", 3: "I", 4: "CAL^041^^3^", 5: "I" })));
  assert.equal(m.records[1].kind, "comment-unknown");
});
test("host-order layouts,other model and legacy95 headers are rejected", () => {
  for (const h of [
    header.replace("CS-2500", "CN-6000"),
    header.replace("E1394-97", "1"),
    header.replace("CS-2500", ""),
    header.replace("^synthetic-1", "\\other^synthetic-1"),
  ])
    assert.throws(() => parse(wrap(p + o + r(), h)), code("format"));
  for (const field of [3, 5])
    assert.throws(
      () => parse(wrap(p + rec("O", { 2: "1", [field]: "host-order" }) + r())),
      code("format"),
    );
});
test("repeated R3 identities never select one silently; native remains accessible", () => {
  const m = parse(wrap(p + o + r({ 3: "^^^041^A\\^^^042^B" })));
  assert.equal(m.records[3].native.testId.repetitions.length, 2);
  assert.throws(() => results(m), code("format"));
});
test("extra test components and empty versus absent/deletion values survive", () => {
  assert.deepEqual(
    parseResult({ 3: "^^^999^TEST^100^A^D^F^F^2^next^more" }).test
      .extraComponents,
    ["next", "more"],
  );
  assert.equal(parseResult({ 4: '""' }).native.value.state, "delete");
  assert.equal(parseResult({ 4: "" }).native.value.state, "empty");
  const v = results(
    parse(wrap(p + o + rec("R", { 2: "1", 3: "^^^041^TEST" }))),
  )[0];
  assert.equal(v.native.value.state, "absent");
});
test("exact high ISO octets stay byte-identical instead of Windows1252 substitutions", () => {
  const text = String.fromCharCode(
      ...Array.from({ length: 127 }, (_, i) => i + 128),
    ),
    v = parseResult({ 4: text });
  assert.equal(v.native.value.raw, text);
});
test("truncated,concatenated and unframed/control records fail explicitly", () => {
  for (const b of [
    new Uint8Array(),
    wrap(p + o + r()).subarray(0, -1),
    astmTextBytes(header + p + o + r()),
    astmTextBytes("\x05" + header + p + o + r() + "L|1|N\r"),
    new Uint8Array([...wrap(p + o + r()), ...wrap(p + o + r())]),
  ])
    assert.throws(
      () => parse(b),
      (e) => e instanceof AstmError,
    );
});
test("shared application budgets apply before source projection", () => {
  assert.throws(
    () =>
      parse(wrap(p + o + r()), { maxRecordBytes: 32, maxMessageBytes: 1024 }),
    code("capacity"),
  );
  assert.throws(
    () => parse(wrap(p + o + r()), { maxRecords: 4 }),
    code("capacity"),
  );
  assert.throws(
    () => parse(wrap(p + o + r({ 15: "extension" })), { maxFields: 14 }),
    code("capacity"),
  );
});
