import test from "node:test";
import assert from "node:assert/strict";
import {
  createNeonRtspInterleavedDecoder,
  createNeonWebSocketStreamFactory,
  NeonError,
} from "../dist/local/neon.js";
const encode = (s) => new TextEncoder().encode(s),
  is = (code) => (e) => e instanceof NeonError && e.code === code;
const concat = (...parts) => {
  const bytes = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    bytes.set(p, at);
    at += p.length;
  }
  return bytes;
};
const response = (sequence, body = "", fields = {}, status = 200) =>
  encode(
    `RTSP/1.0 ${status} OK\r\nCSeq: ${sequence}\r\n` +
      Object.entries(fields)
        .map(([k, v]) => `${k}: ${v}\r\n`)
        .join("") +
      `Content-Length: ${encode(body).length}\r\n\r\n${body}`,
  );
function interleaved(bytes = Uint8Array.of(128, 98, 1, 2), channel = 6) {
  return concat(
    Uint8Array.of(36, channel, bytes.length >> 8, bytes.length & 255),
    bytes,
  );
}
const sensor = {
  sensor: "gaze",
  conn_type: "WEBSOCKET",
  protocol: "rtsp",
  ip: "127.0.0.1",
  port: 8086,
  params: "camera=gaze",
  connected: true,
};
const sdp =
  "v=0\r\ns=synthetic-tunnel\r\na=control:*\r\nm=application 0 RTP/AVP 98\r\na=rtpmap:98 com.pupillabs.gaze1/90000\r\na=control:trackID=1\r\n";
