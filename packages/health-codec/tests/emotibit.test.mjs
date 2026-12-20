import test from "node:test";
import assert from "node:assert/strict";
import {
  decodeEmotiBitPacket as decode,
  decodeEmotiBitDatagram as datagram,
  emotiBitSignal as signal,
  emotiBitEvents,
  connectEmotiBit,
  emotiBitDevice,
  EmotiBitError,
  emotiBitSignalTags,
} from "../dist/local/emotibit.js";
import { createHealthApi } from "../dist/api/index.js";
const enc = (s) => new TextEncoder().encode(s),
  dec = (b) => new TextDecoder().decode(b),
  packet = (tag = "PI", payload = "1,2", n = 2, v = 1) =>
    `4294967295,65535,${n},${tag},${v},100${payload !== undefined ? "," + payload : ""}\n`,
  code = (c) => (e) => e instanceof EmotiBitError && e.code === c;
const source = {
  targetUserId: "u",
  connectionId: "c",
  deviceId: "e",
  transport: "udp",
};
function fake() {
  let closed = false,
    wait;
  const queue = [];
  return {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    push(text) {
      const item = { bytes: enc(text), receivedTimeMs: 123 };
      if (wait) {
        const w = wait;
        wait = undefined;
        w.resolve(item);
      } else queue.push(item);
    },
    async read() {
      if (queue.length) return queue.shift();
      return new Promise((resolve, reject) => (wait = { resolve, reject }));
    },
    async close() {
      closed = true;
      wait?.reject(new EmotiBitError("closed"));
      return { forced: false };
    },
  };
}
const options = (port, more = {}) => ({
  source,
  openDatagrams: () => port,
  timeoutMs: 100,
  closeTimeoutMs: 10,
  ...more,
});
test("native six-field order,uint32/uint16 boundaries,raw bytes and independent scalar channels", () => {
  const raw = enc(packet()),
    p = decode(raw),
    s = signal(p);
  assert.equal(p.header.timestamp, 4294967295);
  assert.equal(p.header.packetNumber, 65535);
  assert.equal(p.header.dataLength, 2);
  assert.equal(p.header.protocolVersion, 1);
  assert.equal(p.header.dataReliability, 100);
  assert.deepEqual([...s.samples], [1, 2]);
  assert.equal(s.tag, "PI");
  assert.equal(s.unit, "native-unspecified");
  assert.deepEqual(p.raw, raw);
  raw.fill(0);
  assert.equal(dec(p.raw), packet());
});
test("all23 common signal tags and native IBI/humidity/battery tags remain separate typed streams", () => {
  for (const tag of [
    ...Object.values(emotiBitSignalTags).flat(),
    "BI",
    "H0",
    "BV",
    "B%",
    "SD",
  ]) {
    const s = signal(decode(enc(packet(tag))));
    assert.equal(s.tag, tag);
    assert.deepEqual([...s.samples], [1, 2]);
  }
  assert.equal(Object.values(emotiBitSignalTags).flat().length, 23);
});
test("multiple packets in one datagram retain original boundaries and unequal axis lengths", () => {
  const raw = enc(
      packet("AX", "1", 1) + packet("AY", "2,3,4", 3) + packet("PI", "5,6", 2),
    ),
    p = datagram(raw);
  assert.deepEqual(
    p.map((x) => x.header.dataLength),
    [1, 3, 2],
  );
  assert.deepEqual(p.map((x) => dec(x.raw)).join(""), dec(raw));
});
test("native nonfinite values remain explicit with finite masks;no zero fill or silent numeric coercion", () => {
  const s = signal(decode(enc(packet("PI", "nan,-inf,+Infinity,-0,1e-4", 5))));
  assert.ok(Number.isNaN(s.samples[0]));
  assert.equal(s.samples[1], -Infinity);
  assert.equal(s.samples[2], Infinity);
  assert.ok(Object.is(s.samples[3], -0));
  assert.deepEqual([...s.finite], [0, 0, 0, 1, 1]);
  for (const p of ["", "abc", "0x12", "1e999"])
    assert.throws(
      () => signal(decode(enc(packet("PI", p, 1)))),
      code("format"),
    );
});
test("optional trailing payload comma is retained but excluded only when declared scalar length matches", () => {
  const p = decode(enc(packet("EA", "1,2,", 2)));
  assert.deepEqual(p.tokens, ["1", "2", ""]);
  assert.deepEqual([...signal(p).samples], [1, 2]);
  assert.throws(
    () => signal(decode(enc(packet("EA", "1,2,,", 2)))),
    code("format"),
  );
});
test("text/composite/logs/unknown tags retain exact payload without scalar length assumptions", () => {
  for (const tag of ["UN", "LM", "TX", "DB", "ZZ"]) {
    const p = decode(enc(packet(tag, 'a,"b",µ,', 1)));
    assert.equal(p.payload, 'a,"b",µ,');
    assert.equal(signal(p), undefined);
    assert.equal(p.tokens.length, 4);
  }
  const p = decode(enc("1,2,0,PN,1,100\n"));
  assert.deepEqual(p.tokens, []);
  assert.equal(p.payload, "");
});
test("newer versions and native truncation are preserved raw without interpreting a signal", () => {
  const future = decode(enc(packet("PI", "not-a-v1-value", 1, 2)));
  assert.equal(future.header.protocolVersion, 2);
  assert.equal(signal(future), undefined);
  const truncated = decode(enc(packet("PI", "1,\x19", 5)));
  assert.equal(truncated.truncated, true);
  assert.equal(signal(truncated), undefined);
});
test("malformed/out-of-range headers reject without narrowing wraparound", () => {
  for (const s of [
    "4294967296,0,0,PI,1,100\n",
    "0,65536,0,PI,1,100\n",
    "0,0,65536,PI,1,100\n",
    "0,0,0,PI,256,100\n",
    "0,0,0,PI,1,256\n",
    "-1,0,0,PI,1,100\n",
    "0,0,0,P,1,100\n",
    "0,0,0,PI,1\n",
    "0,0,0,PI,1,1\0\n",
  ])
    assert.throws(() => decode(enc(s)), code("format"));
});
test("UDP requires a complete LF-terminated datagram;never stitch missing packet tails", () => {
  assert.throws(() => datagram(enc(packet().slice(0, -1))), code("format"));
  assert.throws(() => datagram(enc("\n" + packet())), code("format"));
  assert.throws(() => decode(enc(packet() + packet())), code("format"));
  assert.equal(decode(enc(packet().slice(0, -1))).terminated, false);
});
test("byte,packet and shared-memory limits reject before unbounded parsing", () => {
  assert.throws(
    () => datagram(enc(packet() + packet()), { maxPacketsPerDatagram: 1 }),
    code("capacity"),
  );
  assert.throws(
    () => datagram(enc(packet("PI", "1,2,3", 3)), { maxDatagramBytes: 32 }),
    code("capacity"),
  );
  assert.throws(
    () => decode(new Uint8Array(new SharedArrayBuffer(64))),
    code("capacity"),
  );
  assert.throws(() => datagram(new Uint8Array(0)), code("capacity"));
});
test("canonical events use native packet clock/codes;payload and uncertain reliability stay raw", () => {
  const p = datagram(
      enc(packet("UN", "hello,world", 1) + packet("BS", "", 0) + packet("PI")),
    ),
    b = {
      source,
      packets: p,
      raw: enc(""),
      receivedTimeMs: 123,
      receivedDatagramIndex: 0,
      clock: "native-header-counter-no-sample-time-inference",
    },
    e = emotiBitEvents(b);
  assert.equal(e.done, false);
  assert.deepEqual(
    e.data.events.map((x) => x.code.value),
    ["UN", "BS"],
  );
  assert.equal(e.data.events[0].clock.kind, "device");
  assert.equal(e.data.events[0].clock.value, 4294967295);
  assert.equal(e.data.events[0].clock.unit, "native-header-tick");
  assert.equal(e.raw[0].payload, "hello,world");
});
test("owned connection performs no prefetch and retains source,peer,datagram index and exact bytes", async () => {
  const p = fake();
  let reads = 0;
  const read = p.read;
  p.read = () => {
    reads++;
    return read();
  };
  const c = await connectEmotiBit(options(p));
  assert.equal(reads, 0);
  p.push(packet());
  const b = await c.read();
  assert.equal(reads, 1);
  assert.equal(b.source.targetUserId, "u");
  assert.equal(b.receivedDatagramIndex, 0);
  assert.equal(dec(b.raw), packet());
  assert.equal(c.stats().packets, 1);
  assert.equal((await c.close()).nativeAcquisitionStopped, false);
});
test("selected common getters retain full native raw,independent tags and canonical event rows", async () => {
  const p = fake(),
    api = createHealthApi({
      e: emotiBitDevice(["ppg", "accelerometer", "events"], options(p)),
    }),
    e = api.device("e");
  await e.start({});
  p.push(packet("PI") + packet("PG", "3", 1));
  const r = await e.getPpg();
  assert.equal(r.status, "ok");
  assert.equal(r.data.ppg.length, 2);
  assert.equal(r.data.ppg[1].tag, "PG");
  assert.equal(r.raw.packets.length, 2);
  p.push(packet("AY", "4,5,6", 3));
  assert.equal(
    (await e.getAccelerometer()).data.accelerometer[0].samples.length,
    3,
  );
  p.push(packet("BS", "", 0));
  assert.equal((await e.getEvents()).data.events[0].code.value, "BS");
  assert.equal((await e.getHrv()).status, "unsupported");
  await e.disconnect();
});
test("single-reader lease rejects concurrency without closing the active owner", async () => {
  const p = fake(),
    c = await connectEmotiBit(options(p)),
    r = c.read();
  await assert.rejects(c.read(), code("busy"));
  assert.equal(c.closed, false);
  p.push(packet());
  await r;
  await c.close();
});
test("already leased port cannot be stolen or closed by another connection", async () => {
  const p = fake(),
    a = await connectEmotiBit(options(p));
  await assert.rejects(connectEmotiBit(options(p)), code("ownership"));
  assert.equal(p.closed, false);
  await a.close();
});
test("deadline and malformed datagram close the selected transport", async () => {
  for (const malformed of [false, true]) {
    const p = fake(),
      c = await connectEmotiBit(options(p, { timeoutMs: 10 }));
    if (malformed) p.push("not-native\n");
    await assert.rejects(c.read(), code(malformed ? "format" : "deadline"));
    assert.equal(p.closed, true);
  }
});
test("abort closes waiting read,idempotent close and no late acquisition", async () => {
  const p = fake(),
    a = new AbortController(),
    c = await connectEmotiBit(options(p, { signal: a.signal })),
    r = c.read();
  a.abort();
  await assert.rejects(r, code("aborted"));
  assert.equal(c.close(), c.close());
  assert.equal(p.closed, true);
});
test("forced/unsettled close quarantines its port even after timeout", async () => {
  const p = fake();
  p.close = () => new Promise(() => {});
  const c = await connectEmotiBit(options(p, { closeTimeoutMs: 2 }));
  assert.equal((await c.close()).forced, true);
  await assert.rejects(connectEmotiBit(options(p)), code("ownership"));
});
test("late open after abort is closed and source/options are pinned", async () => {
  const a = new AbortController(),
    p = fake();
  let open;
  const start = connectEmotiBit({
    ...options(p),
    signal: a.signal,
    openDatagrams: () => new Promise((r) => (open = r)),
  });
  await new Promise((r) => setTimeout(r, 0));
  a.abort();
  await assert.rejects(start, code("aborted"));
  open(p);
  await new Promise((r) => setTimeout(r, 3));
  assert.equal(p.closed, true);
});
test("setup cannot retarget host identity and unsupported metrics fail before opening", async () => {
  const p = fake(),
    e = createHealthApi({ e: emotiBitDevice(["ppg"], options(p)) }).device("e");
  await assert.rejects(
    e.start({ source: { targetUserId: "other" } }),
    (e) => e.result.code === "ownership",
  );
  assert.throws(() => emotiBitDevice(["hrv"], options(p)), code("input"));
});
