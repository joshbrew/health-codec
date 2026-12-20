import { test } from "node:test";
import assert from "node:assert/strict";
import { createHealthApi, consumeHealthStream } from "../dist/api/index.js";
import {
  openMindrayAseriesSerialFeed as open,
  mindrayAseriesSerialDevice,
  encodeMindrayAseriesSerial,
  MindrayAseriesError,
} from "../dist/clinical/mindray-a-series.js";
import { connectNonin } from "../dist/local/nonin.js";
import { BytePortError } from "../dist/local/ports.js";
import { openSerialBytePort } from "../dist/local/serial-port.js";
const profile = "a-series-dsp-03.03.00",
  source = () => ({
    targetUserId: "synthetic-owner",
    connectionId: "serial-one",
    deviceId: "anesthesia",
    transport: "serial",
  });
const options = () => ({
  profile,
  mode: "passive-authorized-serial",
  source: source(),
  timeoutMs: 200,
  closeTimeoutMs: 30,
});
const frame = (text = "OPTIMIZED|opaque\r") =>
  encodeMindrayAseriesSerial(new TextEncoder().encode(text), { profile });
const concat = (...parts) =>
  Uint8Array.from(parts.flatMap((p) => Array.from(p)));
function port(chunks = [], extra = {}) {
  let reads = 0,
    closes = 0,
    writes = 0,
    closed = false,
    rejectRead;
  const p = {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    set closed(v) {
      closed = v;
    },
    read() {
      reads++;
      if (chunks.length)
        return Promise.resolve({
          bytes: chunks.shift(),
          receivedTimeMs: reads * 10,
        });
      return new Promise((_, reject) => (rejectRead = reject));
    },
    async close() {
      closes++;
      closed = true;
      rejectRead?.(new BytePortError("closed"));
      return { forced: false };
    },
    async write() {
      writes++;
    },
    ...extra,
  };
  return {
    p,
    get reads() {
      return reads;
    },
    get closes() {
      return closes;
    },
    get writes() {
      return writes;
    },
  };
}
const failure = async (promise, code) =>
  assert.rejects(
    promise,
    (e) => e instanceof MindrayAseriesError && e.code === code,
  );
