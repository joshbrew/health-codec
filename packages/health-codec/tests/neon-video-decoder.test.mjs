import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  createNeonVideoDecoder,
  decodeNeonRtp,
  NeonError,
} from "../dist/local/neon.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
const f = JSON.parse(
  await readFile(
    new URL("./fixtures/neon/h264-pictures.json", import.meta.url),
    "utf8",
  ),
);
const source = {
  targetUserId: "owner",
  connectionId: "selected-video",
  deviceId: "synthetic-neon",
  transport: "rtsp-udp",
};
const descriptor = {
  sensor: "world",
  encoding: "H264",
  clockRate: 90000,
  payloadType: 96,
  fmtp: "packetization-mode=1",
  sdp: "synthetic-headers",
};
const is = (code) => (error) =>
  error instanceof NeonError && error.code === code;
const defer = () => {
  let resolve, reject;
  const promise = new Promise((r, j) => {
    resolve = r;
    reject = j;
  });
  return { promise, resolve, reject };
};
const tick = () => new Promise((r) => setImmediate(r));
class Chunk {
  constructor(options) {
    Object.assign(this, options);
    this.data = new Uint8Array(options.data);
  }
}
function fake(mode = {}) {
  const instances = [],
    frames = [];
  class Backend {
    constructor(init) {
      this.init = init;
      this.chunks = [];
      this.flushes = 0;
      this.closes = 0;
      instances.push(this);
      if (mode.constructorError)
        init.error(new DOMException("secret", "NotSupportedError"));
    }
    configure(config) {
      this.config = config;
      if (mode.configureError)
        throw new DOMException("secret", "NotSupportedError");
    }
    emit(chunk, patch = {}) {
      const frame = {
        timestamp: chunk.timestamp,
        codedWidth: 64,
        codedHeight: 48,
        displayWidth: 60,
        displayHeight: 46,
        visibleRect: { x: 2, y: 1, width: 60, height: 46 },
        colorSpace: {
          primaries: "bt709",
          transfer: "bt709",
          matrix: "bt709",
          fullRange: false,
        },
        closes: 0,
        async copyTo(bytes, opts) {
          assert.equal(opts.format, "RGBA");
          assert.deepEqual(opts.rect, this.visibleRect);
          assert.equal(opts.layout[0].stride, 240);
          if (mode.copyGate) await mode.copyGate.promise;
          if (mode.copyError) throw Error("secret pixels");
          bytes.fill(77);
        },
        close() {
          this.closes++;
        },
        ...patch,
      };
      frames.push(frame);
      this.init.output(frame);
      return frame;
    }
    decode(chunk) {
      this.chunks.push(chunk);
      if (mode.error)
        this.init.error(new DOMException("secret codec", "EncodingError"));
      else if (mode.immediate) this.emit(chunk);
    }
    async flush() {
      this.flushes++;
      if (mode.flushGate) await mode.flushGate.promise;
      if (mode.flushError) throw Error("secret");
      if (mode.flushEmit)
        for (const chunk of this.chunks.splice(0)) this.emit(chunk);
    }
    close() {
      this.closes++;
    }
  }
  return { Backend, instances, frames };
}
function make(options = {}, mode = { immediate: true }) {
  const backend = fake(mode),
    events = [],
    onResult =
      options.onResult ??
      ((event) => {
        events.push(event);
      }),
    decoder = createNeonVideoDecoder({
      source,
      descriptor,
      VideoDecoder: backend.Backend,
      EncodedVideoChunk: Chunk,
      onResult,
      ...options,
    });
  let sequence = 65534;
  function reading(
    nal,
    {
      timestamp = 3000,
      utc = 1800000000000000123n,
      seq = sequence++ & 65535,
      ...patch
    } = {},
  ) {
    const bytes = new Uint8Array(12 + nal.length),
      d = new DataView(bytes.buffer);
    bytes[0] = 128;
    bytes[1] = 96;
    d.setUint16(2, seq);
    d.setUint32(4, timestamp);
    d.setUint32(8, 42);
    bytes.set(nal, 12);
    const packet = decodeNeonRtp(bytes);
    return {
      sensor: "world",
      source,
      descriptor,
      packet,
      data: packet,
      receivedTimeMs: 1,
      timestampUnixNs: utc,
      anchor: undefined,
      sequenceStatus: "first",
      missingSequenceNumbers: 0,
      ...patch,
    };
  }
  return {
    ...backend,
    decoder,
    events,
    reading,
    push: (nal, opts) => decoder.push(reading(nal, opts)),
    async start() {
      await this.push(f.sps);
      await this.push(f.pps);
      await this.push(f.idr);
    },
    async first() {
      await this.start();
      await this.push(f.delta, { timestamp: 6000 });
    },
  };
}

