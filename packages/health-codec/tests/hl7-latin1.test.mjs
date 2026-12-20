import test from "node:test";
import assert from "node:assert/strict";
import {
  parseHl7V2,
  hl7Field,
  buildHl7Ack,
  matchHl7Ack,
  createMllpDecoder,
  encodeMllp,
} from "../dist/clinical/hl7-v2.js";
import { parsePcdReport, pcdParseOptions } from "../dist/clinical/ihe-pcd.js";
import { msh, pid, obr, obx, segment } from "./fixtures/pcd.mjs";
import { latin, text, ackOptions } from "./fixtures/hl7-latin1.mjs";
const options = { encoding: "iso-8859-1" };
test("all128 high octets map exactly to their Unicode scalar values,including C1 instead of Windows1252", () => {
  const value = String.fromCharCode(
      ...Array.from({ length: 128 }, (_, i) => 128 + i),
    ),
    r = parseHl7V2(latin(text({ value })), options);
  assert.equal(hl7Field(r, { segment: "OBX", field: 5 }).raw, value);
  for (let i = 0; i < 128; i++)
    assert.equal(
      hl7Field(r, { segment: "OBX", field: 5 }).raw.charCodeAt(i),
      128 + i,
    );
  assert.equal(r.encoding, "iso-8859-1");
});
test("recognized source charset declarations are retained without changing the canonical option", () => {
  for (const charset of ["", "8859/1", "ISO8859_1"]) {
    const r = parseHl7V2(latin(text({ charset })), options);
    assert.equal(r.header.characterSet, charset);
    assert.equal(r.encoding, "iso-8859-1");
  }
});
test("default ASCII and explicit UTF8 never silently fall back to single-byte decoding", () => {
  const b = latin(text());
  assert.throws(() => parseHl7V2(b), { code: "unsupported" });
  assert.throws(() => parseHl7V2(b, { encoding: "utf-8" }), { code: "format" });
});
test("conflicting or unsupported charset declarations fail even for an ASCII-only payload", () => {
  for (const charset of [
    "ASCII",
    "UNICODE UTF-8",
    "8859/2",
    "GB2312",
    "windows-1252",
    "8859/1~8859/2",
  ])
    assert.throws(
      () =>
        parseHl7V2(
          latin(text({ charset, value: "text", sender: "sender" })),
          options,
        ),
      { code: "unsupported" },
    );
});
test("owned raw bytes,empty/null fields and exact values survive sliced Buffer input and later mutation", () => {
  const b = latin(text()),
    slab = Buffer.concat([Buffer.of(255), b, Buffer.of(255)]),
    r = parseHl7V2(slab.subarray(1, -1), options);
  slab.fill(0);
  assert.deepEqual(r.raw, b);
  assert.equal(
    hl7Field(r, { segment: "OBX", field: 5 }).raw,
    "René\u0080\u0091\u00ff",
  );
});
test("bounded string chunks do not change long payloads or bypass the message capacity check", () => {
  const value = "é".repeat(20000),
    b = latin(text({ value })),
    r = parseHl7V2(b, options);
  assert.equal(hl7Field(r, { segment: "OBX", field: 5 }).raw, value);
  assert.throws(() => parseHl7V2(b, { ...options, maxMessageBytes: 1024 }), {
    code: "capacity",
  });
});
test("same-encoding ACK uses exact single-byte routing,control ID and native ERR text", () => {
  const original = parseHl7V2(latin(text()), options),
    ack = buildHl7Ack(original, {
      ...ackOptions,
      errorSegments: ["ERR|||synthetic-é\u0080"],
    }),
    checked = matchHl7Ack(original, ack);
  assert.equal(checked.successful, true);
  assert.equal(ack.header.receivingApplication, "Séndér");
  assert.equal(checked.controlId, "source-é");
  assert.equal(checked.errors[0].fields[2], "synthetic-é\u0080");
  assert.deepEqual(ack.raw, latin(ack.text));
  assert.equal(ack.header.characterSet, "8859/1");
});
test("ACK rejects unrepresentable characters instead of replacement,truncation or UTF8 re-encoding", () => {
  const original = parseHl7V2(latin(text()), options);
  for (const value of ["€", "漢", "\ud800"])
    assert.throws(
      () =>
        buildHl7Ack(original, {
          ...ackOptions,
          errorSegments: ["ERR|||" + value],
        }),
      { code: "unsupported" },
    );
});
test("single-byte support does not broaden the supported general-ACK version contract", () => {
  const original = parseHl7V2(latin(text({ version: "2.3.1" })), options);
  assert.throws(() => buildHl7Ack(original, ackOptions), {
    code: "unsupported",
  });
});
test("MLLP splits at every boundary preserve original payload and decode once complete", () => {
  const b = latin(text()),
    wire = encodeMllp(b);
  for (let i = 0; i < wire.length; i++) {
    const d = createMllpDecoder(),
      a = d.push(wire.subarray(0, i)),
      z = d.push(wire.subarray(i)),
      frames = [...a.frames, ...z.frames];
    assert.equal(frames.length, 1);
    assert.deepEqual(parseHl7V2(frames[0].payload, options).raw, b);
    assert.equal(d.finish().status, "ok");
  }
});
test("custom delimiters retain Latin1 values and reciprocal ACK addressing", () => {
  const original = parseHl7V2(
      latin(text({ field: "!", chars: "$%?@" })),
      options,
    ),
    ack = buildHl7Ack(original, ackOptions);
  assert.equal(ack.delimiters.field, "!");
  assert.equal(matchHl7Ack(original, ack).controlId, "source-é");
});
test("IHE PCD shares the explicit encoding and preserves native note text without vendor assumptions", () => {
  const b = latin(
      [
        msh({ encoding: "8859/1" }),
        pid(),
        obr({ wave: false }),
        obx(),
        segment("NTE", ["1", "", "synthétique-é"]),
      ].join("\r") + "\r",
    ),
    r = parsePcdReport(b, options);
  assert.equal(pcdParseOptions(options).encoding, "iso-8859-1");
  assert.equal(r.message.encoding, "iso-8859-1");
  assert.ok(r.message.text.includes("synthétique-é"));
  assert.equal(r.observations[0].value.value.decimal, "72");
});