const tick = () => new Promise((r) => setImmediate(r)),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test("interleaved parser reconstructs exact control/body/media bytes at every cut,one-byte fragments and mixed coalescence", () => {
  const wire = concat(
    response(1, "a\r\n$\u00e9", { "X-Native": "exact" }),
    interleaved(),
    response(2),
    interleaved(Uint8Array.of(1), 255),
  );
  for (let cut = 1; cut < wire.length; cut++) {
    const p = createNeonRtspInterleavedDecoder(),
      events = [
        ...p.push(wire.subarray(0, cut)),
        ...p.push(wire.subarray(cut)),
      ];
    p.finish();
    assert.equal(events.length, 4);
    assert.deepEqual(concat(...events.map((e) => e.raw)), wire);
    assert.equal(events[0].headers["x-native"], "exact");
    assert.equal(events[1].channel, 6);
  }
  const p = createNeonRtspInterleavedDecoder(),
    events = [];
  for (const byte of wire) events.push(...p.push(Uint8Array.of(byte)));
  p.finish();
  assert.equal(events.length, 4);
});
test("parser snapshots chunks,keeps packet/raw subviews owned and clears partial input on close", () => {
  const packet = interleaved(),
    p = createNeonRtspInterleavedDecoder();
  assert.deepEqual(p.push(packet.slice(0, 5)), []);
  packet.fill(7);
  const r = p.push(Uint8Array.of(98, 1, 2))[0];
  assert.deepEqual([...r.bytes], [128, 98, 1, 2]);
  assert.equal(r.raw.buffer, r.bytes.buffer);
  assert.equal(p.stats().bufferedBytes, 0);
  p.close();
  assert(p.closed);
  assert.throws(() => p.push(Uint8Array.of(36)), is("closed"));
  const decimal = createNeonRtspInterleavedDecoder(),
    r2 = decimal.push(
      encode("RTSP/1.0 200 OK\r\nCSeq: 0007\r\nContent-Length: 0001\r\n\r\nx"),
    )[0];
  assert.equal(r2.headers.cseq, "0007");
  assert.equal(r2.headers["content-length"], "0001");
  assert.deepEqual([...r2.body], [120]);
  decimal.finish();
});
test("parser rejects malformed status/headers/lengths,duplicates,folding,zero packets and unsupported server requests", () => {
  for (const wire of [
    "RTSP/2.0 200 OK\r\n\r\n",
    "RTSP/1.0 200 OK\r\nContent-Length: +1\r\n\r\n",
    "RTSP/1.0 200 OK\r\nCSeq: 1\r\ncseq: 1\r\n\r\n",
    "RTSP/1.0 200 OK\r\n X-Folded: value\r\n\r\n",
    "RTSP/1.0 200 OK\r\nContent-Length: -1\r\n\r\n",
    "OPTIONS rtsp://x RTSP/1.0\r\n\r\n",
    "RTSP/1.0 200 OK\r\nX-Bad: \u0000\r\n\r\n",
  ]) {
    const p = createNeonRtspInterleavedDecoder();
    assert.throws(() => p.push(encode(wire)), is("format"));
    assert(p.closed);
  }
  assert.throws(
    () => createNeonRtspInterleavedDecoder().push(Uint8Array.of(36, 0, 0, 0)),
    is("format"),
  );
});
test("parser header,body,packet,retention,fragment and per-push record quotas are terminal", () => {
  for (const [options, bytes] of [
    [{ maxHeaderBytes: 32 }, encode("RTSP/1.0 200 OK\r\nX: " + "a".repeat(40))],
    [{ maxBodyBytes: 0 }, response(1, "x")],
    [{ maxPacketBytes: 1 }, interleaved()],
    [{ maxBufferedBytes: 1024 }, new Uint8Array(1025)],
    [{ maxRecordsPerPush: 1 }, concat(response(1), response(2))],
  ]) {
    const p = createNeonRtspInterleavedDecoder(options);
    assert.throws(() => p.push(bytes), is("capacity"));
    assert.equal(p.stats().retainedChunkBytes, 0);
  }
  const p = createNeonRtspInterleavedDecoder({ maxFragments: 1 });
  p.push(encode("R"));
  assert.throws(() => p.push(encode("T")), is("capacity"));
});
test("parser truncation and shared/empty inputs fail without raw engine errors", () => {
  for (const data of [
    encode("RTSP/1.0 200 OK\r\n"),
    Uint8Array.of(36, 0, 0, 8, 1),
  ]) {
    const p = createNeonRtspInterleavedDecoder();
    p.push(data);
    assert.throws(() => p.finish(), is("format"));
    assert(p.closed);
  }
  assert.throws(
    () =>
      createNeonRtspInterleavedDecoder().push(
        new Uint8Array(new SharedArrayBuffer(4)),
      ),
    is("input"),
  );
  assert.throws(
    () => createNeonRtspInterleavedDecoder().push(new Uint8Array()),
    is("input"),
  );
});

