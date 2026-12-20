import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHealthApi } from "../dist/api/index.js";
import {
  decodeNonin7500Line,
  createNonin7500Decoder,
  connectNonin7500,
  nonin7500Device,
  nonin7500Events,
  NoninError,
  connectNonin,
  decodeNoninPacket,
} from "../dist/local/nonin.js";
import { openSerialBytePort } from "../dist/local/serial-port.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
const fixture = JSON.parse(
  await readFile(
    new URL("./fixtures/nonin-7500-reference.json", import.meta.url),
    "utf8",
  ),
);
const encoder = new TextEncoder(),
  bytes = (s) => encoder.encode(s),
  text = (b) => new TextDecoder().decode(b),
  code = (c) => (e) => e instanceof NoninError && e.code === c;
const source = {
  targetUserId: "fixture-user",
  connectionId: "fixture-session",
  deviceId: "configured7500",
  transport: "serial",
};
class Port {
  ready = Promise.resolve();
  closed = false;
  reads = 0;
  closes = 0;
  queue = [];
  waiting;
  constructor(...parts) {
    this.queue = parts;
  }
  push(b) {
    if (this.waiting) {
      const w = this.waiting;
      this.waiting = undefined;
      w.resolve({ bytes: b, receivedTimeMs: 123 });
    } else this.queue.push(b);
  }
  read() {
    this.reads++;
    if (this.closed) return Promise.reject(new NoninError("closed"));
    if (this.queue.length)
      return Promise.resolve({
        bytes: this.queue.shift(),
        receivedTimeMs: 123,
      });
    return new Promise(
      (resolve, reject) => (this.waiting = { resolve, reject }),
    );
  }
  async close() {
    this.closed = true;
    this.closes++;
    this.waiting?.reject(new NoninError("closed"));
    this.waiting = undefined;
    return { forced: false };
  }
}
const options = (p, extra = {}) => ({
  source,
  model: "7500",
  openPort: () => p,
  timeoutMs: 250,
  closeTimeoutMs: 20,
  ...extra,
});
test("both selected models match independent ASCII vectors without OEM missing-sentinel/quality assumptions", () => {
  for (const f of fixture.readings) {
    const r = decodeNonin7500Line(f.model, bytes(f.line));
    assert.equal(r.kind, "reading");
    assert.equal(r.model, f.model);
    assert.equal(r.eventMarker, f.eventMarker);
    assert.equal(text(r.raw), f.line);
    for (const key of ["pulseRate", "oxygenSaturation"]) {
      for (const [k, v] of Object.entries(f[key])) assert.equal(r[key][k], v);
      assert.equal(r[key].validity, "not-transmitted");
      assert.equal(
        r[key].interpretation,
        f[key].value === undefined ? "uninterpreted-token" : "numeric",
      );
      assert.equal("missing" in r[key], false);
    }
  }
});
test("all decimal0..999 words remain intact, with display bounds distinct from physiological validity", () => {
  for (let n = 0; n <= 999; n++) {
    const s = String(n).padStart(3, "0"),
      r = decodeNonin7500Line("7500FO", bytes(`SPO2=${s} HR=${s}\r\n`));
    assert.equal(r.pulseRate.value, n);
    assert.equal(r.oxygenSaturation.value, n);
    assert.equal(r.pulseRate.inDocumentedRange, n >= 18 && n <= 321);
    assert.equal(r.oxygenSaturation.inDocumentedRange, n <= 100);
  }
});
test("headers and blank lines remain raw text with no invented device ID or UTC calendar", () => {
  for (const h of fixture.headers) {
    const r = decodeNonin7500Line("7500FO", bytes(h));
    assert.equal(r.kind, "text");
    assert.equal(r.text, h.slice(0, -2));
    assert.equal("pulseRate" in r, false);
    assert.equal("timestamp" in r, false);
  }
});
test("every split and byte fragmentation preserve exact consumed-byte pause/resume and counts", () => {
  const raw = bytes(
    fixture.headers[0] + fixture.readings[0].line + fixture.readings[1].line,
  );
  for (let i = 0; i <= raw.length; i++) {
    const d = createNonin7500Decoder("7500"),
      out = [];
    d.feed(raw.subarray(0, i), (v) => out.push(v));
    d.feed(raw.subarray(i), (v) => out.push(v));
    assert.equal(out.length, 3);
    assert.equal(out[2].eventMarker, true);
    assert.deepEqual(d.stats(), {
      receivedBytes: raw.length,
      acceptedPackets: 3,
      acceptedLines: 3,
      readingLines: 2,
      textLines: 1,
      framingErrors: 0,
      checksumErrors: 0,
      discardedBytes: 0,
      discardedPackets: 0,
      pendingBytes: 0,
    });
  }
  const d = createNonin7500Decoder("7500"),
    out = [];
  const used = d.feed(raw, (v) => {
    out.push(v);
    return false;
  });
  assert.equal(used, bytes(fixture.headers[0]).length);
  for (const b of raw.subarray(used))
    d.feed(Uint8Array.of(b), (v) => out.push(v));
  assert.equal(out.length, 3);
});
test("restricted ASCII/framing and malformed reading fields reject while unknown short native tokens are raw-only", () => {
  for (const line of [
    "SPO2=099 HR=072\n",
    "SPO2=099\rX\r\n",
    "SPO2=099 HR=072 extra\r\n",
    "SPO2=099 HR=1234\r\n",
    "SPO2=099 RR=072\r\n",
    "SPO2=099 HR=072 **\r\n",
    "SPO2=099 HR=0=2\r\n",
    "SPO2=099 HR=0 2\r\n",
  ])
    assert.throws(
      () => decodeNonin7500Line("7500", bytes(line)),
      code("format"),
    );
  for (const b of [0, 12, 127, 128, 255]) {
    const d = createNonin7500Decoder("7500");
    assert.throws(() => d.feed(Uint8Array.of(b), () => {}), code("format"));
    assert.throws(() => d.feed(bytes("x\r\n"), () => {}), code("format"));
  }
  assert.equal(
    decodeNonin7500Line("7500", bytes("SPO2=nan HR=---\r\n")).oxygenSaturation
      .value,
    undefined,
  );
});
test("line/chunk/shared-memory/model limits and callback reentrancy are bounded", () => {
  assert.throws(
    () => createNonin7500Decoder("7500", { maxLineBytes: 31 }),
    code("input"),
  );
  assert.throws(() => createNonin7500Decoder("9560"), code("input"));
  const d = createNonin7500Decoder("7500", { maxLineBytes: 32 });
  assert.equal(
    d.feed(bytes("x".repeat(30) + "\r\n"), () => {}),
    32,
  );
  assert.throws(
    () => d.feed(bytes("x".repeat(31) + "\r\n"), () => {}),
    code("capacity"),
  );
  assert.throws(
    () =>
      createNonin7500Decoder("7500").feed(
        new Uint8Array(new SharedArrayBuffer(16)),
        () => {},
      ),
    code("input"),
  );
  const r = createNonin7500Decoder("7500");
  r.feed(bytes("header\r\n"), () => {
    assert.throws(() => r.feed(bytes("x\r\n"), () => {}), code("busy"));
  });
  assert.throws(
    () =>
      createNonin7500Decoder("7500").feed(new Uint8Array(1048577), () => {}),
    code("capacity"),
  );
});
test("Buffer raw packets and shared owner remainders are independent snapshots for ASCII and OEM routes", async () => {
  const b = Buffer.from(fixture.readings[0].line),
    line = decodeNonin7500Line("7500", b);
  b.fill(0);
  assert.equal(text(line.raw), fixture.readings[0].line);
  const raw = Buffer.from(fixture.readings[0].line.repeat(2)),
    p = new Port(raw),
    c = await connectNonin7500(options(p));
  await c.read();
  raw.fill(0);
  assert.equal((await c.read()).packet.pulseRate.value, 72);
  await c.close();
  const native = Buffer.from([128, 75, 99]),
    packet = decodeNoninPacket(1, native);
  native.fill(0);
  assert.deepEqual([...packet.raw], [128, 75, 99]);
});
test("new and existing Nonin wire routes share one exclusive physical-port lease", async () => {
  const p = new Port(),
    c = await connectNonin({ ...options(p), format: 1 });
  await assert.rejects(connectNonin7500(options(p)), code("ownership"));
  assert.equal(p.closed, false);
  assert.equal(p.closes, 0);
  await c.close();
  const q = new Port(),
    d = await connectNonin7500(options(q));
  await assert.rejects(
    connectNonin({ ...options(q), format: 7 }),
    code("ownership"),
  );
  assert.equal(q.closed, false);
  await d.close();
});
test("common getters skip raw header lines, retain unknown tokens and use canonical marker events", async () => {
  const p = new Port(
    bytes(
      fixture.headers[0] +
        fixture.readings[0].line +
        "SPO2=--- HR=???\r\n" +
        fixture.readings[1].line,
    ),
  );
  const pulse = createHealthApi({
    p: nonin7500Device("7500FO", options(p)),
  }).device("p");
  await pulse.start({});
  try {
    const hr = await pulse.getHeartRate();
    assert.equal(hr.data.heartRate.value, 72);
    assert.equal(hr.raw.packet.model, "7500FO");
    assert.equal(hr.raw.receivedPacketIndex, 1);
    const spo2 = await pulse.getOxygenSaturation();
    assert.equal(spo2.data.oxygenSaturation.value, undefined);
    assert.equal(spo2.data.oxygenSaturation.token, "---");
    const event = await pulse.getEvents();
    assert.equal(event.data.events[0].clock.kind, "sample");
    assert.equal(event.data.events[0].clock.index, 3);
    assert.equal(event.raw.packet.eventMarker, true);
    assert.ok(!pulse.capabilities().read.includes("ppg"));
    assert.deepEqual(decodeHealthWire(encodeHealthWire(event.raw)), event.raw);
  } finally {
    await pulse.disconnect();
  }
});
test("selected participant/model/port are host-pinned before native opening and input mutation cannot retarget setup", async () => {
  let opens = 0;
  const p = new Port(),
    input = {
      ...options(p),
      source: { ...source },
      openPort: () => {
        opens++;
        return p;
      },
    },
    definition = nonin7500Device("7500", input);
  input.source.targetUserId = "other";
  input.openPort = () => {
    throw Error("mutated");
  };
  const pulse = createHealthApi({ p: definition }).device("p");
  await assert.rejects(
    pulse.start({ source: { ...source, targetUserId: "other" } }),
    (e) => e.result?.code === "ownership",
  );
  assert.equal(opens, 0);
  await pulse.start({});
  assert.equal(opens, 1);
  await pulse.disconnect();
});
test("one demand-driven reader, complete-line deadlines, cancellation and close evidence use the shared lifecycle", async () => {
  const p = new Port(bytes("SPO2=09")),
    c = await connectNonin7500(options(p, { timeoutMs: 30 })),
    pending = c.read();
  await assert.rejects(c.read(), code("busy"));
  await assert.rejects(pending, code("deadline"));
  assert.equal(p.closed, true);
  const report = await c.close();
  assert.equal(report.partialBytes, 7);
  assert.equal(report.nativeAcquisitionStopped, false);
  const q = new Port(),
    signal = new AbortController(),
    d = await connectNonin7500(options(q, { signal: signal.signal })),
    waiting = d.read();
  signal.abort();
  await assert.rejects(waiting, code("aborted"));
  assert.equal((await d.close()).forced, false);
});
test("transport corruption/oversized chunks close explicitly and forced cleanup quarantines the selected port", async () => {
  const p = new Port(bytes("SPO2=099 HR=072\n")),
    c = await connectNonin7500(options(p));
  await assert.rejects(c.read(), code("format"));
  assert.equal(p.closed, true);
  const q = new Port();
  q.close = async () => {
    q.closed = true;
    return { forced: true };
  };
  const d = await connectNonin7500(options(q));
  assert.equal((await d.close()).forced, true);
  q.closed = false;
  await assert.rejects(connectNonin7500(options(q)), code("ownership"));
  const huge = new Port(new Uint8Array(33)),
    e = await connectNonin7500(options(huge, { maxChunkBytes: 32 }));
  await assert.rejects(e.read(), code("capacity"));
});
test("authorized Web Serial stream uses8 data bits and2 stop bits without device writes", async () => {
  let opened,
    writes = 0,
    cancelled = false;
  const native = {
    readable: null,
    writable: null,
    async open(o) {
      opened = o;
      this.readable = new ReadableStream({
        start(controller) {
          controller.enqueue(bytes(fixture.readings[0].line));
        },
        cancel() {
          cancelled = true;
        },
      });
      this.writable = new WritableStream({
        write() {
          writes++;
        },
      });
    },
    async close() {
      this.readable = null;
      this.writable = null;
    },
  };
  const c = await connectNonin7500({
    ...options(),
    openPort: (signal) =>
      openSerialBytePort(native, {
        baudRate: 9600,
        dataBits: 8,
        stopBits: 2,
        parity: "none",
        flowControl: "none",
        signal,
      }),
  });
  const r = await c.read();
  assert.equal(r.packet.pulseRate.value, 72);
  assert.equal(opened.stopBits, 2);
  assert.equal(opened.baudRate, 9600);
  assert.equal((await c.close()).forced, false);
  assert.equal(writes, 0);
  assert.equal(cancelled, true);
});
