import test from "node:test";
import assert from "node:assert/strict";
import {
  parseHl7V2,
  hl7AckPolicy,
  hl7AckRequired,
  buildHl7Ack,
  readHl7Ack,
  matchHl7Ack,
  hl7Field,
  Hl7V2Error,
} from "../dist/clinical/hl7-v2.js";
const enc = (s) => new TextEncoder().encode(s);
function message(
  accept = "",
  application = "",
  { field = "|", chars = "^~\\&", charset = "ASCII", version = "2.5.1" } = {},
) {
  return parseHl7V2(
    enc(
      [
        "MSH",
        chars,
        "SENDER",
        "SF",
        "RECEIVER",
        "RF",
        "20261023120000-0700",
        "",
        `ORU${chars[0]}R01${chars[0]}ORU_R01`,
        "source-001",
        "T",
        version,
        "",
        "",
        accept,
        application,
        "",
        charset,
      ].join(field) +
        "\rOBX" +
        field +
        "1" +
        field +
        "NM" +
        field +
        "TEST" +
        field +
        field +
        "071.00\r",
    ),
    { encoding: charset === "ASCII" ? "ascii" : "utf-8" },
  );
}
const options = (code) => ({
  decision:
    code === "AA"
      ? { code, responsibility: "application-accepted" }
      : code === "CA"
        ? { code, responsibility: "durably-accepted" }
        : { code },
  controlId: "reply-001",
  timestamp: "20261023120001.1234-0700",
});

