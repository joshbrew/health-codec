import test from "node:test";
import assert from "node:assert/strict";
import {
  parseSysmexCnMessage as parse,
  sysmexCnResults as results,
  sysmexCnComments as comments,
} from "../dist/clinical/sysmex-cn.js";
import { AstmError } from "../dist/clinical/astm.js";
import {
  cnModels,
  cnRecord,
  cnHeader,
  cnResult,
  cnApplication,
  cnComments,
} from "./fixtures/sysmex-cn.mjs";
const options = { model: "CN-6500" },
  error = (e) => e instanceof AstmError;
test("all four explicit CN model labels retain their own selected identity and checked native bytes", () => {
  for (const model of cnModels) {
    const bytes = cnApplication(model),
      m = parse(bytes, { model });
    assert.equal(m.model, model);
    assert.equal(m.profile, "sysmex-cn-9.03-e1394-97");
    assert.deepEqual(m.original.raw, bytes);
    assert.equal(results(m)[0].model, model);
    assert.equal(m.records[3].native, results(m)[0].native);
  }
});
test("model is required and cannot be inherited,accessor-driven,aliased or auto-detected", () => {
  for (const o of [
    undefined,
    null,
    {},
    [],
    { model: "auto" },
    { model: "cn-6500" },
    { model: "CS-2500" },
    { model: 6500 },
    Object.create(options),
    {
      get model() {
        throw Error("getter invoked");
      },
    },
  ])
    assert.throws(() => parse(cnApplication(), o), error);
});
test("selected model,ASTM revision and fixed delimiters guard the source boundary", () => {
  assert.throws(() => parse(cnApplication("CN-3000"), options), error);
  for (const header of [
    cnHeader("CS-2500"),
    cnHeader("CN-6500").replace("E1394-97", "1"),
    cnHeader("CN-6500").replace("\\^&", "\\:&"),
    cnHeader("CN-6500").replace("CN-6500^", "CN-6500\\CN-3500^"),
  ]) {
    const b = cnApplication(),
      old = cnHeader("CN-6500");
    const text = String.fromCharCode(...b).replace(old, header);
    assert.throws(
      () =>
        parse(
          Uint8Array.from(text, (c) => c.charCodeAt(0)),
          options,
        ),
      error,
    );
  }
});
test("header and terminator must be uppercase and report boundaries must be exact", () => {
  const b = cnApplication();
  for (const text of [
    String.fromCharCode(...b).replace(/^H/, "h"),
    String.fromCharCode(...b).replace(/L\|1\|N\r$/, "l|1|N\r"),
    "\r" + String.fromCharCode(...b),
    String.fromCharCode(...b) + "\r",
    String.fromCharCode(...b).slice(0, -1),
  ])
    assert.throws(
      () =>
        parse(
          Uint8Array.from(text, (c) => c.charCodeAt(0)),
          options,
        ),
      error,
    );
});
test("incoming host order fields cannot be reinterpreted as outgoing specimen/results", () => {
  const b = String.fromCharCode(...cnApplication());
  for (const replacement of [
    cnRecord("O", { 2: "1", 3: "000001^01^ID^B", 12: "N" }),
    cnRecord("O", { 2: "1", 5: "^^^040^100.00", 12: "N" }),
  ])
    assert.throws(
      () =>
        parse(
          Uint8Array.from(b.replace(/O\|[^\r]*\r/, replacement), (c) =>
            c.charCodeAt(0),
          ),
          options,
        ),
      error,
    );
});
test("patient ID and optional sampling-mode/sample-sequence slots remain exact", () => {
  const m = parse(cnApplication(), options);
  assert.equal(m.records[1].native.patientId.raw, "SYNTHETIC-ID");
  assert.equal(
    m.records[2].native.instrumentSpecimenId.repetitions[0][6],
    "0001",
  );
  assert.equal(m.records[1].native.patientName.repetitions[0][0], "");
});
test("ordinary,large immuno,count,masked and unknown outputs retain values and actual units without six-digit truncation", () => {
  const values = [
      "  10.2",
      "99999999.9",
      "12345678901234567890",
      "++++",
      "****.*",
      "////./",
      "----.-",
      "XXXXX",
      "NaN",
      "",
    ],
    rs = values.map((v, i) =>
      cnResult({
        2: String(i + 1),
        3: "^^^991^Unknown native^0.01^A^D^F^F^6^EXTRA",
        4: v,
        5: i % 2 ? "" : "native/unit",
        7: "A^[unknown eval]^",
        9: "S",
        13: "",
      }),
    );
  const out = results(parse(cnApplication("CN-6500", rs), options));
  assert.deepEqual(
    out.map((r) => r.native.value.raw),
    values,
  );
  assert.equal(out[0].test.replication, "6");
  assert.equal(out[0].test.extraComponents[0], "EXTRA");
  assert.equal(out[0].native.completedTime.raw, "");
  assert.equal(out[1].native.units.raw, "");
});
test("native source clocks are not UTC-normalized or replaced and duplicate IDs are not merged", () => {
  const rs = ["20261101015959", "20261101010000", "not-a-date"].map((t) =>
      cnResult({ 13: t }),
    ),
    out = results(parse(cnApplication("CN-6500", rs), options));
  assert.equal(out.length, 3);
  assert.deepEqual(
    out.map((r) => r.recordIndex),
    [3, 4, 5],
  );
  assert.deepEqual(
    out.map((r) => r.native.completedTime.raw),
    ["20261101015959", "20261101010000", "not-a-date"],
  );
});
test("CAL->LOT->QC retains correct structural scopes and repeated controls", () => {
  const m = parse(
      cnApplication("CN-6500", [
        cnResult(),
        ...cnComments,
        cnResult({ 2: "2" }),
      ]),
      options,
    ),
    out = comments(m);
  assert.deepEqual(
    out.map((c) => c.kind),
    ["calibration", "reagent-lots", "quality-control", "quality-control"],
  );
  assert.equal(out[0].parentRecordIndex, 3);
  assert.equal(out[1].parentRecordIndex, 2);
  assert.equal(out[2].parentRecordIndex, 2);
  assert.equal(out[0].analyzedDate, "20260101");
  assert.equal(out[0].calibrationId, "0000123");
  assert.equal(out[0].calibratorLot, "CALLOT");
  assert.deepEqual(out[1].lots, ["L1", "", "L3", "L4", "L5"]);
  assert.equal(out[2].controlName, "");
  assert.equal(out[2].controlLot, "QCLOT1");
  assert.equal(out[3].controlLot, "QCLOT2");
  assert.equal(out[3].repetitionIndex, 1);
  assert.equal(out[0].native, m.records[4].native);
  assert.equal(results(m).length, 2);
});
test("extra comment components and unexpected unused native contents are retained", () => {
  const rs = [
      cnResult(),
      ...cnComments.map((s) => s.replace("|I\r", "^EXTRA|I\r")),
    ],
    out = comments(parse(cnApplication("CN-6500", rs), options));
  assert.deepEqual(out[0].extraComponents, ["EXTRA"]);
  assert.deepEqual(out[1].extraComponents, ["EXTRA"]);
  assert.equal(out[3].extraComponents[0], "EXTRA");
});
test("unknown,mixed and invalid-format comments remain native without guessed metadata", () => {
  for (const text of ["NEXT^040^DATA", "CAL^041^D\\QC^040^TIME^^LOT"]) {
    const m = parse(
      cnApplication("CN-6500", [
        cnResult(),
        cnRecord("C", { 2: "1", 3: "I", 4: text, 5: "I" }),
      ]),
      options,
    );
    assert.equal(m.records[4].kind, "comment-unknown");
    assert.equal(m.records[4].native.text.raw, text);
    assert.deepEqual(comments(m), []);
  }
  const m = parse(
    cnApplication("CN-6500", [
      cnResult(),
      cnComments[0].replace("|I\r", "|X\r"),
    ]),
    options,
  );
  assert.equal(m.records[4].kind, "comment-unknown");
});
test("unknown records retain bytes and form a hierarchy barrier rather than mis-associating following results", () => {
  const s = cnRecord("Z", { 2: "unrecognized", 3: "payload" }),
    m = parse(cnApplication("CN-6500", [cnResult(), s]), options);
  assert.equal(m.records[4].kind, "unknown");
  assert.equal(m.records[4].record.fields[2], "payload");
  assert.throws(
    () => parse(cnApplication("CN-6500", [cnResult(), s, cnResult()]), options),
    error,
  );
});
test("query repetitions and inquiry-specific P/C/N fields stay visible without sending orders", () => {
  const text =
      cnHeader("CN-6500") +
      cnRecord("Q", {
        2: "1",
        3: "000001^01^       ID^B",
        5: "^^^040^PT\\^^^222^XII",
        6: "0",
        7: "20261101010000",
        11: "C",
        13: "N",
      }) +
      cnRecord("L", { 2: "1", 3: "N" }),
    m = parse(
      Uint8Array.from(text, (c) => c.charCodeAt(0)),
      options,
    );
  assert.equal(m.records[1].native.testId.repetitions.length, 2);
  assert.equal(m.records[1].native.user1.raw, "C");
  assert.equal(m.records[1].native.inquiryType.raw, "N");
  assert.deepEqual(results(m), []);
});
test("QC classification uses O12 only and never a source identifier prefix", () => {
  assert.equal(
    results(parse(cnApplication("CN-6500", [cnResult()], "Q"), options))[0]
      .sampleKind,
    "quality-control",
  );
  assert.equal(
    results(parse(cnApplication(), options))[0].sampleKind,
    "sample",
  );
  assert.equal(
    results(parse(cnApplication("CN-6500", [cnResult()], "Z"), options))[0]
      .sampleKind,
    "uninterpreted",
  );
});
test("repeated R3 remains available natively but flat selector rejects ambiguous identification", () => {
  const m = parse(
    cnApplication("CN-6500", [cnResult({ 3: "^^^041^PT\\^^^042^PT%" })]),
    options,
  );
  assert.equal(m.records[3].native.testId.repetitions.length, 2);
  assert.throws(() => results(m), error);
});
test("byte text,snapshot ownership and configured resource limits remain canonical ASTM behavior", () => {
  const text = Array.from({ length: 128 }, (_, i) =>
      String.fromCharCode(128 + i),
    ).join(""),
    b = cnApplication("CN-6500", [cnResult({ 4: text })]),
    m = parse(b, options);
  assert.equal(results(m)[0].native.value.raw, text);
  b.fill(0);
  assert.notEqual(m.original.raw[0], 0);
  assert.equal(results(m)[0].native.value.raw, text);
  assert.throws(
    () => parse(cnApplication(), { ...options, maxMessageBytes: 32 }),
    error,
  );
  assert.throws(
    () => parse(cnApplication(), { ...options, maxRecords: 3 }),
    error,
  );
  assert.throws(
    () => parse(cnApplication(), { ...options, maxRecordBytes: 32 }),
    error,
  );
});
