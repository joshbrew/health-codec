import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  decodeNoninPacket,
  createNoninDecoder,
  connectNonin,
  noninDevice,
  NoninError,
} from "../dist/local/nonin.js";
import { createHealthApi } from "../dist/api/index.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
import { openSerialBytePort } from "../dist/local/serial-port.js";
const fixture = JSON.parse(
  await readFile(
    new URL("./fixtures/nonin-reference.json", import.meta.url),
    "utf8",
  ),
);
const raw = (f) =>
  Uint8Array.from(fixture.packets.find((p) => p.format === f).raw);
const source = {
  targetUserId: "fixture-user",
  connectionId: "nonin-fixture",
  deviceId: "explicit-oem3",
  transport: "serial",
};
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
function checksum(b, frame = 0) {
  const p = frame * 5;
  b[p + 4] = (b[p] + b[p + 1] + b[p + 2] + b[p + 3]) & 255;
  return b;
}
function floating(b, frame, value) {
  b[frame * 5 + 3] = value;
  return checksum(b, frame);
}
class Port {
  ready = Promise.resolve();
  closed = false;
  reads = 0;
  closes = 0;
  queue = [];
  pending;
  constructor(...parts) {
    this.queue = parts;
  }
  push(bytes) {
    const part = { bytes, receivedTimeMs: 123 };
    if (this.pending) {
      const p = this.pending;
      this.pending = undefined;
      p.resolve(part);
    } else this.queue.push(bytes);
  }
  read() {
    this.reads++;
    if (this.closed) return Promise.reject(new NoninError("closed"));
    if (this.queue.length)
      return Promise.resolve({
        bytes: this.queue.shift(),
        receivedTimeMs: 123,
      });
    return new Promise((resolve, reject) => {
      this.pending = { resolve, reject };
    });
  }
  async close() {
    this.closes++;
    this.closed = true;
    this.pending?.reject(new NoninError("closed"));
    this.pending = undefined;
    return { forced: false };
  }
}
const opts = (port, extra = {}) => ({
  format: 7,
  source,
  openPort: () => port,
  timeoutMs: 1000,
  closeTimeoutMs: 30,
  ...extra,
});

