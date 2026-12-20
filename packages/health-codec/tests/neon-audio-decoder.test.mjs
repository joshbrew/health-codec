import test from "node:test";
import assert from "node:assert/strict";
import {
  createNeonAudioDecoder,
  decodeNeonRtp,
  NeonError,
} from "../dist/local/neon.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
const source = {
  targetUserId: "owner",
  connectionId: "mic",
  deviceId: "synthetic",
  transport: "rtsp-udp",
};
const descriptor = {
  sensor: "audio",
  encoding: "MPEG4-GENERIC",
  clockRate: 8000,
  channels: 1,
  payloadType: 97,
  fmtp: "streamtype=5;profile-level-id=15;mode=AAC-hbr;config=1588;sizeLength=13;indexLength=3;indexDeltaLength=3",
  sdp: "synthetic",
};
const is = (code) => (e) => e instanceof NeonError && e.code === code;
const tick = () => new Promise((r) => setImmediate(r));
const defer = () => {
  let resolve;
  const promise = new Promise((r) => {
    resolve = r;
  });
  return { promise, resolve };
};
class Chunk {
  constructor(init) {
    Object.assign(this, init);
    this.data = new Uint8Array(init.data);
  }
}
function make(options = {}, mode = { immediate: true }) {
  const instances = [],
    nativeFrames = [],
    events = [];
  class Backend {
    constructor(init) {
      this.init = init;
      this.chunks = [];
      this.closes = 0;
      this.flushes = 0;
      instances.push(this);
      if (mode.constructorError)
        init.error(new DOMException("private backend", "NotSupportedError"));
    }
    configure(config) {
      this.config = config;
      if (mode.configureError)
        throw new DOMException("private config", "NotSupportedError");
    }
    emit(chunk, patch = {}) {
      const frame = {
        timestamp: chunk.timestamp,
        duration: 128000,
        sampleRate: 8000,
        numberOfChannels: 1,
        numberOfFrames: 1024,
        format: "f32-planar",
        closes: 0,
        copyTo(values, opts) {
          assert.equal(opts.format, "f32-planar");
          if (mode.copyError) throw Error("private copy");
          values.fill(opts.planeIndex + 0.25);
        },
        close() {
          this.closes++;
        },
        ...patch,
      };
      nativeFrames.push(frame);
      this.init.output(frame);
      return frame;
    }
    decode(chunk) {
      this.chunks.push(chunk);
      if (mode.error) this.init.error(Error("private native error"));
      else if (mode.immediate) this.emit(chunk, mode.patch);
    }
    async flush() {
      this.flushes++;
      if (mode.flushGate) await mode.flushGate.promise;
      if (mode.flushEmit)
        for (const chunk of this.chunks.splice(0)) this.emit(chunk);
    }
    close() {
      this.closes++;
    }
  }
  const decoder = createNeonAudioDecoder({
    source,
    descriptor,
    AudioDecoder: Backend,
    EncodedAudioChunk: Chunk,
    onResult: (e) => events.push(e),
    ...options,
  });
  let seq = 65534,
    ts = 0xfffffc00;
  function reading({
    units = [Uint8Array.of(7, 8, 9)],
    timestamp = ts,
    sequence = seq++ & 65535,
    marker = true,
    declaredSizes = units.map((u) => u.length),
    ...patch
  } = {}) {
    const bytes = new Uint8Array(
        14 + units.length * 2 + units.reduce((n, u) => n + u.length, 0),
      ),
      d = new DataView(bytes.buffer);
    bytes[0] = 128;
    bytes[1] = 97 | (marker ? 128 : 0);
    d.setUint16(2, sequence);
    d.setUint32(4, timestamp);
    d.setUint32(8, 42);
    d.setUint16(12, units.length * 16);
    let offset = 14 + units.length * 2;
    declaredSizes.forEach((s, i) => d.setUint16(14 + i * 2, s * 8));
    for (const u of units) {
      bytes.set(u, offset);
      offset += u.length;
    }
    ts = (timestamp + units.length * 1024) >>> 0;
    const packet = decodeNeonRtp(bytes);
    return {
      sensor: "audio",
      source,
      descriptor,
      packet,
      data: packet,
      receivedTimeMs: 123,
      timestampUnixNs: 1800000000000000123n,
      anchor: undefined,
      sequenceStatus: "first",
      missingSequenceNumbers: 0,
      ...patch,
    };
  }
  return {
    decoder,
    events,
    instances,
    nativeFrames,
    reading,
    push: (opts) => decoder.push(reading(opts)),
  };
}