function mock(options = {}, mode = {}) {
  const sockets = [],
    requests = [];
  class Socket extends EventTarget {
    readyState = 0;
    protocol = "binary";
    bufferedAmount = 0;
    binaryType = "blob";
    listeners = new Map();
    closes = 0;
    constructor(url, protocol) {
      super();
      this.url = url;
      this.bufferedAmount = mode.bufferedAmount ?? 0;
      assert.equal(protocol, "binary");
      sockets.push(this);
      if (!mode.noOpen)
        queueMicrotask(() => {
          this.readyState = 1;
          if (mode.badProtocol) this.protocol = "wrong";
          if (mode.badUrl) this.url = "ws://other.invalid/";
          this.dispatchEvent(new Event("open"));
        });
    }
    addEventListener(type, listener) {
      super.addEventListener(type, listener);
      const s = this.listeners.get(type) ?? new Set();
      s.add(listener);
      this.listeners.set(type, s);
    }
    removeEventListener(type, listener) {
      super.removeEventListener(type, listener);
      this.listeners.get(type)?.delete(listener);
    }
    emit(bytes) {
      this.dispatchEvent(
        new MessageEvent("message", {
          data:
            typeof bytes === "string" ? bytes : Uint8Array.from(bytes).buffer,
        }),
      );
    }
    send(bytes) {
      if (mode.sendError) throw Error("private socket write");
      assert(bytes instanceof Uint8Array);
      const text = new TextDecoder().decode(bytes),
        [method, url] = text.split("\r\n")[0].split(" "),
        sequence = /CSeq: (\d+)/.exec(text)[1];
      requests.push({ method, url, text });
      if (mode.silent === method || mode.silent === "all") return;
      let fields = {},
        body = "";
      if (method === "DESCRIBE") {
        body = sdp;
        fields = {
          "Content-Type": "application/sdp",
          "Content-Base": mode.base ?? "rtsp://127.0.0.1:8086/",
        };
      }
      if (method === "SETUP")
        fields = {
          Transport: mode.transport ?? "RTP/AVP/TCP;unicast;interleaved=6-9",
          Session: mode.session ?? "selected-session;timeout=1",
        };
      if (method === "PLAY" && mode.driftSession)
        fields.Session = "other-session";
      const r = response(
        mode.badCseq
          ? "999"
          : mode.padCseq
            ? sequence.padStart(4, "0")
            : sequence,
        body,
        fields,
        mode.status ?? 200,
      );
      if (method === "PLAY") this.emit(concat(r, ...(mode.packets ?? [])));
      else this.emit(r);
    }
    close() {
      this.closes++;
      this.readyState = mode.stuckClose ? 2 : 3;
      if (!mode.stuckClose) this.dispatchEvent(new Event("close"));
    }
  }
  const factory = createNeonWebSocketStreamFactory({
    host: "127.0.0.1",
    socketFactory: (url, p) => new Socket(url, p),
    timeoutMs: 100,
    closeTimeoutMs: 20,
    keepAlive: false,
    ...options,
  });
  return {
    factory,
    sockets,
    requests,
    open: (selected = sensor, signal = new AbortController().signal) =>
      factory(selected, signal),
  };
}
test("factory is inert,validates options and host/source pins before creating a socket", async () => {
  const m = mock();
  assert.equal(m.sockets.length, 0);
  assert.throws(() => mock({ maxQueuedPackets: 0 }), is("input"));
  assert.throws(() => mock({ host: "host:8086" }), is("input"));
  for (const patch of [
    { conn_type: "DIRECT" },
    { connected: false },
    { params: "camera=x\r\nInjected:yes" },
  ])
    await assert.rejects(m.open({ ...sensor, ...patch }), is("input"));
  await assert.rejects(m.open({ ...sensor, ip: "127.0.0.2" }), is("ownership"));
  await assert.rejects(m.open({ ...sensor, protocol: "wss" }), is("ownership"));
  await assert.rejects(m.open(sensor, AbortSignal.abort()), is("aborted"));
  assert.equal(m.sockets.length, 0);
});
test("negotiates explicit RTSP control/SDP,arbitrary nonconsecutive media channels and clean idempotent TEARDOWN", async () => {
  const m = mock(
      {},
      {
        packets: [
          interleaved(Uint8Array.of(1, 2), 9),
          interleaved(Uint8Array.of(3, 4), 6),
        ],
      },
    ),
    port = await m.open();
  assert.deepEqual(
    m.requests.map((r) => r.method),
    ["OPTIONS", "DESCRIBE", "SETUP", "PLAY"],
  );
  assert.match(m.requests[2].text, /interleaved=0-1/);
  assert.equal(m.requests[2].url, "rtsp://127.0.0.1:8086/trackID=1");
  assert.equal(port.descriptor.clockRate, 90000);
  assert.equal((await port.read()).kind, "rtcp");
  const r = await port.read();
  assert.equal(r.kind, "rtp");
  assert.deepEqual([...r.bytes], [3, 4]);
  const a = port.close(),
    b = port.close();
  assert.equal(a, b);
  assert.deepEqual(await a, { forced: false });
  assert.equal(m.requests.at(-1).method, "TEARDOWN");
  assert.equal(m.sockets[0].binaryType, "arraybuffer");
  assert.equal(port.stats().queuedBytes, 0);
  assert.equal(
    [...m.sockets[0].listeners.values()].reduce((n, s) => n + s.size, 0),
    0,
  );
});
test("omitted echoed channel pair retains the requested channels instead of guessing parity", async () => {
  const m = mock(
      {},
      {
        transport: "RTP/AVP/TCP;unicast;mode=\"PLAY\"",
        packets: [interleaved(Uint8Array.of(1), 0)],
      },
    ),
    p = await m.open();
  assert.equal((await p.read()).kind, "rtp");
  await p.close();
});
test("handshake URL/protocol,redirected controls,CSeq,session drift and unsupported transport fail closed", async () => {
  for (const [mode, code] of [
    [{ badProtocol: true }, "ownership"],
    [{ badUrl: true }, "ownership"],
    [{ base: "rtsp://other.invalid:8086/" }, "ownership"],
    [{ base: "rtsp://127.0.0.1:1234/" }, "ownership"],
    [{ badCseq: true }, "format"],
    [{ driftSession: true }, "ownership"],
    [{ transport: "RTP/AVP;unicast;client_port=1-2" }, "unsupported"],
    [{ transport: "RTP/AVP/TCP;multicast;interleaved=0-1" }, "unsupported"],
    [
      { transport: 'RTP/AVP/TCP;unicast;interleaved=0-1;mode="RECORD"' },
      "unsupported",
    ],
    [{ transport: "RTP/AVP/TCP;unicast;interleaved=1-1" }, "format"],
    [{ session: "x;timeout=0" }, "format"],
    [{ status: 403 }, "upstream"],
  ]) {
    const m = mock({}, mode);
    await assert.rejects(m.open(), is(code));
    assert.equal(m.sockets[0].readyState, 3);
  }
});
test("queue packet/byte limits and unknown channels are visible;there is no silent drop or reconnect", async () => {
  for (const [options, packets, code] of [
    [{ maxQueuedPackets: 1 }, [interleaved(), interleaved()], "capacity"],
    [{ maxQueuedBytes: 1024 }, [interleaved(new Uint8Array(900))], "capacity"],
    [{}, [interleaved(Uint8Array.of(1), 7)], "ownership"],
  ]) {
    const m = mock(options, { packets });
    await assert.rejects(m.open(), is(code));
    assert.equal(m.sockets.length, 1);
  }
});
test("pending reads are exclusive and wake on close or lifetime abort", async () => {
  const m = mock(),
    controller = new AbortController(),
    p = await m.open(sensor, controller.signal),
    pending = p.read(),
    check = assert.rejects(pending, is("aborted"));
  await assert.rejects(p.read(), is("busy"));
  controller.abort();
  await check;
  assert(p.closed);
  assert.equal((await p.close()).forced, true);
  const n = mock(),
    q = await n.open(),
    wait = q.read(),
    ended = assert.rejects(wait, is("closed"));
  await q.close();
  await ended;
});
test("whole startup/request deadlines and incomplete-record age do not renew on slow fragments", async () => {
  for (const mode of [{ noOpen: true }, { silent: "DESCRIBE" }]) {
    const m = mock({ timeoutMs: 15 }, mode);
    await assert.rejects(m.open(), is("deadline"));
  }
  const m = mock({ partialTimeoutMs: 20 }),
    p = await m.open(),
    waiting = assert.rejects(p.read(), is("deadline"));
  m.sockets[0].emit(encode("R"));
  await sleep(12);
  m.sockets[0].emit(encode("T"));
  await waiting;
  assert(p.closed);
  await p.close();
});
test("text/unsolicited control and failed writes are terminal and sanitized", async () => {
  const m = mock(),
    p = await m.open(),
    wait = assert.rejects(p.read(), is("format"));
  m.sockets[0].emit("not binary");
  await wait;
  await p.close();
  const n = mock(),
    q = await n.open();
  n.sockets[0].emit(response(999));
  assert(q.closed);
  await assert.rejects(q.read(), is("format"));
  await q.close();
  const bad = mock({}, { sendError: true });
  await assert.rejects(
    bad.open(),
    (e) => is("transport")(e) && !e.message.includes("private"),
  );
});
test("send backpressure is bounded and an uncooperative native close is reported forced with listeners released", async () => {
  const m = mock({ maxSendBytes: 128 }, { bufferedAmount: 128 });
  await assert.rejects(m.open(), is("capacity"));
  const n = mock({}, { stuckClose: true }),
    p = await n.open();
  assert.equal((await p.close()).forced, true);
  assert.equal(
    [...n.sockets[0].listeners.values()].reduce((sum, s) => sum + s.size, 0),
    0,
  );
});
test("keepalive is low-rate,never overlaps requests and stops after owned close", async () => {
  const m = mock({ keepAlive: true }),
    p = await m.open();
  await sleep(560);
  assert(m.requests.filter((r) => r.method === "OPTIONS").length >= 2);
  await p.close();
  const count = m.requests.length;
  await sleep(520);
  assert.equal(m.requests.length, count);
});
test("shared/open sockets are rejected without mutating or closing another stream", async () => {
  const m = mock(),
    p = await m.open(),
    shared = m.sockets[0],
    count = shared.closes;
  const other = createNeonWebSocketStreamFactory({
    host: "127.0.0.1",
    socketFactory: () => shared,
  });
  await assert.rejects(
    other(sensor, new AbortController().signal),
    is("ownership"),
  );
  assert.equal(shared.closes, count);
  assert.equal(p.closed, false);
  await p.close();
});