test("original policy is explicit and blank/absent/null declarations are equivalent", () => {
  for (const [a, b] of [
    ["", ""],
    ['""', '""'],
    ["", '""'],
  ]) {
    const m = message(a, b);
    assert.deepEqual(hl7AckPolicy(m), {
      mode: "original",
      accept: "NE",
      application: "AL",
    });
    for (const code of ["AA", "AE", "AR"])
      assert.equal(hl7AckRequired(m, code), true);
    assert.throws(
      () => hl7AckRequired(m, "CA"),
      (e) => e.code === "unsupported",
    );
  }
});
test("all enhanced condition pairs select only requested positive/negative stages", () => {
  for (const accept of ["AL", "NE", "ER", "SU"])
    for (const application of ["AL", "NE", "ER", "SU"]) {
      const m = message(accept, application);
      for (const code of ["AA", "AE", "AR", "CA", "CE", "CR"]) {
        const condition = code[0] === "C" ? accept : application,
          success = code.endsWith("A");
        assert.equal(
          hl7AckRequired(m, code),
          condition === "AL" ||
            (condition === "SU" && success) ||
            (condition === "ER" && !success),
        );
      }
    }
});
test("partial or unknown enhanced conditions fail without invented defaults", () => {
  for (const [a, b] of [
    ["AL", ""],
    ["", "NE"],
    ["UNKNOWN", "AL"],
    ["AL~NE", "NE"],
  ])
    assert.throws(
      () => hl7AckPolicy(message(a, b)),
      (e) => e.code === "unsupported",
    );
  assert.throws(
    () => hl7AckRequired(message(), "OK"),
    (e) => e.code === "input",
  );
});
test("ACK has new ID/time,reciprocal native routing,original processing/version/charset and MSA correlation", () => {
  const original = message(),
    ack = buildHl7Ack(original, options("AA"));
  assert.equal(ack.header.controlId, "reply-001");
  assert.equal(ack.header.timestamp, options("AA").timestamp);
  assert.equal(ack.header.sendingApplication, "RECEIVER");
  assert.equal(ack.header.receivingFacility, "SF");
  assert.equal(ack.header.processingId, "T");
  assert.equal(ack.header.messageType, "ACK^R01^ACK");
  assert.equal(ack.header.acceptAckType, "");
  assert.equal(ack.header.applicationAckType, "");
  const result = matchHl7Ack(original, ack);
  assert.equal(result.controlId, "source-001");
  assert.equal(result.successful, true);
  assert.equal(result.stage, "application");
  assert.equal(result.message, ack);
  assert.equal(hl7Field(original, { segment: "OBX", field: 5 }).raw, "071.00");
  assert.ok(Object.isFrozen(result));
});
test("positive acknowledgements require their particular host responsibility assertion", () => {
  for (const code of ["AA", "CA"])
    for (const responsibility of [
      undefined,
      "parsed",
      "durably-accepted",
      "application-accepted",
    ]) {
      const o = {
          ...options(code),
          decision: { code, ...(responsibility ? { responsibility } : {}) },
        },
        m = message("AL", "AL");
      if (
        responsibility ===
        (code === "AA" ? "application-accepted" : "durably-accepted")
      )
        assert.equal(readHl7Ack(buildHl7Ack(m, o)).code, code);
      else
        assert.throws(
          () => buildHl7Ack(m, o),
          (e) => e.code === "input",
        );
    }
});
test("NE/SU/ER suppression cannot be overridden by the builder", () => {
  for (const [a, b, code] of [
    ["NE", "NE", "AA"],
    ["NE", "AL", "CA"],
    ["SU", "AL", "CE"],
    ["ER", "AL", "CA"],
    ["AL", "SU", "AE"],
  ])
    assert.throws(
      () => buildHl7Ack(message(a, b), options(code)),
      (e) => e.code === "unsupported",
    );
});
test("negative results preserve native MSA and every supplied ERR rather than throwing away diagnostics", () => {
  const original = message("AL", "AL"),
    err = "ERR||OBX^2^5^1|102^Data type error^HL70357|E",
    ack = buildHl7Ack(original, {
      ...options("CE"),
      errorSegments: [err, "ERR||||W"],
    });
  const result = matchHl7Ack(original, ack);
  assert.equal(result.code, "CE");
  assert.equal(result.stage, "accept");
  assert.equal(result.successful, false);
  assert.deepEqual(
    result.errors.map((e) => e.raw),
    [err, "ERR||||W"],
  );
});
test("custom delimiters and explicit UTF8 remain intact in generated acknowledgements", () => {
  const original = message("AL", "AL", {
      field: "*",
      chars: "$%!?#",
      charset: "UNICODE UTF-8",
    }),
    ack = buildHl7Ack(original, options("CA"));
  assert.equal(ack.encoding, "utf-8");
  assert.equal(ack.delimiters.escape, "!");
  assert.equal(ack.header.messageType, "ACK$R01$ACK");
  assert.equal(matchHl7Ack(original, ack).code, "CA");
});
test("control-ID,routing,processing,version and event mismatches fail correlation without echoing source data", () => {
  const original = message(),
    ack = buildHl7Ack(original, options("AA"));
  for (const [from, to] of [
    ["source-001", "other"],
    ["|SENDER|SF|", "|OTHER|SF|"],
    ["|T|2.5.1", "|P|2.5.1"],
    ["2.5.1", "2.4"],
    ["ACK^R01^ACK", "ACK^R02^ACK"],
  ]) {
    const bad = parseHl7V2(enc(ack.text.replace(from, to)));
    assert.throws(
      () => matchHl7Ack(original, bad),
      (e) => e instanceof Hl7V2Error && !e.message.includes("source-001"),
    );
  }
});
test("ambiguous or non-ACK envelopes and missing/native-null correlation are rejected", () => {
  const a = buildHl7Ack(message(), options("AA"));
  for (const text of [
    a.text.replace("MSA|AA|source-001", "MSA|ZZ|source-001"),
    a.text + "MSA|AA|source-001\r",
    a.text.replace("MSA|AA|source-001", 'MSA|AA|""'),
    a.text.replace("ACK^R01^ACK", "ORU^R01^ORU_R01"),
  ])
    assert.throws(
      () => readHl7Ack(parseHl7V2(enc(text))),
      (e) => e.code === "format",
    );
});
test("unreviewed generation versions,ACK loops and unsafe IDs,times or raw ERR segment injection are rejected", () => {
  assert.throws(
    () => buildHl7Ack(message("AL", "AL", { version: "2.4" }), options("CA")),
    (e) => e.code === "unsupported",
  );
  const ack = buildHl7Ack(message(), options("AA"));
  assert.throws(
    () => buildHl7Ack(ack, options("AA")),
    (e) => e.code === "unsupported",
  );
  for (const change of [
    { controlId: "source-001" },
    { controlId: "bad|id" },
    { timestamp: "20261023" },
    { timestamp: "20261023120000+9999" },
    { errorSegments: ["ERR||||E\rPID|injection"] },
    { errorSegments: ["NTE|notERR"] },
    { errorSegments: new Array(17).fill("ERR||||E") },
  ])
    assert.throws(() =>
      buildHl7Ack(message(), { ...options("AA"), ...change }),
    );
});