test("lazy construction,strict options,preabort and absent optional host", async () => {
  const x = make();
  assert.equal(x.instances.length, 0);
  x.decoder.close();
  assert.throws(() => make({ maxPendingUnits: 0 }), is("input"));
  assert.throws(() => make({ signal: AbortSignal.abort() }), is("aborted"));
  const bits =
    "00010" + "1111" + (500000).toString(2).padStart(24, "0") + "0001" + "000";
  const hex = bits
    .match(/.{8}/g)
    .map((s) => parseInt(s, 2).toString(16).padStart(2, "0"))
    .join("");
  assert.throws(
    () =>
      make({
        descriptor: {
          ...descriptor,
          clockRate: 500000,
          fmtp: descriptor.fmtp.replace("1588", hex),
        },
      }),
    is("unsupported"),
  );
  const y = make({ AudioDecoder: undefined, EncodedAudioChunk: undefined });
  await assert.rejects(y.push(), is("unsupported"));
  assert(y.decoder.closed);
});
test("aggregate PCM retains exact encoded bytes,per-AU clocks,owned planar samples and canonical wire", async () => {
  const x = make();
  await x.push({ units: [Uint8Array.of(1), Uint8Array.of(2, 3)] });
  await x.decoder.finish();
  assert.equal(x.events.length, 2);
  assert.equal(x.instances[0].flushes, 1);
  const second = x.events[1];
  assert.equal(second.data.kind, "pcm");
  assert.equal(second.data.frames, 1024);
  assert.equal(second.data.decoderTimestampUs, 128000);
  assert.equal(second.raw.contributions[0].input.relativeRtpTicks, 1024n);
  assert.equal(second.raw.contributions[0].input.unitIndex, 1);
  assert.equal(
    second.raw.encoded[0].data.timestampUnixNs,
    1800000000000000123n,
  );
  assert.equal(second.raw.encoded[0].data.units[1].rtpTimestamp, 0);
  assert.deepEqual([...second.raw.encoded[0].data.units[1].bytes], [2, 3]);
  assert.equal(second.data.timestampUnixNs, undefined);
  assert.equal(second.data.planes[0][0], 0.25);
  assert(x.nativeFrames.every((f) => f.closes === 1));
  assert.equal(x.instances[0].closes, 1);
  const decoded = decodeHealthWire(encodeHealthWire(second));
  assert(decoded.data.planes[0] instanceof Float32Array);
  assert.equal(decoded.raw.contributions[0].input.relativeRtpTicks, 1024n);
  assert.equal(x.decoder.stats().pendingBytes, 0);
});
test("one input may produce multiple PCM blocks without duplicate provenance or trimming", async () => {
  const x = make({}, {});
  await x.push();
  const b = x.instances[0],
    chunk = b.chunks[0];
  b.emit(chunk, { numberOfFrames: 512, duration: 64000 });
  b.emit(chunk, { timestamp: 64000, numberOfFrames: 512, duration: 64000 });
  await x.decoder.finish();
  assert.equal(x.events.length, 2);
  assert.deepEqual(
    x.events.map((e) => e.raw.contributions[0].offsetFrames),
    [0, 512],
  );
  assert.equal(x.decoder.stats().deliveredFrames, 1024);
  assert.equal(x.decoder.stats().unrepresentedFrames, 0);
});
test("grouped native output spans two inputs and closes AudioData before consumer credit", async () => {
  let x;
  x = make(
    {
      onResult: (e) => {
        assert.equal(x.nativeFrames[0].closes, 1);
        x.events.push(e);
      },
    },
    {},
  );
  await x.push({ units: [Uint8Array.of(1), Uint8Array.of(2)] });
  x.instances[0].emit(x.instances[0].chunks[0], {
    numberOfFrames: 2048,
    duration: 256000,
  });
  await x.decoder.finish();
  const e = x.events[0];
  assert.equal(e.raw.contributions.length, 2);
  assert.deepEqual(
    e.raw.contributions.map((c) => [c.frames, c.outputOffsetFrames]),
    [
      [1024, 0],
      [1024, 1024],
    ],
  );
  assert.equal(e.raw.encoded.length, 1);
});
test("partial priming and fully omitted AUs are explicit unrepresented ranges,never inferred causes or silence", async () => {
  const x = make({}, {});
  await x.push({
    units: [Uint8Array.of(1), Uint8Array.of(2), Uint8Array.of(3)],
  });
  x.instances[0].emit(x.instances[0].chunks[1], {
    timestamp: 160000,
    numberOfFrames: 768,
    duration: 96000,
  });
  await x.decoder.finish();
  assert.deepEqual(
    x.events.map((e) => [e.data.kind, e.data.frames]),
    [
      ["discard", 1024],
      ["discard", 256],
      ["pcm", 768],
      ["discard", 1024],
    ],
  );
  assert.equal(x.events[2].raw.contributions[0].offsetFrames, 256);
  assert.equal(x.decoder.stats().unrepresentedFrames, 2304);
});
test("codec delay survives pushes;flush once reports inputs with no native output", async () => {
  const x = make({}, {});
  await x.push();
  await x.push();
  assert.equal(x.instances[0].flushes, 0);
  await x.decoder.finish();
  assert.equal(x.instances[0].flushes, 1);
  assert.deepEqual(
    x.events.map((e) => e.data.reason),
    ["decoder-unrepresented", "decoder-unrepresented"],
  );
});
test("44100Hz stereo rounding and RTP wrap use ASC and exact per-generation sample ticks", async () => {
  const d = {
    ...descriptor,
    clockRate: 44100,
    channels: 2,
    fmtp: descriptor.fmtp.replace("1588", "1210"),
  };
  const x = make(
    { descriptor: d },
    {
      immediate: true,
      patch: { sampleRate: 44100, numberOfChannels: 2, duration: 23220 },
    },
  );
  for (let i = 0; i < 7; i++) await x.push({ descriptor: d });
  await x.decoder.finish();
  assert.deepEqual(
    x.events.map((e) => e.data.decoderTimestampUs),
    [0, 23219, 46439, 69659, 92879, 116099, 139319],
  );
  assert.equal(x.events[6].raw.contributions[0].input.relativeRtpTicks, 6144n);
  assert.equal(x.events[6].data.planes.length, 2);
  assert.equal(x.events[6].data.planes[1][0], 1.25);
});
test("consumer credit bounds admission and serializes PCM and duplicate reports", async () => {
  const gate = defer(),
    seen = [];
  let active = 0;
  const x = make({
    maxPendingUnits: 1,
    onResult: async (e) => {
      assert.equal(active++, 0);
      seen.push(e);
      if (seen.length === 1) await gate.promise;
      active--;
    },
  });
  const first = x.reading();
  await x.decoder.push(first);
  const blocked = x.push();
  await tick();
  assert.equal(x.decoder.stats().pendingUnits, 1);
  assert.equal(x.instances[0].chunks.length, 1);
  gate.resolve();
  await blocked;
  await x.decoder.finish();
  assert.equal(seen.length, 2);
});
test("duplicate reports serialize behind a waiting consumer without resetting codec", async () => {
  const gate = defer(),
    seen = [];
  const x = make({
    onResult: async (e) => {
      seen.push(e);
      if (seen.length === 1) await gate.promise;
    },
  });
  const first = x.reading();
  await x.decoder.push(first);
  const next = x.decoder.push(first);
  await tick();
  assert.equal(seen.length, 1);
  gate.resolve();
  await next;
  await x.decoder.finish();
  assert.equal(seen[1].data.reason, "duplicate");
  assert.equal(x.instances.length, 1);
});
test("loss and timestamp gaps drain and replace native state;stale callbacks only release resources", async () => {
  const x = make({}, {});
  await x.push();
  const old = x.instances[0];
  await x.push({ sequence: 1 });
  assert.equal(x.instances.length, 2);
  assert.equal(old.closes, 1);
  const late = old.emit(old.chunks[0]);
  assert.equal(late.closes, 1);
  assert.equal(x.decoder.error, undefined);
  await x.push({ timestamp: 10000, sequence: 2 });
  assert.equal(x.instances.length, 3);
  await x.decoder.finish();
  assert.equal(
    x.events.filter((e) => e.data.reason === "sequence-gap").length,
    1,
  );
});
test("fragment expiry/final partial reports retain original packets and do not load a decoder", async () => {
  let now = 0;
  const x = make({ clock: () => now, maxFragmentAgeMs: 5 });
  await x.push({
    units: [Uint8Array.of(1)],
    declaredSizes: [3],
    marker: false,
  });
  now = 6;
  await x.decoder.expire();
  assert.equal(x.events[0].data.reason, "fragment-expired");
  assert.equal(x.events[0].raw.encoded[0].raw.readings.length, 1);
  assert.equal(x.instances.length, 0);
  await x.decoder.finish();
});
test("invalid native geometry,format,timestamp,duration and unsubmitted samples fail closed", async () => {
  for (const patch of [
    { sampleRate: 48000 },
    { numberOfChannels: 2 },
    { format: null },
    { numberOfFrames: 0 },
    { timestamp: 2 },
    { timestamp: -1 },
    { duration: 12 },
    { numberOfFrames: 2048, duration: 256000 },
  ]) {
    const x = make({}, { immediate: true, patch });
    await assert.rejects(x.push(), is("format"));
    assert(x.decoder.closed);
    assert.equal(x.nativeFrames[0].closes, 1);
    assert.equal(x.instances[0].closes, 1);
  }
});
test("duplicate/overlapping native output is terminal and always closed", async () => {
  const x = make({}, {});
  await x.push();
  const b = x.instances[0];
  b.emit(b.chunks[0]);
  b.emit(b.chunks[0]);
  await assert.rejects(x.decoder.finish(), is("format"));
  assert(x.nativeFrames.every((f) => f.closes === 1));
});
test("PCM per-block,aggregate and queued-output budgets reject before unbounded retention", async () => {
  for (const options of [{ maxOutputBytes: 4 }, { maxPendingPcmBytes: 4 }]) {
    const x = make(options);
    await assert.rejects(x.push(), is("capacity"));
    assert.equal(x.nativeFrames[0].closes, 1);
  }
  const gate = defer(),
    x = make({ maxPendingOutputs: 1, onResult: () => gate.promise }, {});
  await x.push();
  const b = x.instances[0];
  b.emit(b.chunks[0], { numberOfFrames: 512, duration: 64000 });
  b.emit(b.chunks[0], {
    timestamp: 64000,
    numberOfFrames: 512,
    duration: 64000,
  });
  assert.equal(x.decoder.error.code, "capacity");
  assert.equal(x.decoder.stats().pendingPcmBytes, 0);
  gate.resolve();
});
test("encoded retention is budgeted and snapshots survive caller mutation while awaiting credit", async () => {
  const tiny = make({ maxPendingBytes: 1024 });
  await assert.rejects(tiny.push(), is("capacity"));
  const gate = defer(),
    x = make({
      maxPendingUnits: 1,
      onResult: async (e) => {
        x.events.push(e);
        if (x.events.length === 1) await gate.promise;
      },
    });
  await x.push();
  const reading = x.reading();
  const next = x.decoder.push(reading);
  reading.packet.raw.fill(0);
  gate.resolve();
  await next;
  await x.decoder.finish();
  assert.deepEqual(
    [...x.events[1].raw.encoded[0].data.units[0].bytes],
    [7, 8, 9],
  );
});
test("concurrent operation and preaborted request reject nonterminal;mid-operation abort is terminal", async () => {
  const gate = defer(),
    x = make({ maxPendingUnits: 1, onResult: () => gate.promise });
  await x.push();
  const controller = new AbortController(),
    blocked = x.decoder.push(x.reading(), { signal: controller.signal });
  await assert.rejects(x.decoder.expire(), is("busy"));
  controller.abort();
  await assert.rejects(blocked, is("aborted"));
  gate.resolve();
  const y = make();
  await assert.rejects(
    y.decoder.push(y.reading(), { signal: AbortSignal.abort() }),
    is("aborted"),
  );
  assert.equal(y.decoder.closed, false);
  await y.push();
  await y.decoder.finish();
});
test("idle native delay and stalled flush/consumer are deadline bounded", async () => {
  const x = make({ timeoutMs: 20 }, {});
  await x.push();
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(x.decoder.error.code, "deadline");
  assert.equal(x.decoder.stats().pendingUnits, 0);
  const gate = defer(),
    y = make({ timeoutMs: 20 }, { flushGate: gate });
  await y.push();
  await assert.rejects(y.decoder.finish(), is("deadline"));
  gate.resolve();
  const hold = defer(),
    z = make({ timeoutMs: 20, onResult: () => hold.promise });
  await z.push();
  await assert.rejects(z.decoder.finish(), is("deadline"));
  assert.equal(z.decoder.stats().pendingPcmBytes, 0);
  hold.resolve();
});
test("lifetime close/abort fences late output and wakes a blocked consumer operation", async () => {
  const c = new AbortController(),
    gate = defer();
  let signal;
  const x = make({
    signal: c.signal,
    onResult: (_, s) => {
      signal = s;
      return gate.promise;
    },
  });
  await x.push();
  const finish = x.decoder.finish();
  c.abort();
  await assert.rejects(finish, is("aborted"));
  assert(signal.aborted);
  const b = x.instances[0],
    late = b.emit(b.chunks[0]);
  assert.equal(late.closes, 1);
  gate.resolve();
  const y = make({}, {});
  await y.push();
  y.decoder.close();
  await assert.rejects(y.decoder.finish(), is("closed"));
});
test("native constructor/configure/decode/copy and consumer failures are sanitized and released", async () => {
  for (const mode of [
    { constructorError: true },
    { configureError: true },
    { error: true },
    { immediate: true, copyError: true },
  ]) {
    const x = make({}, mode);
    await assert.rejects(
      x.push(),
      is(
        mode.constructorError || mode.configureError ? "unsupported" : "format",
      ),
    );
    assert.equal(x.instances[0].closes, 1);
    assert(!x.decoder.error.message.includes("private"));
  }
  const x = make({
    onResult: () => {
      throw Error("private consumer");
    },
  });
  await x.push().catch(() => {});
  await tick();
  assert.equal(x.decoder.error.code, "upstream");
  assert.equal(x.nativeFrames[0].closes, 1);
});
test("owner mismatch is terminal without opening native backend", async () => {
  const x = make();
  await assert.rejects(
    x.push({ source: { ...source, targetUserId: "other" } }),
    is("ownership"),
  );
  assert.equal(x.instances.length, 0);
});

test("consumer mutation of an exposed aggregate cannot change later private submissions", async () => {
  const x = make({
    maxPendingUnits: 1,
    onResult: (e) => {
      x.events.push(e);
      if (x.events.length === 1) e.raw.encoded[0].data.units[1].bytes.fill(99);
    },
  });
  await x.push({ units: [Uint8Array.of(1), Uint8Array.of(2, 3)] });
  await x.decoder.finish();
  assert.deepEqual([...x.instances[0].chunks[1].data], [2, 3]);
});

test("finish drains prior complete audio once before journaling a final unfinished fragment", async () => {
  const x = make({}, { flushEmit: true });
  await x.push();
  await x.push({
    units: [Uint8Array.of(1)],
    declaredSizes: [3],
    marker: false,
  });
  await x.decoder.finish();
  assert.equal(x.instances[0].flushes, 1);
  assert.deepEqual(
    x.events.map((e) => (e.data.kind === "pcm" ? "pcm" : e.data.reason)),
    ["pcm", "end-of-input"],
  );
});