test("maximum16bit media record is preserved across chunk boundaries without requiring a decoder/backend", () => {
  const bytes = Uint8Array.from({ length: 65535 }, (_, i) => (i * 17) & 255),
    wire = interleaved(bytes, 255),
    p = createNeonRtspInterleavedDecoder(),
    events = [];
  for (let i = 0; i < wire.length; i += 8191)
    events.push(...p.push(wire.subarray(i, i + 8191)));
  p.finish();
  assert.equal(events.length, 1);
  assert.equal(events[0].channel, 255);
  assert.deepEqual(events[0].bytes, bytes);
  assert.throws(
    () => createNeonRtspInterleavedDecoder({ maxPacketBytes: 65536 }),
    is("input"),
  );
});
test("explicit secure scheme and canonical IPv6 host pins preserve separate RTSP target semantics", async () => {
  const m = mock(
      { host: "[::1]", secure: true },
      {
        base: "rtsp://[::1]:8086/",
        padCseq: true,
        transport: "RTP/AVP/TCP;unicast;interleaved=06-09",
        session: "selected-session;timeout=0001",
      },
    ),
    p = await m.open({ ...sensor, ip: "::1", protocol: "wss" });
  assert.equal(m.sockets[0].url, "wss://[::1]:8086/");
  assert.equal(m.requests[1].url, "rtsp://[::1]:8086/?camera=gaze");
  await p.close();
});
test("missing native host and constructor errors are lazy and sanitized", async () => {
  const native = Object.getOwnPropertyDescriptor(globalThis, "WebSocket");
  try {
    Object.defineProperty(globalThis, "WebSocket", {
      value: undefined,
      configurable: true,
    });
    const open = createNeonWebSocketStreamFactory({ host: "127.0.0.1" });
    await assert.rejects(
      open(sensor, new AbortController().signal),
      is("unsupported"),
    );
  } finally {
    if (native) Object.defineProperty(globalThis, "WebSocket", native);
    else delete globalThis.WebSocket;
  }
  const fail = createNeonWebSocketStreamFactory({
    host: "127.0.0.1",
    socketFactory() {
      throw Error("private constructor");
    },
  });
  await assert.rejects(
    fail(sensor, new AbortController().signal),
    (e) => is("transport")(e) && !e.message.includes("private"),
  );
});
