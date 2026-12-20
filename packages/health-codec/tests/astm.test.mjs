import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  AstmError,
  encodeAstmFrame,
  decodeAstmFrame,
  createAstmWireDecoder,
  createAstmReceiver,
  astmTextBytes,
  astmByteText,
  createAstmMessageDecoder,
  parseAstmMessage,
  astmField,
  decodeAstmEscapes,
  connectAstmStream,
} from "../dist/clinical/astm.js";
import { AstmTestPort, astmOptions, tick } from "./fixtures/astm-port.mjs";
const fixture = JSON.parse(
  await readFile(
    new URL("./fixtures/astm-reference.json", import.meta.url),
    "utf8",
  ),
);
const bytes = Uint8Array.from(fixture.bytes),
  frames = fixture.frames.map((b) => Uint8Array.from(b)),
  capture = Uint8Array.from(fixture.capture);
const control = (name) => ({
  kind: "control",
  name,
  raw: Uint8Array.of(
    {
      enquiry: 5,
      "end-of-transmission": 4,
      acknowledgement: 6,
      "negative-acknowledgement": 21,
    }[name],
  ),
});
test("independent Python checksum vector and all recorded frames round-trip exactly", () => {
  assert.equal(
    astmByteText(Uint8Array.from(fixture.checksumVector)),
    "\x021Test\x03D4\r\n",
  );
  for (const input of frames) {
    const p = decodeAstmFrame(input);
    assert.deepEqual(encodeAstmFrame(p.sequence, p.text, p.ending), input);
  }
});
test("every sequence and all 256 checksum values use exact modulo256 arithmetic", () => {
  for (let sequence = 0; sequence < 8; sequence++) {
    const sums = new Set();
    for (let value = 0; value < 256; value++) {
      // Two printable bytes span all checksum residues without restricted controls.
      const a = 32 + (value % 95),
        b = 32 + Math.floor(value / 95) * 95;
      const text = Uint8Array.of(a, b);
      const raw = encodeAstmFrame(sequence, text),
        p = decodeAstmFrame(raw);
      assert.equal(p.sequence, sequence);
      assert.equal(p.checksum, (48 + sequence + a + b + 3) % 256);
      sums.add(p.checksum);
    }
    assert.equal(sums.size, 256);
  }
});
test("single-bit frame corruption rejects; hexadecimal checksum case remains an equivalent exact source encoding", () => {
  const raw = frames[0];
  for (let pos = 0; pos < raw.length; pos++)
    for (let bit = 0; bit < 8; bit++) {
      const bad = raw.slice();
      bad[pos] ^= 1 << bit;
      let p;
      try {
        p = decodeAstmFrame(bad);
      } catch (e) {
        assert.ok(e instanceof AstmError);
        continue;
      }
      assert.ok(
        [raw.length - 4, raw.length - 3].includes(pos) &&
          bit === 5 &&
          raw[pos] >= 65 &&
          raw[pos] <= 70,
      );
      assert.deepEqual(p.text, raw.subarray(2, -5));
      assert.deepEqual(p.raw, bad);
    }
});
test("every frame split, one-byte fragments and coalesced suffix backpressure are exact", () => {
  const raw = frames[0];
  for (let split = 0; split <= raw.length; split++) {
    const d = createAstmWireDecoder(),
      out = [];
    d.feed(raw.subarray(0, split), (v) => {
      out.push(v);
    });
    d.feed(raw.subarray(split), (v) => {
      out.push(v);
    });
    assert.equal(out.length, 1);
    assert.deepEqual(out[0].raw, raw);
  }
  const d = createAstmWireDecoder(),
    out = [];
  for (const byte of raw)
    d.feed(Uint8Array.of(byte), (v) => {
      out.push(v);
    });
  assert.equal(out.length, 1);
  const both = Uint8Array.of(...raw, ...raw),
    p = createAstmWireDecoder();
  assert.equal(
    p.feed(both, () => false),
    raw.length,
  );
  assert.equal(p.stats().receivedBytes, raw.length);
  p.feed(both.subarray(raw.length), () => {});
  assert.equal(p.stats().frames, 2);
});
test("bad checksum and interrupted frame are visible events and cannot hide following source frames", () => {
  const bad = frames[0].slice();
  bad[bad.length - 4] = bad[bad.length - 4] === 65 ? 66 : 65;
  const d = createAstmWireDecoder(),
    out = [];
  d.feed(Uint8Array.of(...bad, ...frames[0]), (event) => {
    out.push(event);
  });
  assert.equal(out[0].kind, "invalid");
  assert.equal(out[0].code, "checksum");
  assert.equal(out[1].kind, "frame");
  const interrupted = createAstmWireDecoder(),
    events = [];
  interrupted.feed(Uint8Array.of(2, 49, 65, ...frames[0]), (event) => {
    events.push(event);
  });
  assert.equal(events[0].kind, "invalid");
  assert.equal(events[1].kind, "frame");
  assert.deepEqual(events[0].raw, Uint8Array.of(2, 49, 65));
});
test("explicit 64000-byte text budget, framing overhead and terminal capacity are bounded", () => {
  const raw = encodeAstmFrame(
    1,
    new Uint8Array(64000).fill(65),
    "intermediate",
    64000,
  );
  assert.equal(raw.length, 64007);
  assert.equal(decodeAstmFrame(raw, 64000).text.length, 64000);
  assert.throws(() => decodeAstmFrame(raw), /input/);
  const d = createAstmWireDecoder({ maxFrameTextBytes: 64000 });
  let count = 0;
  d.feed(raw, () => {
    count++;
  });
  assert.equal(count, 1);
  assert.equal(d.stats().pendingBytes, 0);
  const small = createAstmWireDecoder({ maxFrameTextBytes: 3 });
  assert.throws(
    () => small.feed(Uint8Array.of(2, 49, 65, 65, 65, 65), () => {}),
    /capacity/,
  );
  assert.throws(() => small.feed(raw, () => {}), /capacity/);
});
test("restricted controls, zero text, invalid sequence and mutable/shared input are explicit", () => {
  for (const n of [0, 1, 2, 3, 4, 5, 6, 10, 16, 17, 18, 19, 20, 21, 22, 23])
    assert.throws(() => encodeAstmFrame(1, Uint8Array.of(n)), /format/);
  assert.throws(() => encodeAstmFrame(8, Uint8Array.of(65)), /input/);
  assert.throws(() => encodeAstmFrame(1, new Uint8Array()), /format/);
  assert.throws(
    () =>
      createAstmWireDecoder().feed(
        new Uint8Array(new SharedArrayBuffer(8)),
        () => {},
      ),
    /input/,
  );
  const b = frames[0].slice(),
    p = decodeAstmFrame(b);
  b.fill(0);
  assert.deepEqual(p.raw, frames[0]);
  const d = createAstmWireDecoder();
  d.feed(frames[0], () =>
    assert.throws(() => d.feed(frames[0], () => {}), /busy/),
  );
  d.close();
  assert.throws(() => d.feed(frames[0], () => {}), /closed/);
});
test("receive-only state machine grants ENQ, wraps7→0 and restarts1 only after EOT", () => {
  const r = createAstmReceiver();
  assert.equal(r.receive(decodeAstmFrame(frames[0])).kind, "ignore");
  assert.equal(r.receive(control("enquiry")).kind, "grant");
  for (let n = 1; n <= 18; n++) {
    const frame = decodeAstmFrame(
      encodeAstmFrame(n % 8, astmTextBytes("record" + n)),
    );
    assert.equal(r.receive(frame).kind, "accept");
    assert.equal(r.stats().expectedSequence, (n + 1) % 8);
  }
  assert.equal(r.receive(control("enquiry")).kind, "deny");
  r.receive(control("end-of-transmission"));
  assert.equal(
    r.receive(control("enquiry"), { allowSession: false }).kind,
    "deny",
  );
  r.receive(control("enquiry"));
  assert.equal(r.stats().expectedSequence, 1);
});
test("exact duplicates are ACKed once without payload replay; same number with changed bytes is rejected", () => {
  const r = createAstmReceiver();
  r.receive(control("enquiry"));
  const first = decodeAstmFrame(frames[0]);
  assert.equal(r.receive(first).kind, "accept");
  const duplicate = r.receive(first);
  assert.equal(duplicate.kind, "duplicate");
  assert.equal(duplicate.frame, undefined);
  assert.deepEqual(duplicate.reply, Uint8Array.of(6));
  assert.equal(
    r.receive(decodeAstmFrame(encodeAstmFrame(1, astmTextBytes("different"))))
      .kind,
    "reject",
  );
  assert.equal(r.stats().expectedSequence, 2);
  assert.equal(r.stats().acceptedFrames, 1);
  const valid = decodeAstmFrame(encodeAstmFrame(2, astmTextBytes("next")));
  assert.equal(r.receive(valid).kind, "accept");
  first.raw.fill(0);
  assert.equal(r.receive(valid).kind, "duplicate");
  r.close();
  assert.equal(r.stats().active, false);
  assert.throws(() => r.receive(valid), /closed/);
});
test("application H/L completion is independent of physical sessions and arbitrary ETB/ETX boundaries", () => {
  for (let split = 0; split <= bytes.length; split++) {
    const d = createAstmMessageDecoder(),
      out = [];
    d.feed(bytes.subarray(0, split), (m) => {
      out.push(m);
    });
    d.feed(bytes.subarray(split), (m) => {
      out.push(m);
    });
    d.finish();
    assert.equal(out.length, 1);
    assert.deepEqual(out[0].raw, bytes);
  }
  const d = createAstmMessageDecoder(),
    r = createAstmReceiver(),
    wire = createAstmWireDecoder(),
    out = [];
  wire.feed(capture, (event) => {
    const action = r.receive(event);
    if (action.frame)
      d.feed(action.frame.text, (m) => {
        out.push(m);
      });
  });
  assert.equal(out.length, 1);
  assert.deepEqual(out[0].raw, bytes);
  const crossing = createAstmMessageDecoder(),
    split = 17,
    one = encodeAstmFrame(1, bytes.subarray(0, split), "final"),
    two = encodeAstmFrame(1, bytes.subarray(split), "final", 64000),
    link = createAstmReceiver(),
    decoder = createAstmWireDecoder({ maxFrameTextBytes: 64000 }),
    messages = [];
  decoder.feed(Uint8Array.of(5, ...one, 4, 5, ...two, 4), (event) => {
    const action = link.receive(event);
    if (action.frame)
      crossing.feed(action.frame.text, (m) => {
        messages.push(m);
      });
  });
  assert.equal(messages.length, 1);
  assert.deepEqual(messages[0].raw, bytes);
});
test("application backpressure stops at the first L CR, including two messages inside one frame", () => {
  const d = createAstmMessageDecoder(),
    both = Uint8Array.of(...bytes, ...bytes);
  const n = d.feed(both, () => false);
  assert.equal(n, bytes.length);
  assert.equal(d.stats().messages, 1);
  let count = 0;
  d.feed(both.subarray(n), () => {
    count++;
  });
  assert.equal(count, 1);
  d.finish();
});
test("absent, empty, delete and component quote pairs never collapse to the same field", () => {
  const message = parseAstmMessage(
      astmTextBytes('H|\\^&\rP|1||""|a^""\r\rL|1|E\r'),
    ),
    p = message.records[1];
  assert.equal(astmField(p, 3).state, "empty");
  assert.equal(astmField(p, 4).state, "delete");
  assert.equal(astmField(p, 6).state, "absent");
  assert.deepEqual(astmField(p, 5).repetitions, [["a", '""']]);
  assert.equal(message.records[2].type, "");
  assert.equal(astmField(message.records.at(-1), 3).raw, "E");
});
test("custom delimiters and delimiter escapes split structurally before any opt-in expansion", () => {
  const message = parseAstmMessage(
      astmTextBytes(
        "H!$%?!!!SENDER!!!!!RECEIVER\rP!1!a?F?b%name$other\rL!1!N\r",
      ),
    ),
    p = message.records[1],
    field = astmField(p, 3);
  assert.deepEqual(field.repetitions, [["a?F?b", "name"], ["other"]]);
  assert.equal(decodeAstmEscapes(field.repetitions[0][0], p.delimiters), "a!b");
  const h = astmField(message.records[0], 2);
  assert.equal(h.raw, "$%?");
  assert.deepEqual(h.repetitions, [["$%?"]]);
});
test("escape expansion preserves unknown vendor escapes and handles Atellica odd final hex nibble only explicitly", () => {
  assert.equal(decodeAstmEscapes("&F&&S&&R&&E&"), "|^\\&");
  assert.throws(() => decodeAstmEscapes("&XABC&"), /format/);
  assert.deepEqual(
    [
      ...astmTextBytes(
        decodeAstmEscapes("&XABC&", undefined, { oddHex: "last-nibble" }),
      ),
    ],
    [171, 12],
  );
  assert.equal(decodeAstmEscapes("&ZA^B&"), "&ZA^B&");
  assert.throws(
    () => decodeAstmEscapes("&ZA&", undefined, { unknown: "reject" }),
    /format/,
  );
  assert.throws(() => decodeAstmEscapes("&broken"), /format/);
});
test("one-byte native text never uses Windows1252/UTF8 replacement or lossy Unicode truncation", () => {
  const b = Uint8Array.from({ length: 256 }, (_, i) => i);
  assert.deepEqual(astmTextBytes(astmByteText(b)), b);
  assert.equal(astmByteText(Uint8Array.of(128)).charCodeAt(0), 128);
  assert.throws(() => astmTextBytes("🧪"), /input/);
});
test("missing H/L, nested headers, unbalanced escapes and record/message/field budgets fail visibly", () => {
  for (const text of [
    "P|1\rL|1\r",
    "H|\\^&\rP|1\r",
    "H|\\^&\rH|\\^&\rL|1\r",
    "H|\\^&\rP|1|&bad\rL|1\r",
  ])
    assert.throws(() => parseAstmMessage(astmTextBytes(text)), /format/);
  assert.throws(
    () => parseAstmMessage(Uint8Array.of(...bytes, ...bytes)),
    /format/,
  );
  assert.throws(
    () =>
      parseAstmMessage(
        astmTextBytes("H|\\^&\rP|1|" + "A".repeat(30) + "\rL|1\r"),
        { maxRecordBytes: 16, maxMessageBytes: 64 },
      ),
    /capacity/,
  );
  assert.throws(
    () =>
      parseAstmMessage(bytes, { maxRecordBytes: 128, maxMessageBytes: 128 }),
    /capacity/,
  );
  assert.throws(() => parseAstmMessage(bytes, { maxRecords: 2 }), /capacity/);
  const d = createAstmMessageDecoder();
  d.feed(bytes, () => {});
  d.close();
  assert.equal(d.stats().pendingMessageBytes, 0);
  assert.throws(() => d.feed(bytes, () => {}), /closed/);
});
test("passive stream never writes, validates ENQ/sequence and does not prefetch after a frame", async () => {
  const p = new AstmTestPort(capture),
    c = await connectAstmStream(astmOptions(p));
  assert.equal(p.reads, 0);
  const a = await c.readFrame();
  assert.equal(a.frame.sequence, 1);
  assert.equal(a.receivedTimeMs, 123);
  assert.equal(p.writes.length, 0);
  assert.equal(p.reads, 1);
  await tick();
  assert.equal(p.reads, 1);
  await c.readFrame();
  assert.equal(p.reads, 1);
  const close = await c.close();
  assert.equal(close.forced, false);
  assert.ok(close.partialBytes > 0);
  assert.equal(close.nativeAcquisitionStopped, false);
});
test("receiver policy rejects without advancing, retries are accepted and exact duplicates skip policy", async () => {
  const first = frames[0],
    second = frames[1],
    p = new AstmTestPort(
      Uint8Array.of(5, ...first, ...first, ...first, ...second),
    );
  let calls = 0;
  const journal = [];
  const c = await connectAstmStream(
    astmOptions(p, {
      mode: "receiver",
      acceptFrame: () => ++calls > 1,
      onProtocol: (e) => {
        journal.push(e);
        if (e.kind === "frame") e.raw.fill(0);
      },
    }),
  );
  const one = await c.readFrame();
  assert.equal(one.frame.sequence, 1);
  assert.equal(calls, 2);
  const two = await c.readFrame();
  assert.equal(two.frame.sequence, 2);
  assert.equal(calls, 3);
  assert.deepEqual(
    p.writes.map((b) => b[0]),
    [6, 21, 6, 6, 6],
  );
  assert.equal(c.stats().link.duplicateFrames, 1);
  assert.equal(c.stats().policyRejections, 1);
  assert.equal(journal.length, 5);
  await c.close();
});
test("frame acceptance and journal complete before ACK; an aborted sink cannot ACK late", async () => {
  const p = new AstmTestPort(Uint8Array.of(5, ...frames[0]));
  let release;
  const accepted = new Promise((r) => (release = r)),
    c = await connectAstmStream(
      astmOptions(p, {
        mode: "receiver",
        acceptFrame: () => accepted,
        closeTimeoutMs: 5,
      }),
    ),
    read = c.readFrame(),
    rejected = assert.rejects(read, /closed/);
  await tick();
  assert.deepEqual(
    p.writes.map((b) => b[0]),
    [6],
  );
  const report = await c.close();
  assert.equal(report.forced, true);
  await rejected;
  release(true);
  await tick();
  assert.deepEqual(
    p.writes.map((b) => b[0]),
    [6],
  );
});
test("exclusive port/read, total deadlines, external abort and late-open cleanup are bounded", async () => {
  const p = new AstmTestPort(),
    abort = new AbortController(),
    c = await connectAstmStream(astmOptions(p, { signal: abort.signal })),
    read = c.readFrame(),
    rejected = assert.rejects(read, /aborted/);
  await assert.rejects(c.readFrame(), /busy/);
  await assert.rejects(connectAstmStream(astmOptions(p)), /ownership/);
  assert.equal(p.closes, 0);
  abort.abort();
  await rejected;
  assert.equal(p.closed, true);
  const q = new AstmTestPort(),
    d = await connectAstmStream(astmOptions(q, { timeoutMs: 5 }));
  await assert.rejects(d.readFrame(), /deadline/);
  assert.equal(q.closed, true);
  let release;
  const late = new AstmTestPort();
  await assert.rejects(
    connectAstmStream(
      astmOptions(late, {
        timeoutMs: 5,
        openPort: () => new Promise((r) => (release = r)),
      }),
    ),
    /deadline/,
  );
  release(late);
  await tick();
  assert.equal(late.closed, true);
});
test("unsettled close quarantines the object even after a late transport completion", async () => {
  const p = new AstmTestPort();
  let release;
  p.read = () => new Promise((r) => (release = r));
  p.close = async () => {
    p.closed = true;
    return { forced: false };
  };
  const c = await connectAstmStream(astmOptions(p, { closeTimeoutMs: 5 })),
    read = c.readFrame(),
    rejected = assert.rejects(read, /closed/);
  await tick();
  assert.equal((await c.close()).forced, true);
  await rejected;
  release({ bytes: capture, receivedTimeMs: 1 });
  await tick();
  p.closed = false;
  await assert.rejects(connectAstmStream(astmOptions(p)), /ownership/);
});
test("host chunk, shared memory, rejected-event and policy type bounds close the owned stream", async () => {
  for (const part of [
    { bytes: new Uint8Array(), receivedTimeMs: 1 },
    { bytes: new Uint8Array(65537), receivedTimeMs: 1 },
    { bytes: new Uint8Array(new SharedArrayBuffer(8)), receivedTimeMs: 1 },
    { bytes: capture, receivedTimeMs: NaN },
  ]) {
    const p = new AstmTestPort();
    p.read = async () => part;
    const c = await connectAstmStream(astmOptions(p));
    await assert.rejects(c.readFrame(), /capacity/);
    assert.equal(p.closed, true);
  }
  const p = new AstmTestPort(Uint8Array.of(5, 9, 9, 9)),
    c = await connectAstmStream(astmOptions(p, { maxRejectedEvents: 2 }));
  await assert.rejects(c.readFrame(), /format/);
  assert.equal(p.closed, true);
  const q = new AstmTestPort(Uint8Array.of(5, ...frames[0])),
    d = await connectAstmStream(
      astmOptions(q, { mode: "receiver", acceptFrame: () => "yes" }),
    );
  await assert.rejects(d.readFrame(), /input/);
  assert.deepEqual(
    q.writes.map((b) => b[0]),
    [6],
  );
});
test("hot immediate transport controls yield so external abort can stop a demanded read", async () => {
  const p = new AstmTestPort();
  p.read = async () => {
    p.reads++;
    return { bytes: Uint8Array.of(6), receivedTimeMs: 1 };
  };
  const abort = new AbortController(),
    c = await connectAstmStream(astmOptions(p, { signal: abort.signal })),
    reading = c.readFrame(),
    rejected = assert.rejects(reading, /aborted/);
  setTimeout(() => abort.abort(), 0);
  await rejected;
  assert.ok(p.reads <= 256);
  assert.equal(p.closed, true);
});
test("caller-supplied control events cannot spoof a mismatched raw byte", () => {
  const r = createAstmReceiver();
  assert.throws(
    () =>
      r.receive({ kind: "control", name: "enquiry", raw: Uint8Array.of(4) }),
    /input/,
  );
  assert.equal(r.stats().active, false);
});