for (const f of [1, 2, 7]) {
  test(`mode${f}: independent Python vectors retain all native bytes and distinct averages`, () => {
    const b = raw(f),
      p = decodeNoninPacket(f, b),
      expected = fixture.packets.find((p) => p.format === f);
    assert.deepEqual(p.raw, b);
    assert.notEqual(p.raw, b);
    assert.deepEqual(
      Object.values(p.pulseRate).map((p) => p.value),
      expected.pulse,
    );
    assert.deepEqual(
      Object.values(p.oxygenSaturation).map((p) => p.value),
      expected.saturation,
    );
    if (f !== 1) {
      assert.deepEqual([...p.ppg.samples], expected.samples);
      assert.deepEqual([...p.floating], expected.floating);
      assert.deepEqual(
        p.statuses.map((s) => s.byte),
        expected.statuses,
      );
      assert.equal(p.firmwareRevision, 50);
      assert.equal(p.ppg.nominalSampleRateHz, 75);
      assert.equal(p.pulseRate.display4.missing, true);
      assert.equal(p.oxygenSaturation.beatToBeat.missing, true);
      assert.equal("battery" in p, false);
      assert.equal("timer" in p, false);
      assert.equal("sampleTimeMs" in p, false);
    } else assert.equal("ppg" in p, false);
    b.fill(0);
    assert.deepEqual([...p.raw], expected.raw);
  });
  test(`mode${f}: every input split, byte fragmentation and exact callback backpressure`, () => {
    const b = raw(f);
    for (let split = 0; split <= b.length; split++) {
      const d = createNoninDecoder(f),
        out = [];
      d.feed(b.subarray(0, split), (p) => {
        out.push(p);
      });
      d.feed(b.subarray(split), (p) => {
        out.push(p);
      });
      assert.equal(out.length, 1);
      assert.deepEqual(out[0].raw, b);
      assert.equal(d.stats().pendingBytes, 0);
    }
    const d = createNoninDecoder(f),
      out = [];
    for (const byte of b)
      d.feed(Uint8Array.of(byte), (p) => {
        out.push(p);
      });
    assert.equal(out.length, 1);
    const both = Uint8Array.of(...b, ...b),
      other = createNoninDecoder(f);
    assert.equal(
      other.feed(both, () => false),
      b.length,
    );
    assert.equal(other.stats().receivedBytes, b.length);
    other.feed(both.subarray(b.length), () => {});
    assert.equal(other.stats().acceptedPackets, 2);
  });
  test(`mode${f}: all 512 nine-bit pulse values and missing sentinel stay exact`, () => {
    for (let value = 0; value < 512; value++) {
      const b = raw(f);
      if (f === 1) {
        b[0] = (b[0] & 252) | (value >> 7);
        b[1] = value & 127;
      } else {
        floating(b, 0, 252 | (value >> 7));
        floating(b, 1, 128 | (value & 127));
      }
      const p = decodeNoninPacket(f, b).pulseRate.standard4;
      assert.equal(p.value, value);
      assert.equal(p.missing, value === 511);
      assert.equal(p.inDocumentedRange, value >= 18 && value <= 321);
    }
  });
  test(`mode${f}: all 128 saturation words preserve invalid/missing rather than clamp`, () => {
    for (let value = 0; value < 128; value++) {
      const b = raw(f);
      if (f === 1) b[2] = value;
      else floating(b, 2, 128 | value);
      const p = decodeNoninPacket(f, b).oxygenSaturation.standard4;
      assert.equal(p.value, value);
      assert.equal(p.missing, value === 127);
      assert.equal(p.inDocumentedRange, value <= 100);
    }
  });
}
for (const f of [2, 7]) {
  test(`mode${f}: all status combinations and native perfusion semantics`, () => {
    for (let n = 128; n < 256; n++) {
      const b = raw(f);
      b[f === 2 ? 1 : 0] = n | 1;
      checksum(b);
      const s = decodeNoninPacket(f, b).statuses[0];
      assert.equal(s.sensorDisconnect, !!(n & 64));
      assert.equal(s.artifact, !!(n & 32));
      assert.equal(s.outOfTrack, !!(n & 16));
      assert.equal(s.sensorAlarm, !!(n & 8));
      assert.equal(
        s.perfusion,
        ["unspecified", "green", "red", "yellow"][(n >> 1) & 3],
      );
      assert.equal(s.sync, true);
    }
  });
  test(`mode${f}: every single-bit corruption fails full packet verification`, () => {
    const b = raw(f);
    for (let at = 0; at < 125; at++)
      for (let bit = 0; bit < 8; bit++) {
        const bad = b.slice();
        bad[at] ^= 1 << bit;
        assert.throws(() => decodeNoninPacket(f, bad), /checksum|format/);
      }
    const bad = b.slice();
    bad[5 + (f === 2 ? 1 : 0)] |= 1;
    checksum(bad, 1);
    assert.throws(() => decodeNoninPacket(f, bad), /format/);
  });
  test(`mode${f}: mid-packet join and every dropped-byte recovery discard whole corrupt packets`, () => {
    const b = raw(f);
    for (let offset = 1; offset < 125; offset++) {
      const d = createNoninDecoder(f, { corruption: "resync" }),
        out = [];
      const input = Uint8Array.of(...b.subarray(offset), ...b, ...b);
      d.feed(input, (p) => {
        out.push(p);
      });
      assert.equal(out.length, 2);
      assert.equal(d.stats().pendingBytes, 0);
      assert.equal(d.stats().discardedBytes, 125 - offset);
    }
    for (let at = 0; at < 125; at++) {
      const damaged = Uint8Array.of(
          ...b.subarray(0, at),
          ...b.subarray(at + 1),
        ),
        input = Uint8Array.of(...b, ...damaged, ...b),
        d = createNoninDecoder(f, { corruption: "resync" }),
        out = [];
      d.feed(input, (p) => {
        out.push(p);
      });
      assert.equal(out.length, 2);
      assert.ok(d.stats().checksumErrors + d.stats().framingErrors >= 1);
      assert.equal(
        d.stats().receivedBytes,
        d.stats().acceptedPackets * 125 +
          d.stats().discardedBytes +
          d.stats().pendingBytes,
      );
    }
  });
  test(`mode${f}: incomplete packet is never emitted; fail mode is terminal after sync`, () => {
    const d = createNoninDecoder(f),
      b = raw(f);
    let count = 0;
    d.feed(b.subarray(0, 124), () => {
      count++;
    });
    assert.equal(count, 0);
    assert.equal(d.stats().pendingBytes, 124);
    const bad = b.slice();
    bad[14] ^= 1;
    const failure = createNoninDecoder(f);
    assert.throws(() => failure.feed(bad, () => {}), /checksum/);
    assert.throws(() => failure.feed(b, () => {}), /checksum/);
    const nonSync = b.subarray(5, 10);
    const phase = createNoninDecoder(f);
    phase.feed(b, () => {});
    assert.throws(() => phase.feed(nonSync, () => {}), /format/);
  });
}
test("mode7 full unsigned16 pleth and mode2 full compressed8 words never change scale", () => {
  const b = raw(7);
  for (let n = 0; n < 65536; n++) {
    b[1] = n >>> 8;
    b[2] = n & 255;
    checksum(b);
    assert.equal(decodeNoninPacket(7, b).ppg.samples[0], n);
  }
  const c = raw(2);
  for (let n = 0; n < 256; n++) {
    c[2] = n;
    checksum(c);
    const p = decodeNoninPacket(2, c);
    assert.equal(p.ppg.samples[0], n);
    assert.equal(p.ppg.encoding, "vendor-compressed-8bit");
  }
});
test("format1 separate status map and framing have no checksum claim", () => {
  for (let n = 128; n < 256; n++) {
    const p = decodeNoninPacket(1, Uint8Array.of(n, 0, 99)),
      s = p.status;
    assert.equal(s.sensorDisconnect, !!(n & 64));
    assert.equal(s.outOfTrack, !!(n & 32));
    assert.equal(s.lowPerfusion, !!(n & 16));
    assert.equal(s.marginalPerfusion, !!(n & 8));
    assert.equal(s.artifact, !!(n & 4));
    assert.equal(p.integrity, "framing-only");
  }
  for (const b of [
    [0, 1, 2],
    [128, 128, 2],
    [128, 2, 128],
  ])
    assert.throws(() => decodeNoninPacket(1, Uint8Array.from(b)), /format/);
});
test("input/state bounds, shared-memory rejection and reentrant feeds are explicit", () => {
  assert.throws(() => createNoninDecoder(3), /input/);
  assert.throws(() => createNoninDecoder(7, { corruption: "maybe" }), /input/);
  assert.throws(() => decodeNoninPacket(7, new Uint8Array(124)), /format/);
  assert.throws(
    () => createNoninDecoder(7).feed(new Uint8Array(1048577), () => {}),
    /input/,
  );
  assert.throws(
    () => decodeNoninPacket(7, new Uint8Array(new SharedArrayBuffer(125))),
    /input/,
  );
  const d = createNoninDecoder(7);
  d.feed(raw(7), () => assert.throws(() => d.feed(raw(7), () => {}), /busy/));
  const junk = createNoninDecoder(7);
  junk.feed(new Uint8Array(1048576), () => {});
  assert.ok(junk.stats().pendingBytes < 5);
  assert.equal(
    junk.stats().discardedBytes + junk.stats().pendingBytes,
    1048576,
  );
});
test("connection leaves coalesced suffix bounded, tags host receipt and never prefetches", async () => {
  const p = new Port(Uint8Array.of(...raw(7), ...raw(7))),
    c = await connectNonin(opts(p));
  assert.equal(p.reads, 0);
  const a = await c.read();
  assert.equal(p.reads, 1);
  assert.equal(a.receivedPacketIndex, 0);
  assert.equal(a.receivedTimeMs, 123);
  assert.equal(a.clock, "host-receipt-no-device-clock");
  assert.equal(a.packet.format, 7);
  await tick();
  assert.equal(p.reads, 1);
  const b = await c.read();
  assert.equal(p.reads, 1);
  assert.equal(b.receivedPacketIndex, 1);
  assert.deepEqual(decodeHealthWire(encodeHealthWire(b)), b);
  const report = await c.close();
  assert.equal(report.forced, false);
  assert.equal(report.nativeAcquisitionStopped, false);
  assert.equal(report.partialBytes, 0);
  assert.equal(p.closes, 1);
  assert.equal(await c.close(), report);
});
test("closing reports native partial assembly plus unconsumed host bytes", async () => {
  const p = new Port(Uint8Array.of(...raw(7), ...raw(7).subarray(0, 17))),
    c = await connectNonin(opts(p));
  await c.read();
  assert.equal((await c.close()).partialBytes, 17);
  const q = new Port(raw(7).subarray(0, 17)),
    d = await connectNonin(opts(q)),
    pending = d.read();
  const rejected = assert.rejects(pending, /closed/);
  await tick();
  const r = await d.close();
  await rejected;
  assert.equal(r.partialBytes, 17);
  assert.equal(r.forced, false);
});
test("exclusive reader/port ownership, abort and late opening release only own resources", async () => {
  const p = new Port(),
    life = new AbortController(),
    c = await connectNonin(opts(p, { signal: life.signal })),
    read = c.read();
  const rejected = assert.rejects(read, /aborted/);
  await assert.rejects(c.read(), /busy/);
  await assert.rejects(connectNonin(opts(p)), /ownership/);
  assert.equal(p.closes, 0);
  life.abort();
  await rejected;
  assert.equal(p.closed, true);
  let release;
  const late = new Port();
  await assert.rejects(
    connectNonin(
      opts(late, {
        timeoutMs: 5,
        openPort: () => new Promise((resolve) => (release = resolve)),
      }),
    ),
    /deadline/,
  );
  release(late);
  await tick();
  assert.equal(late.closed, true);
  const aborted = new AbortController();
  aborted.abort();
  let opens = 0;
  await assert.rejects(
    connectNonin(
      opts(new Port(), {
        signal: aborted.signal,
        openPort: () => {
          opens++;
          return new Port();
        },
      }),
    ),
    /aborted/,
  );
  assert.equal(opens, 0);
});
test("deadline covers all fragments; hot immediate junk cannot starve abort timers", async () => {
  const p = new Port(),
    c = await connectNonin(opts(p, { timeoutMs: 10 }));
  await assert.rejects(c.read(), /deadline/);
  assert.equal(p.closed, true);
  let reads = 0;
  const hot = {
    ...new Port(),
    get closed() {
      return this.done ?? false;
    },
    read: async () => {
      reads++;
      return { bytes: Uint8Array.of(0), receivedTimeMs: 1 };
    },
    async close() {
      this.done = true;
      return { forced: false };
    },
  };
  const abort = new AbortController(),
    d = await connectNonin(
      opts(hot, { signal: abort.signal, timeoutMs: 1000 }),
    ),
    reading = d.read();
  const rejected = assert.rejects(reading, /aborted/);
  setTimeout(() => abort.abort(), 0);
  await rejected;
  assert.ok(reads <= 256);
});
test("forced or unsettled native close quarantines the object and does not hang caller", async () => {
  const p = new Port();
  p.close = async () => {
    p.closed = true;
    return { forced: true };
  };
  const c = await connectNonin(opts(p));
  assert.equal((await c.close()).forced, true);
  p.closed = false;
  await assert.rejects(connectNonin(opts(p)), /ownership/);
  const q = new Port();
  let release;
  q.read = () => new Promise((resolve) => (release = resolve));
  q.close = async () => {
    q.closed = true;
    return { forced: false };
  };
  const d = await connectNonin(opts(q, { closeTimeoutMs: 5 })),
    read = d.read();
  const rejected = assert.rejects(read, /closed/);
  await tick();
  assert.equal((await d.close()).forced, true);
  await rejected;
  release({ bytes: raw(7), receivedTimeMs: 1 });
  await tick();
  q.closed = false;
  await assert.rejects(connectNonin(opts(q)), /ownership/);
});
test("transport errors, empty/oversize/shared chunks and invalid receipt close explicitly", async () => {
  for (const part of [
    { bytes: new Uint8Array(0), receivedTimeMs: 1 },
    { bytes: new Uint8Array(65537), receivedTimeMs: 1 },
    { bytes: new Uint8Array(new SharedArrayBuffer(125)), receivedTimeMs: 1 },
    { bytes: raw(7), receivedTimeMs: NaN },
  ]) {
    const p = new Port();
    p.read = async () => part;
    const c = await connectNonin(opts(p));
    await assert.rejects(c.read(), /capacity/);
    assert.equal(p.closed, true);
  }
  const p = new Port();
  p.read = async () => {
    throw Error("private native detail");
  };
  const c = await connectNonin(opts(p));
  await assert.rejects(
    c.read(),
    (e) => e.code === "transport" && !e.message.includes("private"),
  );
  assert.equal(p.closed, true);
});
test("common handles keep mode-specific getters, native tools and one data/raw model", async () => {
  const p = new Port(Uint8Array.of(...raw(7), ...raw(7), ...raw(7))),
    api = createHealthApi({
      pulse: noninDevice(7, { source, openPort: () => p }),
    }),
    d = api.device("pulse");
  await d.start({});
  const h = await d.getHeartRate();
  assert.equal(h.status, "ok");
  assert.equal(h.data.heartRate.standard4.value, 130);
  assert.equal(h.data.heartRate.display4.missing, true);
  assert.equal(h.raw.packet.statuses.length, 25);
  const s = await d.getOxygenSaturation();
  assert.equal(s.data.oxygenSaturation.fast4.value, 97);
  const iterator = d.stream("ppg");
  const a = await iterator.next();
  assert.equal(a.value.data.ppg.samples.constructor, Uint16Array);
  await iterator.return();
  assert.equal(p.reads, 1);
  assert.equal(d.api.connection().closed, false);
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.forced, false);
  assert.equal("specific" in d, false);
  const one = noninDevice(1);
  assert.equal("getPpg" in one, false);
  assert.equal("ppg" in one.streams, false);
});
test("host-pinned identity, port and format cannot be replaced by setup", async () => {
  const p = new Port(),
    definition = noninDevice(7, { source, openPort: () => p }),
    context = {
      source: { handleId: "s", id: "nonin", transport: "serial" },
      signal: new AbortController().signal,
    };
  await assert.rejects(
    definition.setup({ source: { ...source, targetUserId: "other" } }, context),
    /ownership/,
  );
  const second = noninDevice(7, { source, openPort: () => p });
  await assert.rejects(
    second.setup({ openPort: () => new Port() }, context),
    /ownership/,
  );
  assert.equal(p.reads, 0);
  assert.equal(p.closes, 0);
});
test("authorized Web Serial port uses published 9600/8N1 and the independent parser", async () => {
  let settings, controller;
  const native = {
    readable: null,
    writable: null,
    async open(s) {
      settings = s;
      this.readable = new ReadableStream({
        start(c) {
          controller = c;
        },
        cancel() {},
      });
      this.writable = new WritableStream();
    },
    async close() {
      this.readable = null;
      this.writable = null;
    },
  };
  const c = await connectNonin(
    opts(null, {
      openPort: () => openSerialBytePort(native, { baudRate: 9600 }),
    }),
  );
  controller.enqueue(raw(7));
  assert.equal((await c.read()).packet.pulseRate.standard4.value, 130);
  assert.deepEqual(settings, {
    baudRate: 9600,
    dataBits: 8,
    stopBits: 1,
    parity: "none",
    flowControl: "none",
  });
  assert.equal((await c.close()).forced, false);
});
test("continuously arriving fragments cannot reset the whole-packet deadline", async () => {
  const p = new Port(),
    c = await connectNonin(opts(p, { timeoutMs: 15 })),
    b = raw(7);
  let offset = 0;
  const timer = setInterval(() => {
    p.push(b.subarray(offset, offset + 1));
    offset = (offset + 1) % b.length;
  }, 2);
  try {
    await assert.rejects(c.read(), /deadline/);
    assert.equal(p.closed, true);
    assert.ok(offset < 125);
  } finally {
    clearInterval(timer);
  }
});
test("readiness failure and native corruption close their owned ports without leaking upstream messages", async () => {
  const p = new Port();
  p.ready = Promise.reject(Error("private native initialization"));
  void p.ready.catch(() => {});
  await assert.rejects(
    connectNonin(opts(p)),
    (e) => e.code === "transport" && !e.message.includes("private"),
  );
  assert.equal(p.closed, true);
  const bad = raw(7);
  bad[14] ^= 1;
  const q = new Port(bad),
    c = await connectNonin(opts(q));
  await assert.rejects(c.read(), (e) => e.code === "checksum");
  assert.equal(q.closed, true);
  assert.ok((await c.close()).partialBytes > 0);
});