test("construction/import and prefixes are inert;real decoding is explicitly requested only at first delimited picture", async () => {
  const m = make();
  assert.equal(m.instances.length, 0);
  await m.start();
  assert.equal(m.instances.length, 0);
  await m.push(f.delta, { timestamp: 6000 });
  await tick();
  assert.equal(m.instances.length, 1);
  assert.equal(m.instances[0].config.codec, "avc1.42001f");
  assert.equal(m.instances[0].config.hardwareAcceleration, "no-preference");
  assert.equal(m.instances[0].flushes, 0);
  m.decoder.close();
});
test("native padded crop,RGBA,source BigInt clocks and unedited encoded evidence survive canonical wire", async () => {
  const m = make();
  await m.first();
  await m.push(f.eos, { timestamp: 6000 });
  await m.decoder.finish();
  assert.equal(m.events.length, 2);
  const e = m.events[0];
  assert.equal(e.data.kind, "rgba");
  assert.equal(e.data.width, 60);
  assert.equal(e.data.height, 46);
  assert.equal(e.data.pixels.length, 11040);
  assert.equal(e.data.pixels[0], 77);
  assert.equal(e.data.stride, 240);
  assert.equal(e.data.timestampUnixNs, 1800000000000000123n);
  assert.equal(e.data.decoderTimestampUs, 0);
  assert.equal(e.data.relativeRtpTicks, 0n);
  assert.equal(e.data.decoderGeometry.codedWidth, 64);
  assert.equal(e.data.decoderGeometry.visibleRect.x, 2);
  assert.deepEqual(
    e.raw.accessUnit.units.map((n) => [...n.bytes]),
    [f.sps, f.pps, f.idr],
  );
  assert.deepEqual(decodeHealthWire(encodeHealthWire(e)), e);
  assert.ok(m.frames.every((f) => f.closes === 1));
  assert.equal(m.instances[0].closes, 1);
  assert.equal(m.decoder.closed, true);
  assert.equal(m.decoder.stats().pendingBytes, 0);
});
test("delta state persists without per-picture flush and native callback credit is serialized", async () => {
  const gate = defer();
  let active = 0,
    max = 0,
    count = 0;
  const m = make({
    onResult: async (e) => {
      active++;
      max = Math.max(max, active);
      if (e.data.kind === "rgba" && count++ === 0) await gate.promise;
      active--;
    },
  });
  await m.first();
  await tick();
  await m.push(f.nextDelta, { timestamp: 9000 });
  await tick();
  assert.equal(m.instances.length, 1);
  assert.equal(m.instances[0].flushes, 0);
  assert.equal(max, 1);
  assert.equal(m.decoder.stats().pendingPictures, 2);
  gate.resolve();
  await m.push(f.eos, { timestamp: 9000 });
  await m.decoder.finish();
  assert.equal(max, 1);
  assert.equal(m.instances[0].chunks[1].type, "delta");
});
test("bounded prediction window accepts codec-delayed/reordered presentation outputs and correlates each raw timestamp", async () => {
  const m = make({}, {});
  await m.first();
  await m.push(f.nextDelta, { timestamp: 4500 });
  await m.push(f.eos, { timestamp: 4500 });
  const b = m.instances[0];
  assert.equal(b.chunks.length, 2);
  assert.equal(b.chunks[1].timestamp, 33333);
  // Third picture is admitted by finish;flush outputs presentation order,not admission order.
  b.flush = async () => {
    b.flushes++;
    for (const c of [...b.chunks].sort((a, b) => a.timestamp - b.timestamp))
      b.emit(c);
  };
  await m.decoder.finish();
  assert.deepEqual(
    m.events
      .filter((e) => e.data.kind === "rgba")
      .map((e) => e.data.rtpTimestamp),
    [3000, 4500, 6000],
  );
  assert.deepEqual(
    m.events.map((e) => e.data.decoderTimestampUs),
    [0, 16666, 33333],
  );
  assert.equal(m.decoder.stats().deliveredPictures, 3);
});
test("RTP wrap and signed fractional ticks use exact floor rounding without inventing UTC", async () => {
  const m = make();
  await m.push(f.sps);
  await m.push(f.pps);
  const r = m.reading(f.idr, { timestamp: 0xfffffff0 });
  r.timestampUnixNs = undefined;
  await m.decoder.push(r);
  await m.push(f.delta, { timestamp: 4 });
  await m.push(f.nextDelta, { timestamp: 5 });
  await m.push(f.eos, { timestamp: 5 });
  await m.decoder.finish();
  assert.equal(m.events[0].data.timestampUnixNs, undefined);
  assert.equal(m.events[1].data.relativeRtpTicks, 20n);
  assert.equal(m.events[1].data.decoderTimestampUs, 222);
  assert.equal(m.events[2].data.decoderTimestampUs, 233);
});
test("full window waits for consumer credit and concurrent caller operations reject busy without harming the stream", async () => {
  const gate = defer();
  const m = make({ maxPendingPictures: 1, onResult: () => gate.promise });
  await m.first();
  await tick();
  let done = false;
  const push = m.push(f.nextDelta, { timestamp: 9000 }).then(() => {
    done = true;
  });
  await tick();
  assert.equal(done, false);
  await assert.rejects(() => m.decoder.expire(), is("busy"));
  gate.resolve();
  await push;
  m.decoder.close();
});
test("callback credit applies to transport discard rows too;callbacks never overlap", async () => {
  const gate = defer();
  let active = 0,
    max = 0;
  const m = make(
    {
      onResult: async (e) => {
        active++;
        max = Math.max(max, active);
        if (e.data.kind === "discard") await gate.promise;
        active--;
      },
    },
    {},
  );
  await m.first();
  const r = m.reading(f.nextDelta, { timestamp: 9000 });
  await m.decoder.push(r);
  const duplicate = m.decoder.push(r);
  await tick();
  m.instances[0].emit(m.instances[0].chunks[0]);
  await tick();
  assert.equal(max, 1);
  gate.resolve();
  await duplicate;
  await tick();
  assert.equal(max, 1);
  m.decoder.close();
});
test("IDR chunk normalization inserts exact active SDP sets after AUD while preserving native units/raw", async () => {
  const fmtp =
    descriptor.fmtp +
    ";sprop-parameter-sets=" +
    [f.sps, f.pps].map((n) => Buffer.from(n).toString("base64")).join(",");
  const backend = fake({ immediate: true }),
    events = [];
  const decoder = createNeonVideoDecoder({
    source,
    descriptor: { ...descriptor, fmtp },
    VideoDecoder: backend.Backend,
    EncodedVideoChunk: Chunk,
    onResult: (e) => events.push(e),
  });
  const m = make();
  for (const nal of [f.aud, f.idr, f.delta]) {
    const r = m.reading(nal);
    r.descriptor = { ...descriptor, fmtp };
    await decoder.push(r);
  }
  await tick();
  const bytes = backend.instances[0].chunks[0].data;
  assert.deepEqual([...bytes.subarray(0, 6)], [0, 0, 0, 1, 9, 16]);
  assert.deepEqual(
    events[0].raw.accessUnit.units.map((n) => n.type),
    [9, 5],
  );
  assert.equal(events[0].raw.readings.length, 2);
  decoder.close();
  m.decoder.close();
});
test("observed loss drains previous valid pictures and closes prediction state;fresh IDR gets a new generation", async () => {
  const m = make({}, { flushEmit: true });
  await m.first();
  const old = m.instances[0];
  await m.push(f.nextDelta, { seq: 3, timestamp: 9000 });
  assert.equal(old.flushes, 1);
  assert.equal(old.closes, 1);
  assert.equal(m.events[0].data.kind, "rgba");
  assert.ok(m.events.some((e) => e.data.reason === "sequence-gap"));
  const stale = old.emit({ timestamp: 123 });
  assert.equal(stale.closes, 1);
  old.init.error(Error("late old decoder"));
  assert.equal(m.decoder.error, undefined);
  await m.push(f.sps, { seq: 4, timestamp: 12000 });
  await m.push(f.pps, { seq: 5, timestamp: 12000 });
  await m.push(f.idr, { seq: 6, timestamp: 12000 });
  await m.push(f.delta, { seq: 7, timestamp: 15000 });
  assert.equal(m.instances.length, 2);
  await m.decoder.finish();
  assert.equal(
    m.events.filter((e) => e.data.kind === "rgba").at(-1).data
      .decoderGeneration,
    2,
  );
  const late = old.emit(old.chunks[0] ?? { timestamp: 0 });
  assert.equal(late.closes, 1);
  assert.equal(m.decoder.error, undefined);
});
test("changed native PPS drains the old decoder and requires an IDR before a new configuration", async () => {
  const m = make();
  await m.first();
  await m.push(f.ppsOther, { timestamp: 9000 });
  await m.push(f.deltaOther, { timestamp: 9000 });
  await m.push(f.nextIdr, { timestamp: 12000 });
  assert.equal(m.instances[0].closes, 1);
  assert.ok(m.events.some((e) => e.data.reason === "decoder-waiting-for-idr"));
  await m.push(f.aud, { timestamp: 15000 });
  await m.decoder.finish();
  assert.equal(m.instances.length, 2);
  assert.equal(
    m.events.filter((e) => e.data.kind === "rgba").at(-1).data
      .decoderGeneration,
    2,
  );
});
test("negative RTP-relative fractions use mathematical floor and presentation-order source correlation", async () => {
  const m = make({}, {});
  await m.first();
  await m.push(f.nextDelta, { timestamp: 2999 });
  await m.push(f.eos, { timestamp: 2999 });
  const b = m.instances[0];
  b.flush = async () => {
    for (const c of [...b.chunks].sort((a, b) => a.timestamp - b.timestamp))
      b.emit(c);
  };
  await m.decoder.finish();
  assert.deepEqual(
    m.events.map((e) => e.data.decoderTimestampUs),
    [-12, 0, 33333],
  );
  assert.equal(m.events[0].data.relativeRtpTicks, -1n);
  assert.equal(m.events[0].data.rtpTimestamp, 2999);
});
test("lifetime abort closes idle acquisition state before any native backend is created", async () => {
  const lifetime = new AbortController(),
    m = make({ signal: lifetime.signal });
  await m.start();
  lifetime.abort();
  assert.equal(m.decoder.closed, true);
  assert.equal(m.decoder.error.code, "aborted");
  assert.equal(m.instances.length, 0);
  assert.equal(m.decoder.stats().assembler.pendingBytes, 0);
  await assert.rejects(() => m.push(f.delta), is("aborted"));
});
test("missing native output is an explicit discard at flush,never an invented blank frame", async () => {
  const m = make({}, {});
  await m.first();
  await m.decoder.finish();
  assert.deepEqual(
    m.events.map((e) => (e.data.kind === "discard" ? e.data.reason : "pixels")),
    ["decoder-no-output", "incomplete-access-unit"],
  );
  assert.equal(m.events[0].raw.accessUnit.kind, "access-unit");
  assert.equal(m.decoder.stats().pendingPictures, 0);
});
test("pre-aborted request is nonterminal;mid-credit abort is terminal and frees native frames", async () => {
  const pre = new AbortController();
  pre.abort();
  const m = make();
  await assert.rejects(
    () => m.decoder.push(m.reading(f.sps), { signal: pre.signal }),
    is("aborted"),
  );
  assert.equal(m.decoder.closed, false);
  m.decoder.close();
  const gate = defer(),
    abort = new AbortController(),
    n = make({ maxPendingPictures: 1, onResult: () => gate.promise });
  await n.first();
  const next = n.decoder.push(n.reading(f.nextDelta, { timestamp: 9000 }), {
    signal: abort.signal,
  });
  await tick();
  abort.abort();
  await assert.rejects(next, is("aborted"));
  assert.equal(n.decoder.stats().pendingBytes, 0);
  assert.equal(n.instances[0].closes, 1);
  gate.resolve();
  await tick();
});
test("close during native copy and late completion never delivers pixels;all frames close", async () => {
  const copyGate = defer(),
    m = make({}, { immediate: true, copyGate });
  await m.first();
  await tick();
  await m.push(f.nextDelta, { timestamp: 9000 });
  await tick();
  assert.equal(m.frames.length, 2);
  m.decoder.close();
  copyGate.resolve();
  await tick();
  assert.equal(m.events.length, 0);
  assert.equal(m.frames[0].closes, 1);
  assert.equal(m.frames[1].closes, 1);
  const late = m.instances[0].emit(m.instances[0].chunks[0]);
  assert.equal(late.closes, 1);
});
test("idle output/callback and hanging flush deadlines close without requiring another push", async () => {
  const m = make({ timeoutMs: 20 }, {});
  await m.first();
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(m.decoder.closed, true);
  assert.equal(m.decoder.error.code, "deadline");
  await assert.rejects(() => m.decoder.finish(), is("deadline"));
  assert.equal(m.decoder.stats().pendingPictures, 0);
  const gate = defer(),
    n = make({ timeoutMs: 20 }, { flushGate: gate });
  await n.first();
  await assert.rejects(() => n.decoder.finish(), is("deadline"));
  gate.resolve();
  await tick();
  assert.equal(n.instances[0].closes, 1);
});
test("no browser backend is required on import;missing,unsupported and synchronously failing constructors close cleanly", async () => {
  const m = make({ VideoDecoder: undefined, EncodedVideoChunk: undefined });
  await m.start();
  await assert.rejects(
    () => m.push(f.delta, { timestamp: 6000 }),
    is("unsupported"),
  );
  assert.equal(m.decoder.closed, true);
  for (const mode of [
    { constructorError: true },
    { configureError: true },
    { error: true },
  ]) {
    const n = make({}, mode);
    await n.start();
    await assert.rejects(
      () => n.push(f.delta, { timestamp: 6000 }),
      (e) => e instanceof NeonError,
    );
    assert.equal(n.decoder.closed, true);
    assert.equal(n.instances[0].closes, 1);
  }
});
test("unknown/duplicate output timestamps,invalid crops and failed copies cannot escape as valid images", async () => {
  for (const patch of [
    { timestamp: 999 },
    { visibleRect: { x: 0, y: 0, width: 1, height: 1 } },
    { codedWidth: 10000 },
  ]) {
    const m = make({}, {});
    await m.first();
    const b = m.instances[0],
      frame = b.emit(b.chunks[0], patch);
    await tick();
    assert.equal(m.decoder.closed, true);
    assert.equal(frame.closes, 1);
    assert.equal(m.events.length, 0);
  }
  const n = make({}, { immediate: true, copyError: true });
  await n.first().catch((error) => assert.equal(error.code, "format"));
  await tick();
  assert.equal(n.decoder.error.code, "format");
  assert.equal(n.frames[0].closes, 1);
  const m = make();
  await m.first();
  await tick();
  m.instances[0].emit(m.instances[0].chunks[0]);
  assert.equal(m.decoder.error.code, "format");
});
test("encoded/pixel budgets and consumer exceptions are terminal and sanitized", async () => {
  for (const options of [{ maxOutputBytes: 4 }, { maxPendingBytes: 1024 }]) {
    const m = make(options);
    await m.start();
    await assert.rejects(
      () => m.push(f.delta, { timestamp: 6000 }),
      is("capacity"),
    );
    assert.equal(m.decoder.closed, true);
    assert.equal(m.decoder.stats().pendingBytes, 0);
  }
  const m = make({
    onResult: () => {
      throw Error("private user/device data");
    },
  });
  await m.first();
  await tick();
  assert.equal(m.decoder.error.code, "upstream");
  assert.equal(m.decoder.error.message, "Neon: upstream");
  assert.equal(m.frames[0].closes, 1);
});
