import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  AstmError,
  encodeAstmFrame,
  astmTextBytes,
  createAstmMessageDecoder,
  decodeAstmFrame,
} from "../dist/clinical/astm.js";
import {
  parseAtellicaMessage,
  atellicaResults,
  connectAtellica,
  atellicaDevice,
} from "../dist/clinical/atellica.js";
import { createHealthApi } from "../dist/api/index.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
import {
  AstmTestPort,
  astmOptions,
  astmSource,
  app,
  framed,
  tick,
} from "./fixtures/astm-port.mjs";
const fixture = JSON.parse(
  await readFile(
    new URL("./fixtures/astm-reference.json", import.meta.url),
    "utf8",
  ),
);
const bytes = Uint8Array.from(fixture.bytes),
  capture = Uint8Array.from(fixture.capture),
  nativeFrames = fixture.frames.map((b) => Uint8Array.from(b));
test("all native patient,QC,calibration,comparison,large-integer and qualitative results stay exact", () => {
  const message = parseAtellicaMessage(bytes),
    results = atellicaResults(message);
  assert.equal(results.length, 4);
  assert.deepEqual(
    results.map((r) => r.native.value.raw),
    fixture.expected.values,
  );
  assert.deepEqual(
    results.map((r) => r.sampleKind),
    [
      "patient-or-unspecified",
      "patient-or-unspecified",
      "quality-control",
      "calibration",
    ],
  );
  assert.deepEqual(
    results.map((r) => r.patientRecordIndex),
    [1, 1, 6, 11],
  );
  assert.deepEqual(
    results.map((r) => r.orderRecordIndex),
    [2, 2, 7, 12],
  );
  assert.deepEqual(results[0].native.abnormalFlags.repetitions, [["<"], ["L"]]);
  assert.deepEqual(results[0].native.status.repetitions, [["P"], ["Q"]]);
  assert.equal(results[0].native.completedAt.raw, "20261025010159");
  assert.equal(results[0].test.manufacturerCode, "SYNTH_TEST");
  assert.equal(results[0].test.setId, "123#1");
  assert.equal(results[1].test.aspect, "RLU");
  assert.equal(results[1].native.value.raw, "9007199254740993");
  assert.equal(results[2].native.units.state, "empty");
  assert.deepEqual(results[2].commentRecordIndices, [10]);
  assert.equal(message.records[8].kind, "manufacturer-order");
  assert.equal(message.records[8].native.controlLot.raw, "000123");
  assert.equal(message.records[13].kind, "manufacturer-calibration");
  assert.equal(message.records[13].native.reagentPack.raw, "PACK_001");
  assert.deepEqual(message.original.raw, bytes);
});
test("result projection never equates configured source ownership with patient or specimen identities", () => {
  const message = parseAtellicaMessage(bytes),
    results = atellicaResults(message);
  assert.equal("targetUserId" in message, false);
  assert.equal("patientId" in results[2], false);
  assert.equal(message.records[6].native.practiceAssignedId.raw, "");
  assert.equal(
    message.records[7].native.specimenId.repetitions[0][0],
    "SYNTH_QC_SAMPLE",
  );
});
test("manufacturer S/T/O variants remain distinct; ambiguous or unrecognized signatures stay native", () => {
  const raw = app(
      "M|1|SHD^CEN:NG^V1^S|SYNTH_TEST|Serum|DISABLE|SYS^MOD\rM|2|SHD^CEN:NG^V1^T|&X00&&X7F&\rM|3|OTHER^UNKNOWN^V9^O|extension\r",
    ),
    message = parseAtellicaMessage(raw);
  assert.equal(message.records[1].kind, "manufacturer-assay");
  assert.equal(message.records[1].native.action.raw, "DISABLE");
  assert.equal(message.records[2].kind, "manufacturer-diagnostic");
  assert.equal(message.records[2].native.diagnosticData.raw, "&X00&&X7F&");
  assert.equal(message.records[3].kind, "manufacturer-unknown");
  const source = fixture.application.replace("|Q|", "|Q\\C|");
  const m = parseAtellicaMessage(astmTextBytes(source));
  assert.equal(m.records[8].kind, "manufacturer-unknown");
  assert.equal(atellicaResults(m)[2].sampleKind, "ambiguous");
});
test("query,unknown,empty and error-termination records survive without automatic action or clinical verdict", () => {
  const message = parseAtellicaMessage(
    app("Q|1|^SYNTH_SAMPLE|^SYNTH_SAMPLE|ALL||||||||O\rZ|opaque|native\r\r"),
  );
  assert.equal(message.records[1].kind, "query");
  assert.equal(message.records[1].native.requestStatus.raw, "O");
  assert.equal(message.records[2].kind, "unknown");
  assert.equal(message.records[2].record.fields[1], "opaque");
  assert.equal(message.records[3].record.type, "");
  assert.deepEqual(atellicaResults(message), []);
  const failed = parseAtellicaMessage(astmTextBytes("H|\\^&\rL|1|E\r"));
  assert.equal(failed.records.at(-1).native.code.raw, "E");
});
test("patient/order/query/unknown boundaries cannot attach a new result to a preceding sample", () => {
  for (const records of [
    "R|1|^^^TEST|1\r",
    "P|1\rO|1|SAMPLE\rP|2\rR|1|^^^TEST|1\r",
    "P|1\rO|1|SAMPLE\rQ|1\rR|1|^^^TEST|1\r",
    "P|1\rO|1|SAMPLE\rZ|unknown\rR|1|^^^TEST|1\r",
  ])
    assert.throws(
      () => parseAtellicaMessage(app(records)),
      (e) => e instanceof AstmError && e.code === "format",
    );
});
test("common native type inventory has all73 mapped fields with declared source positions and notes", async () => {
  const schema = JSON.parse(
      await readFile(
        new URL("../src/integrations/atellica/fields.json", import.meta.url),
        "utf8",
      ),
    ),
    models = await readFile(
      new URL("../dist/integrations/atellica/models.d.ts", import.meta.url),
      "utf8",
    );
  assert.equal(Object.keys(schema.records).length, 13);
  assert.equal(
    Object.values(schema.records).reduce((n, s) => n + s.fields.length, 0),
    73,
  );
  for (const [kind, { fields, pages }] of Object.entries(schema.records)) {
    assert.ok(kind === "unknown" || pages.length);
    for (const field of fields) {
      assert.ok(field.doc.length > 15);
      assert.ok(models.includes("readonly " + field.name + ": AstmField"));
    }
  }
});
test("native custom delimiters,unparsed extensions and source quotes remain available beside typed fields", () => {
  const message = parseAtellicaMessage(
    astmTextBytes(
      'H!$%?!!!LAB!!!!!LIS!!P!1!20261025010000\rP!1!""\rO!1!SAMPLE\rR!1!%%%TEST!<0.05!mg/L!!!!!F!!!!20261025010101!SYS%MOD!EXTENSION\rL!1!N\r',
    ),
  );
  const result = message.records[3];
  assert.equal(result.kind, "result");
  assert.equal(result.native.value.raw, "<0.05");
  assert.equal(result.record.fields.at(-1), "EXTENSION");
  assert.equal(message.records[1].native.practiceAssignedId.state, "delete");
});
test("passive native reading assembles split records,whole raw frames and one source-owned message", async () => {
  const p = new AstmTestPort(capture),
    c = await connectAtellica(astmOptions(p));
  const b = await c.read();
  assert.equal(b.source.targetUserId, astmSource.targetUserId);
  assert.equal(b.receivedTimeMs, 123);
  assert.equal(b.frames.length, nativeFrames.length);
  assert.deepEqual(b.rawMessage.raw, bytes);
  assert.equal(b.message.original, b.rawMessage);
  assert.deepEqual(
    atellicaResults(b.message).map((r) => r.native.value.raw),
    fixture.expected.values,
  );
  assert.deepEqual(
    b.frames.map((f) => f.raw),
    nativeFrames,
  );
  assert.equal(p.writes.length, 0);
  assert.deepEqual(decodeHealthWire(encodeHealthWire(b)), b);
  assert.equal((await c.close()).forced, false);
});
test("messages crossing EOT/ENQ remain continuous and native frame sequence restarts correctly", async () => {
  const split = 23,
    a = encodeAstmFrame(1, bytes.subarray(0, split), "final"),
    b = encodeAstmFrame(1, bytes.subarray(split), "final", 64000),
    p = new AstmTestPort(Uint8Array.of(5, ...a, 4, 5, ...b, 4)),
    c = await connectAtellica(astmOptions(p, { maxFrameTextBytes: 64000 }));
  assert.deepEqual((await c.read()).rawMessage.raw, bytes);
  assert.equal(c.stats().transport.link.sessions, 2);
  await c.close();
});
test("two messages in one accepted frame preserve suffix credit without prefetch or per-result polling", async () => {
  const p = new AstmTestPort(framed(Uint8Array.of(...bytes, ...bytes))),
    c = await connectAtellica(astmOptions(p, { maxFrameTextBytes: 64000 }));
  const a = await c.read();
  assert.equal(p.reads, 1);
  const b = await c.read();
  assert.equal(p.reads, 1);
  assert.deepEqual(a.rawMessage.raw, bytes);
  assert.deepEqual(b.rawMessage.raw, bytes);
  assert.deepEqual(a.frames[0], b.frames[0]);
  assert.notEqual(a.frames[0], b.frames[0]);
  assert.equal(c.stats().application.messages, 2);
  assert.equal((await c.close()).applicationPartialBytes, 0);
});
test("exact retransmissions do not duplicate records, while corrected/retransmitted result records themselves remain present", async () => {
  const p = new AstmTestPort(
      Uint8Array.of(
        5,
        ...nativeFrames.flatMap((f, i) => (i === 0 ? [...f, ...f] : [...f])),
        4,
      ),
    ),
    c = await connectAtellica(astmOptions(p));
  const b = await c.read();
  assert.equal(atellicaResults(b.message).length, 4);
  assert.equal(b.diagnostics.link.duplicateFrames, 1);
  assert.deepEqual(atellicaResults(b.message)[1].native.status.repetitions, [
    ["F"],
    ["C"],
  ]);
  await c.close();
});
test("complete-message deadline is not reset by valid intermediate frames", async () => {
  const p = new AstmTestPort(),
    c = await connectAtellica(astmOptions(p, { timeoutMs: 20 }));
  let seq = 1;
  const timer = setInterval(() => {
    if (seq === 1) p.push(Uint8Array.of(5));
    const payload = seq === 1 ? "H|\\^&\r" : "\r";
    p.push(encodeAstmFrame(seq % 8, astmTextBytes(payload), "intermediate"));
    seq++;
  }, 3);
  try {
    await assert.rejects(c.read(), /deadline/);
    assert.equal(p.closed, true);
    assert.ok(seq > 1);
  } finally {
    clearInterval(timer);
  }
});
test("message-frame retention/byte budgets and malformed application payloads close before exposing partial results", async () => {
  for (const extra of [
    { maxMessageFrames: 1 },
    { maxNativeFrameBytes: 8 },
    { maxRecordBytes: 64, maxMessageBytes: 64 },
  ]) {
    const p = new AstmTestPort(capture),
      c = await connectAtellica(astmOptions(p, extra));
    await assert.rejects(c.read(), /capacity/);
    assert.equal(p.closed, true);
  }
  const p = new AstmTestPort(framed("H|\\^&\rR|1|^^^TEST|1\rL|1|N\r")),
    c = await connectAtellica(astmOptions(p));
  await assert.rejects(
    c.read(),
    (e) => e instanceof AstmError && e.code === "format",
  );
  assert.equal(p.closed, true);
});
test("closing reports incomplete application separately, releases retained state and preserves delivered source bytes", async () => {
  const p = new AstmTestPort(
      Uint8Array.of(
        5,
        ...encodeAstmFrame(1, astmTextBytes("H|\\^&\rP|1"), "intermediate"),
      ),
    ),
    c = await connectAtellica(astmOptions(p)),
    read = c.read(),
    rejected = assert.rejects(read, /closed/);
  await tick();
  const report = await c.close();
  await rejected;
  assert.equal(report.applicationPartialBytes, 9);
  assert.equal(c.stats().application.pendingMessageBytes, 0);
  const q = new AstmTestPort(capture),
    d = await connectAtellica(astmOptions(q)),
    delivered = await d.read();
  await d.close();
  assert.deepEqual(delivered.rawMessage.raw, bytes);
  assert.equal(atellicaResults(delivered.message).length, 4);
});
test("common events workflow exposes exact native fields,streaming and one canonical native tools tree", async () => {
  const p = new AstmTestPort(framed(Uint8Array.of(...bytes, ...bytes))),
    lab = createHealthApi({
      lab: atellicaDevice(astmOptions(p, { maxFrameTextBytes: 64000 })),
    }).device("lab");
  await lab.start({});
  const first = await lab.getEvents();
  assert.equal(first.status, "ok");
  assert.equal(atellicaResults(first.data.events).length, 4);
  assert.deepEqual(first.raw.rawMessage.raw, bytes);
  const stream = lab.stream("events"),
    next = await stream.next();
  assert.equal(next.value.status, "ok");
  assert.deepEqual(next.value.raw.rawMessage.raw, bytes);
  await stream.return();
  assert.equal(lab.api.connection().closed, false);
  await lab.disconnect();
  assert.equal(lab.api.lastCloseResult.forced, false);
  assert.equal("specific" in lab, false);
});
test("factory setup cannot replace host endpoint,owner,protocol mode or frame acceptance policy", async () => {
  const p = new AstmTestPort(),
    d = atellicaDevice(astmOptions(p)),
    context = {
      source: { handleId: "lab", id: "atellica", transport: "tcp" },
      signal: new AbortController().signal,
    };
  for (const setup of [
    { source: { ...astmSource, targetUserId: "other" } },
    { openPort: () => p },
    { mode: "receiver" },
    { acceptFrame: () => true },
  ])
    await assert.rejects(d.setup(setup, context), /ownership/);
  assert.equal(p.reads, 0);
  assert.equal(p.closes, 0);
});
test("coalesced native frames yield to cancellation instead of monopolizing the consumer thread", async () => {
  const chunks = [5];
  for (let n = 1; n <= 300; n++)
    chunks.push(
      ...encodeAstmFrame(
        n % 8,
        astmTextBytes(n === 1 ? "H|\\^&\r" : n === 300 ? "L|1|N\r" : "\r"),
        "intermediate",
      ),
    );
  const p = new AstmTestPort(Uint8Array.from(chunks)),
    abort = new AbortController(),
    c = await connectAtellica(astmOptions(p, { signal: abort.signal })),
    reading = c.read(),
    rejected = assert.rejects(reading, /aborted/);
  setTimeout(() => abort.abort(), 0);
  await rejected;
  assert.equal(p.closed, true);
});
test("single-test convenience projection refuses ambiguous repeated test IDs without dropping native content", () => {
  const m = parseAtellicaMessage(
    app("P|1\rO|1|SAMPLE\rR|1|^^^FIRST\\^^^SECOND|1\r"),
  );
  assert.equal(m.records[3].kind, "result");
  assert.equal(m.records[3].native.testId.repetitions.length, 2);
  assert.throws(() => atellicaResults(m), /format/);
});