test("serial feed preserves verified wire/payload views,source identity and host receipt without writes", async () => {
  const wire = frame(),
    native = port([wire.raw]),
    input = options();
  const c = await open({ ...input, openPort: () => native.p });
  input.source.targetUserId = "changed";
  const r = await c.read();
  assert.equal(r.done, false);
  assert.equal(r.report.kind, "serial");
  assert.deepEqual(r.report.frame.raw, wire.raw);
  assert.equal(r.report.frame, r.native.frame);
  assert.equal(r.report.frame.raw.buffer, r.report.frame.payload.buffer);
  assert.equal(r.native.receivedTimeMs, 10);
  assert.equal(r.native.source.targetUserId, "synthetic-owner");
  assert.equal(c.api.port(), native.p);
  assert.equal(native.writes, 0);
  const receipt = await c.close();
  assert.equal(receipt.nativeAcquisitionStopped, false);
  assert.equal(c.api.lastCloseResult, receipt);
  assert.equal(c.stats().capacityBytes, 0);
});
test("every frame split including FS/CR splits gives exactly one verified frame", async () => {
  const wire = frame().raw;
  for (let split = 1; split < wire.length; split++) {
    const native = port([wire.slice(0, split), wire.slice(split)]),
      c = await open({ ...options(), openPort: () => native.p });
    assert.deepEqual((await c.read()).report.frame.raw, wire);
    assert.equal(native.reads, 2);
    await c.close();
  }
});
test("coalesced frames stay in the byte owner with no successor CRC decode or additional port read", async () => {
  const good = frame(),
    bad = frame("second").raw.slice();
  bad[2] ^= 1;
  const native = port([concat(good.raw, bad)]),
    c = await open({ ...options(), openPort: () => native.p });
  assert.deepEqual((await c.read()).report.frame.raw, good.raw);
  assert.equal(native.reads, 1);
  assert.equal(c.stats().failed, false);
  await failure(c.read(), "checksum");
  assert.equal(native.reads, 1);
  assert.equal(c.closed, true);
  assert.equal((await c.close()).forced, false);
});
test("one-byte source chunks do not create extra frame queues", async () => {
  const wire = frame().raw,
    native = port(Array.from(wire, (b) => Uint8Array.of(b))),
    c = await open({ ...options(), openPort: () => native.p });
  assert.deepEqual((await c.read()).report.frame.raw, wire);
  assert.equal(native.reads, wire.length);
  assert.equal(c.stats().pendingBytes, 0);
  await c.close();
});
test("common serial device advertises events only and retains concrete port/close access", async () => {
  const native = port([frame().raw]),
    d = await createHealthApi({ feed: mindrayAseriesSerialDevice() }).start(
      "feed",
      { ...options(), openPort: () => native.p },
    );
  const r = await d.getEvents();
  assert.equal(r.status, "ok");
  assert.equal(r.data.events.report.kind, "serial");
  assert.equal(r.data.events, r.raw);
  assert.equal(d.api.connection().api.port(), native.p);
  assert.equal((await d.getPressure()).status, "unsupported");
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.portClosed, true);
  assert.equal(d.api.lastCloseResult.nativeAcquisitionStopped, false);
});
test("awaited callback stops without prefetch or disconnect and next consumer sees the next frame", async () => {
  const wire = frame(),
    native = port([concat(wire.raw, wire.raw)]),
    d = await createHealthApi({ feed: mindrayAseriesSerialDevice() }).start(
      "feed",
      { ...options(), openPort: () => native.p },
    );
  let release, entered;
  const hold = new Promise((r) => (release = r)),
    inside = new Promise((r) => (entered = r));
  const work = consumeHealthStream(d.stream("events"), async () => {
    entered();
    await hold;
    return false;
  });
  await inside;
  assert.equal(native.reads, 1);
  assert.equal((await d.getEvents()).code, "busy");
  release();
  await work;
  assert.equal(native.closes, 0);
  assert.equal((await d.getEvents()).raw.native.receivedPacketIndex, 1);
  assert.equal(native.reads, 1);
  await d.disconnect();
});
test("active read abort closes the native port and returns original cleanup evidence", async () => {
  const native = port(),
    abort = new AbortController(),
    c = await open({
      ...options(),
      signal: abort.signal,
      openPort: () => native.p,
    });
  const read = c.read();
  await Promise.resolve();
  abort.abort();
  await failure(read, "aborted");
  const result = await c.close();
  assert.equal(result.forced, false);
  assert.equal(result.portClosed, true);
  assert.equal(native.closes, 1);
});
test("idle cancellation releases parser buffers without requiring another read", async () => {
  const native = port([frame().raw]),
    signal = new AbortController(),
    c = await open({
      ...options(),
      signal: signal.signal,
      openPort: () => native.p,
    });
  await c.read();
  assert.ok(c.stats().capacityBytes > 0);
  signal.abort();
  assert.equal(c.closed, true);
  assert.equal(c.stats().capacityBytes, 0);
  assert.equal((await c.close()).forced, false);
  assert.equal(native.reads, 1);
});
test("whole-read timeout bounds a stream of immediate nonterminating tiny chunks", async () => {
  const native = port([], {
      read: async () => ({ bytes: Uint8Array.of(65), receivedTimeMs: 1 }),
    }),
    first = frame().raw.subarray(0, 1);
  let initial = true;
  const read = native.p.read;
  native.p.read = () =>
    initial
      ? ((initial = false),
        Promise.resolve({ bytes: first, receivedTimeMs: 1 }))
      : read();
  const c = await open({
    ...options(),
    timeoutMs: 15,
    openPort: () => native.p,
  });
  await failure(c.read(), "deadline");
  assert.equal(c.closed, true);
  assert.equal((await c.close()).forced, false);
});
test("a second integration cannot acquire the same byte port or close its current owner", async () => {
  const native = port([frame().raw]),
    c = await open({ ...options(), openPort: () => native.p });
  await assert.rejects(
    connectNonin({ format: 1, source: source(), openPort: () => native.p }),
    (e) => e.code === "ownership",
  );
  assert.equal(native.closes, 0);
  assert.equal((await c.read()).report.kind, "serial");
  await c.close();
});
test("unsettled native reads force cleanup and keep the port quarantined after late settlement", async () => {
  let settle;
  const native = port([], { read: () => new Promise((r) => (settle = r)) }),
    c = await open({
      ...options(),
      closeTimeoutMs: 10,
      openPort: () => native.p,
    });
  const reading = c.read();
  await Promise.resolve();
  await Promise.resolve();
  const result = await c.close();
  await failure(reading, "closed");
  assert.equal(result.forced, true);
  settle({ bytes: frame().raw, receivedTimeMs: 1 });
  await new Promise((r) => setTimeout(r, 1));
  native.p.closed = false;
  await failure(open({ ...options(), openPort: () => native.p }), "ownership");
  assert.equal(c.api.lastCloseResult, result);
});
test("failed native readiness retains the actual close report on the error and common factory", async () => {
  const native = port([], {
    ready: Promise.reject(new Error("synthetic readiness")),
  });
  const d = createHealthApi({ feed: mindrayAseriesSerialDevice() }).device(
    "feed",
  );
  const setup = await d.setup({ ...options(), openPort: () => native.p });
  assert.equal(setup.status, "source-error");
  assert.equal(d.api.lastCloseResult.forced, false);
  assert.equal(d.api.lastCloseResult.portClosed, true);
  await d.disconnect();
});
test("startup deadline keeps unsettled readiness quarantined and exposes forced receipt", async () => {
  let ready;
  const native = port([], { ready: new Promise((r) => (ready = r)) });
  let error;
  try {
    await open({
      ...options(),
      timeoutMs: 10,
      closeTimeoutMs: 10,
      openPort: () => native.p,
    });
  } catch (e) {
    error = e;
  }
  assert.equal(error.code, "deadline");
  assert.equal(error.closeResult.forced, true);
  ready();
  await new Promise((r) => setTimeout(r, 1));
  native.p.closed = false;
  await failure(open({ ...options(), openPort: () => native.p }), "ownership");
});
test("partial frame and unretired successor bytes are recorded before parser buffers are released", async () => {
  const wire = frame().raw,
    native = port([concat(wire, wire.subarray(0, 5))]),
    c = await open({ ...options(), openPort: () => native.p });
  await c.read();
  const result = await c.close();
  assert.equal(result.partialBytes, 5);
  assert.equal(result.forced, false);
  assert.equal(c.stats().capacityBytes, 0);
});
test("partial serial termination is an error,not a fabricated clean EOF", async () => {
  const native = port([frame().raw.subarray(0, 5)]);
  const original = native.p.read;
  native.p.read = () =>
    native.reads === 1
      ? Promise.reject(new BytePortError("closed"))
      : original();
  const c = await open({ ...options(), openPort: () => native.p });
  await failure(c.read(), "closed");
  assert.equal(c.api.lastCloseResult.partialBytes, 5);
});
test("oversized chunks,payload budgets,empty chunks and shared memory fail without truncation", async () => {
  for (const [chunks, extra, code] of [
    [[frame().raw], { maxChunkBytes: 2 }, "capacity"],
    [[frame().raw], { maxMessageBytes: 1 }, "capacity"],
    [[new Uint8Array()], {}, "capacity"],
    [[new Uint8Array(new SharedArrayBuffer(10))], {}, "capacity"],
  ]) {
    const native = port(chunks),
      c = await open({ ...options(), ...extra, openPort: () => native.p });
    await failure(c.read(), code);
    assert.equal(c.closed, true);
  }
});
test("options and attribution are inert and validated before port acquisition", async () => {
  let calls = 0;
  const openPort = () => {
    calls++;
    return port().p;
  };
  for (const change of [
    { mode: "auto" },
    { maxMessageBytes: 0 },
    {
      source: {
        ...source(),
        get targetUserId() {
          calls++;
          return "bad";
        },
      },
    },
    {
      get maxChunkBytes() {
        calls++;
        return 10;
      },
    },
    { unknown: true },
  ]) {
    const descriptors = {
      ...Object.getOwnPropertyDescriptors(options()),
      ...Object.getOwnPropertyDescriptors(change),
      openPort: { value: openPort, enumerable: true },
    };
    await failure(open(Object.defineProperties({}, descriptors)), "input");
  }
  assert.equal(calls, 0);
});
test("already-aborted setup never opens a port and retains conservative setup cleanup evidence", async () => {
  const abort = new AbortController();
  abort.abort();
  let opens = 0;
  let error;
  try {
    await open({
      ...options(),
      signal: abort.signal,
      openPort: () => {
        opens++;
        return port().p;
      },
    });
  } catch (e) {
    error = e;
  }
  assert.equal(opens, 0);
  assert.equal(error.code, "aborted");
  assert.equal(error.closeResult.forced, true);
});
test("authorized Web Serial adapter works without writes or modifying the explicit UART selection", async () => {
  const wire = frame().raw;
  let config,
    writes = 0,
    closed = 0;
  const native = {
    readable: null,
    writable: null,
    async open(selected) {
      config = selected;
      this.readable = new ReadableStream({
        start(c) {
          c.enqueue(wire);
        },
      });
      this.writable = new WritableStream({
        write() {
          writes++;
        },
      });
    },
    async close() {
      closed++;
      this.readable = null;
      this.writable = null;
    },
  };
  const c = await open({
    ...options(),
    openPort: (signal) =>
      openSerialBytePort(native, { baudRate: 57600, signal }),
  });
  assert.equal((await c.read()).report.kind, "serial");
  assert.equal(config.baudRate, 57600);
  assert.equal(writes, 0);
  assert.equal((await c.close()).forced, false);
  assert.equal(closed, 1);
});
