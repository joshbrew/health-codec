import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import {
  parseCobasC311Message,
  cobasC311Results,
  connectCobasC311,
  cobasC311Device,
} from "../dist/clinical/cobas-c311.js";
import {
  AstmError,
  astmTextBytes,
  decodeAstmFrame,
  connectAstmMessages,
} from "../dist/clinical/astm.js";
import { createHealthApi } from "../dist/api/index.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
import {
  AstmTestPort,
  astmOptions,
  framed,
  app,
  tick,
} from "./fixtures/astm-port.mjs";
const fixture = JSON.parse(
  await readFile(
    new URL("./fixtures/cobas-c311-reference.json", import.meta.url),
    "utf8",
  ),
);
const bytes = (i) => Uint8Array.from(fixture.messages[i].bytes),
  capture = (i) => Uint8Array.from(fixture.messages[i].capture);
const rejectCode = (code) => (e) => e instanceof AstmError && e.code === code;

test("independent Python vectors match native frame checksums and application bytes", () => {
  for (const m of fixture.messages) {
    const decoded = m.frames.map((f) => decodeAstmFrame(Uint8Array.from(f)));
    assert.deepEqual(
      Uint8Array.from(decoded.flatMap((f) => [...f.text])),
      Uint8Array.from(m.bytes),
    );
    assert.ok(decoded.every((f) => f.text.length <= 240));
    assert.equal(
      createHash("sha256").update(Uint8Array.from(m.bytes)).digest("hex"),
      m.sha256,
    );
    assert.equal(
      parseCobasC311Message(Uint8Array.from(m.bytes)).profile,
      "cobas-c311-new-mode-v1.3",
    );
  }
});
test("native qualitative,blank,huge-integer and QC/rerun results preserve every source string", () => {
  const message = parseCobasC311Message(bytes(0)),
    r = cobasC311Results(message);
  assert.equal(r.length, 3);
  assert.deepEqual(
    r.map((v) => v.native.value.raw),
    ["0^8.60", "      ", "9007199254740993"],
  );
  assert.deepEqual(
    r.map((v) => v.run),
    ["initial", "rerun", "uninterpreted"],
  );
  assert.deepEqual(
    r.map((v) => v.sampleKind),
    ["patient", "patient", "quality-control"],
  );
  assert.deepEqual(
    r.map((v) => v.patientRecordIndex),
    [1, 1, 7],
  );
  assert.deepEqual(r[0].commentRecordIndices, [5]);
  assert.deepEqual(r[0].test, {
    applicationCode: "0010",
    dilution: "3",
    preDilution: "",
    extraTokens: ["extra"],
    extraComponents: [],
  });
  assert.equal(r[1].test.dilution, "");
  assert.equal(message.records[2].native.specimenId.raw, "  SYNTH-SAMPLE");
  assert.equal(message.records[3].kind, "order-comment");
  assert.equal(
    message.records[3].native.text.raw,
    " padded &F& comment ^b^c^d^e",
  );
  assert.equal(r[0].native.startedAt.raw, "20261025010304");
  assert.deepEqual(message.original.raw, bytes(0));
  assert.equal("patientId" in r[0], false);
});
test("PCR optional details,all standard components and extra fields stay typed and exact", () => {
  const m = parseCobasC311Message(bytes(1)),
    r = m.records[1];
  assert.equal(r.kind, "photometric-calibration");
  assert.equal(r.parentRecordIndex, 0);
  assert.equal(r.native.reagentLot.raw, "00000001^^00000002^");
  assert.equal(r.native.standards.repetitions.length, 2);
  assert.deepEqual(r.native.standards.repetitions[1], [
    "7",
    "8",
    "9",
    "10",
    "",
    "",
  ]);
  assert.equal(r.native.calibratorLot.raw, "00000003^00000004^^^^");
  assert.equal(r.record.fields.at(-1), "NATIVE-EXTENSION");
  const short = parseCobasC311Message(
    app("M|1|PCR|SYNTH|^^^0010|P1|||1^2^3^4^^|\r"),
  ).records[1];
  assert.equal(short.native.reagentLot.state, "empty");
  assert.equal(short.native.reagentBottle.state, "absent");
});
test("ISE eight-component native data/alarms retain signed decimals and absent/empty states", () => {
  const r = parseCobasC311Message(bytes(2)).records[1];
  assert.equal(r.kind, "ise-calibration");
  assert.equal(r.native.potassiumCalibrationAlarm.state, "empty");
  assert.equal(r.native.chlorideCalibrationAlarm.raw, "0");
  assert.equal(r.native.sodium.repetitions[0].length, 8);
  assert.equal(r.native.potassium.repetitions[0][7], "-0.06");
  assert.deepEqual(r.native.sodiumAlarms.repetitions[0], [
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
  ]);
});
test("all57 absorbance points and four blank values survive without inferred rate,scale or assay link", () => {
  const message = parseCobasC311Message(bytes(3)),
    r = message.records.at(-2);
  assert.equal(r.kind, "absorbance");
  assert.equal(r.parentRecordIndex, 0);
  assert.equal(r.native.deltaAbsorbance.repetitions.length, 57);
  assert.equal(r.native.deltaAbsorbance.repetitions.at(-1)[0], "12944");
  assert.equal(r.native.cellBlank.repetitions.length, 4);
  assert.equal(r.native.reactionMinutes.raw, "10");
  assert.equal(cobasC311Results(message).length, 1);
  assert.equal("sampleRateHz" in r, false);
});
test("queries are observable native records with no worklist side effects", () => {
  const r = parseCobasC311Message(bytes(4)).records[1];
  assert.equal(r.kind, "query");
  assert.equal(r.native.requestStatus.raw, "O");
  assert.equal(r.native.startingRangeId.repetitions[0][9], "R2");
});
test("host download meanings and order/cancel codes cannot be mistaken for analyzer uploads", () => {
  for (const text of [
    "H|\\^&|||||||||TSDWN^BATCH\rL|1|N\r",
    "H|\\^&|||||||||RSREQ^REAL\rL|1|N\r",
    app("P|1\rO|1||||||||||A\r"),
    app("P|1\rO|1||||||||||C\r"),
  ])
    assert.throws(
      () =>
        parseCobasC311Message(
          typeof text === "string" ? astmTextBytes(text) : text,
        ),
      rejectCode("format"),
    );
});
test("unknown records,manufacturer variants and mis-scoped comments prevent stale specimen inheritance", () => {
  const prefix = "P|1\rO|1|SYNTH\r";
  for (const middle of [
    "P|2\r",
    "Q|1\r",
    "Z|extension\r",
    "M|1|OTHER\r",
    "M|1|PCR\r",
    "M|1|ICR\r",
    "M|1|ABS\r",
    "C|1|I|opaque|X\r",
    "C|1|I|16|I\r",
  ])
    assert.throws(
      () => parseCobasC311Message(app(prefix + middle + "R|1|^^^0010/|1\r")),
      rejectCode("format"),
    );
  const m = parseCobasC311Message(
    app(prefix + "M|1|OTHER|extension\rZ|opaque\r\r"),
  );
  assert.equal(m.records[3].kind, "manufacturer-unknown");
  assert.equal(m.records[3].parentRecordIndex, null);
  assert.equal(m.records[4].record.fields[1], "opaque");
  assert.equal(m.records[5].record.type, "");
});
test("custom delimiters,delete markers and unknown escape text remain lossless", () => {
  const m = parseCobasC311Message(
    astmTextBytes('H!$%?\rP!1\rO!1!""\rR!1!%%%0010/3!0%8.60!u?X41?\rL!1!N\r'),
  );
  assert.equal(m.records[2].native.specimenId.state, "delete");
  assert.deepEqual(m.records[3].native.value.repetitions, [["0", "8.60"]]);
  assert.equal(m.records[3].native.units.raw, "u?X41?");
  assert.equal(cobasC311Results(m)[0].test.applicationCode, "0010");
});
test("repeated result identifiers never select an arbitrary assay; raw records remain accessible", () => {
  const m = parseCobasC311Message(app("P|1\rO|1\rR|1|^^^0010/\\^^^0020/|1\r"));
  assert.equal(m.records[3].native.testId.repetitions.length, 2);
  assert.throws(() => cobasC311Results(m), rejectCode("format"));
});
test("every capture split boundary returns one exact source-owned native report without writes", async () => {
  const raw = capture(0);
  for (let split = 1; split < raw.length; split++) {
    const p = new AstmTestPort(raw.slice(0, split), raw.slice(split)),
      c = await connectCobasC311(astmOptions(p));
    const b = await c.read();
    assert.deepEqual(b.rawMessage.raw, bytes(0));
    assert.equal(b.receivedTimeMs, 123);
    assert.equal(b.message.records[4].kind, "result");
    assert.equal(p.writes.length, 0);
    await c.close();
    assert.equal(p.closes, 1);
  }
});
test("two reports sharing a frame keep separate cursors and exact full native frames", async () => {
  const a = "H|\\^&\rL|1|N\r",
    p = new AstmTestPort(framed(a + a)),
    c = await connectCobasC311(astmOptions(p));
  const one = await c.read(),
    two = await c.read();
  assert.deepEqual(one.rawMessage.raw, astmTextBytes(a));
  assert.deepEqual(two.rawMessage.raw, astmTextBytes(a));
  assert.deepEqual(one.frames, two.frames);
  assert.equal(p.reads, 1);
  await c.close();
});
test("malformed vendor projection closes the shared transport and lease", async () => {
  const p = new AstmTestPort(framed(app("R|1|^^^0010/|1\r"))),
    c = await connectCobasC311(astmOptions(p));
  await assert.rejects(c.read(), rejectCode("format"));
  assert.equal(p.closes, 1);
  assert.equal(c.closed, true);
});
test("mutating a delivered full frame cannot overwrite the next report retained in its suffix", async () => {
  const text = "H|\\^&\rL|1|N\r",
    p = new AstmTestPort(framed(text + text)),
    c = await connectAstmMessages(astmOptions(p));
  const first = await c.read();
  first.frames[0].text.fill(0);
  first.frames[0].raw.fill(0);
  const second = await c.read();
  assert.deepEqual(second.message.raw, astmTextBytes(text));
  assert.notEqual(second.frames[0].raw[0], 0);
  await c.close();
});
test("whole-message deadline,abort,busy and close remain bounded through the shared reader", async () => {
  const p = new AstmTestPort(),
    c = await connectCobasC311(astmOptions(p, { timeoutMs: 25 }));
  const reading = c.read();
  await assert.rejects(c.read(), rejectCode("busy"));
  await assert.rejects(reading, rejectCode("deadline"));
  assert.equal(p.closes, 1);
  const controller = new AbortController(),
    p2 = new AstmTestPort(),
    c2 = await connectCobasC311(astmOptions(p2, { signal: controller.signal }));
  const waiting = c2.read();
  await tick();
  controller.abort();
  await assert.rejects(waiting, rejectCode("aborted"));
  assert.equal(p2.closes, 1);
});
test("generic and vendor readers share the same exclusive underlying port lease", async () => {
  const p = new AstmTestPort(),
    c = await connectAstmMessages(astmOptions(p));
  await assert.rejects(
    connectCobasC311(astmOptions(p)),
    rejectCode("ownership"),
  );
  assert.equal(p.closes, 0);
  await c.close();
});
test("frame-reference and retained-native-byte budgets fail closed", async () => {
  for (const limit of [{ maxMessageFrames: 1 }, { maxNativeFrameBytes: 8 }]) {
    const p = new AstmTestPort(capture(0)),
      c = await connectCobasC311(astmOptions(p, limit));
    await assert.rejects(c.read(), rejectCode("capacity"));
    assert.equal(p.closes, 1);
  }
});
test("common getters retain one report cursor,typed native raw and canonical wire-v1 bytes", async () => {
  const p = new AstmTestPort(capture(0)),
    api = createHealthApi({ lab: cobasC311Device(astmOptions(p)) }),
    lab = api.device("lab");
  await lab.start({});
  const reading = await lab.getEvents();
  assert.equal(reading.status, "ok");
  const copy = decodeHealthWire(encodeHealthWire(reading));
  assert.deepEqual(copy.raw.rawMessage.raw, bytes(0));
  assert.equal(
    cobasC311Results(copy.data.events)[2].native.value.raw,
    "9007199254740993",
  );
  assert.equal(
    lab.api.connection().stats().transport.link.acceptedFrames,
    fixture.messages[0].frames.length,
  );
  assert.equal("specific" in lab, false);
  await lab.disconnect();
});
test("83 factual named fields have source pages and concrete declarations", async () => {
  const schema = JSON.parse(
    await readFile(
      new URL("../src/integrations/cobas-c311/fields.json", import.meta.url),
      "utf8",
    ),
  );
  const types = await readFile(
    new URL("../dist/integrations/cobas-c311/models.d.ts", import.meta.url),
    "utf8",
  );
  assert.equal(Object.keys(schema.records).length, 14);
  assert.equal(
    Object.values(schema.records).reduce((n, r) => n + r.fields.length, 0),
    83,
  );
  for (const [kind, r] of Object.entries(schema.records)) {
    if (!["manufacturer-unknown", "unknown"].includes(kind))
      assert.ok(r.pages.length);
    for (const f of r.fields) {
      assert.ok(f.doc.length > 15);
      assert.ok(types.includes("readonly " + f.name + ": AstmField"));
    }
  }
});
