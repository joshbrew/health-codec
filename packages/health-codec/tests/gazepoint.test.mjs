import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  GazepointError,
  decodeGazepointMessage as decode,
  createGazepointDecoder,
  encodeGazepointCommand as encode,
  gazepointReply,
  gazepointCommandIds,
  gazepointRecordFields,
  connectGazepoint,
  gazepointDevice,
  gazepointEvents,
} from "../dist/local/gazepoint.js";
import { createHealthApi } from "../dist/api/index.js";
import { BytePortError } from "../dist/local/ports.js";
const fixture = JSON.parse(
  await readFile(
    new URL("./fixtures/gazepoint-reference.json", import.meta.url),
    "utf8",
  ),
);
const bytes = (s) => new TextEncoder().encode(s),
  text = (b) => new TextDecoder().decode(b),
  source = {
    targetUserId: "u",
    connectionId: "c",
    deviceId: "gp3",
    transport: "tcp",
  };
const frame = fixture.record,
  record = () => decode(bytes(frame)),
  code = (expected) => (e) =>
    e instanceof GazepointError && e.code === expected;
function fake(onWrite = () => {}, options = {}) {
  let closed = false,
    waiting,
    reads = 0;
  const chunks = [],
    writes = [];
  const push = (s, receivedTimeMs = 123) => {
    const part = {
      bytes: typeof s === "string" ? bytes(s) : s,
      receivedTimeMs,
    };
    if (waiting) {
      const r = waiting;
      waiting = undefined;
      r.resolve(part);
    } else chunks.push(part);
  };
  const port = {
    ready: options.ready ?? Promise.resolve(),
    get closed() {
      return closed;
    },
    async read() {
      reads++;
      if (closed) throw new BytePortError("closed");
      if (chunks.length) return chunks.shift();
      return new Promise((resolve, reject) => (waiting = { resolve, reject }));
    },
    async write(b) {
      writes.push(text(b));
      await onWrite(text(b), push);
    },
    async close() {
      if (options.hangClose) return new Promise(() => {});
      closed = true;
      waiting?.reject(new BytePortError("closed"));
      waiting = undefined;
      return { forced: options.forced ?? false };
    },
  };
  return {
    port,
    push,
    writes,
    get reads() {
      return reads;
    },
  };
}
const opts = (f, extra = {}) => ({
  source,
  openPort: () => f.port,
  timeoutMs: 250,
  closeTimeoutMs: 20,
  ...extra,
});
test("independent XML fixture: baseline42 plus audited biometric fields, exact int64, raw extensions, invalid/offscreen values and units stay distinct", () => {
  const m = record();
  assert.equal(Object.keys(gazepointRecordFields).length, 66);
  assert.equal(Object.keys(m.data).length, 44);
  assert.deepEqual({ ...m.attributes }, fixture.attributes);
  assert.equal(m.data.TIME_TICK, 9223372036854775807n);
  assert.equal(m.data.BPOGX, -0.125);
  assert.equal(m.data.BPOGY, 1.25);
  assert.equal(m.data.BPOGV, 0);
  assert.equal(m.data.LPD, 14.5);
  assert.equal(m.data.LPUPILD, 0.0032);
  assert.equal(m.data.USER, 'A&B <mark> "tag"\nline');
  assert.equal(m.data.HRV, 1);
  assert.equal(m.attributes.HRV, "1");
  assert.deepEqual(m.raw, bytes(frame));
});
test("every byte split and exact pause/resume of coalesced records", () => {
  const raw = bytes(frame);
  for (let split = 0; split <= raw.length; split++) {
    const d = createGazepointDecoder(),
      out = [];
    d.feed(raw.subarray(0, split), (m) => out.push(m));
    d.feed(raw.subarray(split), (m) => out.push(m));
    assert.equal(out.length, 1);
    assert.deepEqual(out[0].raw, raw);
    assert.equal(d.stats().pendingBytes, 0);
  }
  const d = createGazepointDecoder(),
    both = bytes(frame + frame),
    out = [];
  const used = d.feed(both, (m) => {
    out.push(m);
    return false;
  });
  assert.equal(used, raw.length);
  d.feed(both.subarray(used), (m) => out.push(m));
  assert.equal(out.length, 2);
});
test("UTF8 fragmentation and numeric/quoted XML entities preserve user strings without DTD or expansion", () => {
  const d = createGazepointDecoder(),
    out = [],
    raw = bytes('<REC USER="µ😀&#xA;&apos;&quot;&gt;&lt;&amp;" />\r\n');
  for (const b of raw) d.feed(Uint8Array.of(b), (m) => out.push(m));
  assert.equal(out[0].data.USER, "µ😀\n'\"> <&".replace("> <", "><"));
  const command = encode("SET", "USER_DATA", { VALUE: 'µ😀\n"<&' });
  const attr = /VALUE="([^"]*)"/.exec(text(command))[1];
  assert.equal(
    decode(bytes(`<REC USER="${attr}" />\r\n`)).data.USER,
    'µ😀\n"<&',
  );
  assert.equal(
    decode(bytes('<REC USER="a\tb&#9;c" />\r\n')).data.USER,
    "a b\tc",
  );
});
test("malformed/unsafe XML and ambiguous duplicate attributes reject", () => {
  for (const s of [
    '<REC CNT="1" CNT="2" />\r\n',
    '<REC X="&external;" />\r\n',
    "<!DOCTYPE REC><REC/>\r\n",
    '<REC X="&#0;" />\r\n',
    '<REC X="&#xD800;" />\r\n',
    '<REC X="a&b" />\r\n',
    '<REC X="<" />\r\n',
    "<REC>\r\n",
    "<REC/>\n",
    '<REC USER="a\nb"/>\r\n',
    "<REC /junk/>\r\n",
    "<BAD/>\r\n",
    "<REC CNT=1 />\r\n",
    '<REC\u00a0CNT="1"/>\r\n',
    '<REC CNT\u2028="1"/>\r\n',
  ])
    assert.throws(() => decode(bytes(s)), code("format"), s);
  assert.throws(
    () =>
      decode(
        Uint8Array.of(60, 82, 69, 67, 32, 88, 61, 34, 255, 34, 47, 62, 13, 10),
      ),
    code("format"),
  );
});
test("invalid native scalars reject; absent/zero/invalid are distinct; signed64 edges remain exact", () => {
  for (const [k, v] of [
    ["TIME", "NaN"],
    ["TIME", "Infinity"],
    ["TIME", "0x10"],
    ["CNT", "1.5"],
    ["CNT", "9007199254740992"],
    ["LPV", "true"],
    ["LPV", "2"],
    ["TIME_TICK", "9223372036854775808"],
    ["TIME_TICK", "-9223372036854775809"],
    ["TIME_TICK", "1.5"],
  ])
    assert.throws(
      () => decode(bytes(`<REC ${k}="${v}"/>\r\n`)),
      code("format"),
    );
  assert.equal(
    decode(bytes('<REC TIME_TICK="-9223372036854775808" LPV="0" />\r\n')).data
      .TIME_TICK,
    -9223372036854775808n,
  );
  assert.deepEqual(decode(bytes("<REC/>\r\n")).data, {});
});
test("fixed framing bounds, sticky failure and byte-copy isolation", () => {
  const d = createGazepointDecoder({ maxMessageBytes: 32 });
  assert.throws(
    () => d.feed(bytes("x".repeat(33)), () => {}),
    code("capacity"),
  );
  assert.equal(d.stats().pendingBytes, 0);
  assert.throws(() => d.feed(bytes("<REC/>\r\n"), () => {}), code("closed"));
  const raw = bytes('<REC CNT="1"/>\r\n'),
    m = decode(raw);
  raw.fill(0);
  assert.equal(text(m.raw), '<REC CNT="1"/>\r\n');
  assert.equal(Object.getPrototypeOf(m.attributes), null);
  assert.throws(
    () => decode(new Uint8Array(new SharedArrayBuffer(64))),
    code("capacity"),
  );
});
test("all43 GET IDs and only36 writable IDs are typed and encoded with CRLF", () => {
  assert.equal(gazepointCommandIds.length, 43);
  for (const id of gazepointCommandIds)
    assert.equal(text(encode("GET", id)), `<GET ID="${id}" />\r\n`);
  const params = (id) =>
    id === "TRACKER_ID"
      ? { ACTIVE_ID: 1 }
      : id === "MARKER_PIX"
        ? { VALUE: 7.16, STATE: 1 }
        : id.startsWith("ENABLE_") ||
            ["CALIBRATE_START", "CALIBRATE_SHOW", "TRACKER_DISPLAY"].includes(
              id,
            )
          ? { STATE: 1 }
          : id === "SCREEN_SIZE"
            ? { X: -1920, Y: 0, WIDTH: 1920, HEIGHT: 1080 }
            : id === "CALIBRATE_ADDPOINT"
              ? { X: 0.5, Y: 0.5 }
              : ["CALIBRATE_CLEAR", "CALIBRATE_RESET"].includes(id)
                ? {}
                : { VALUE: id === "USER_DATA" ? "test" : 1 };
  const readonly = [
    "CALIBRATE_RESULT_SUMMARY",
    "TIME_TICK_FREQUENCY",
    "CAMERA_SIZE",
    "PRODUCT_ID",
    "SERIAL_ID",
    "COMPANY_ID",
    "API_ID",
  ];
  let writable = 0;
  for (const id of gazepointCommandIds)
    if (readonly.includes(id))
      assert.throws(() => encode("SET", id, params(id)), code("input"));
    else {
      assert.match(text(encode("SET", id, params(id))), /^<SET ID=/);
      writable++;
    }
  assert.equal(writable, 36);
});
test("command validation cannot inject attributes or coerce unsafe inputs", () => {
  for (const [id, p] of [
    ["ENABLE_SEND_DATA", { STATE: true }],
    ["ENABLE_SEND_DATA", { STATE: 1, extra: 2 }],
    ["CALIBRATE_TIMEOUT", { VALUE: 0 }],
    ["CALIBRATE_DELAY", { VALUE: -1 }],
    ["SCREEN_SIZE", { X: 0, Y: 0, WIDTH: 0, HEIGHT: 1 }],
    ["CALIBRATE_ADDPOINT", { X: NaN, Y: 0.5 }],
    ["USER_DATA", { VALUE: "\0" }],
    ["CALIBRATE_CLEAR", { STATE: 1 }],
  ])
    assert.throws(() => encode("SET", id, p), code("input"));
  assert.throws(() => encode("GET", '" BAD="1'), code("input"));
  assert.throws(
    () => encode("SET", "USER_DATA", { VALUE: "a".repeat(65536) }),
    code("capacity"),
  );
});
test("all audited ACK shapes incl mixed STATE/VALUE spelling, screen, time ticks, calibration lists", () => {
  const attrs = (id) =>
    id === "TRACKER_ID"
      ? 'ACTIVE_ID="1" MAX_ID="2" SEARCH="NONE"'
      : id === "MARKER_PIX"
        ? 'VALUE="7.16" STATE="1"'
        : id === "AAC_FILTER"
          ? 'VALUE="15"'
          : id.startsWith("ENABLE_") ||
              ["CALIBRATE_START", "CALIBRATE_SHOW", "TRACKER_DISPLAY"].includes(
                id,
              )
            ? 'STATE="1"'
            : id === "SCREEN_SIZE"
              ? 'X="-1920" Y="0" WIDTH="1920" HEIGHT="1080"'
              : id === "CAMERA_SIZE"
                ? 'WIDTH="752" HEIGHT="480"'
                : id === "TIME_TICK_FREQUENCY"
                  ? 'FREQ="4704405731611246592"'
                  : id === "CALIBRATE_RESULT_SUMMARY"
                    ? 'AVE_ERROR="19.43" VALID_POINTS="5"'
                    : id === "CALIBRATE_ADDPOINT"
                      ? 'PTS="1" X1=".5" Y1=".5"'
                      : ["CALIBRATE_CLEAR", "CALIBRATE_RESET"].includes(id)
                        ? 'PTS="0"'
                        : id === "CALIBRATE_TIMEOUT" || id === "CALIBRATE_DELAY"
                          ? 'VALUE="1.25"'
                          : 'VALUE="text"';
  for (const id of gazepointCommandIds) {
    const m = decode(bytes(`<ACK ID="${id}" ${attrs(id)} EXT="new"/>\r\n`)),
      r = gazepointReply(id, m);
    assert.equal(r.raw.attributes.EXT, "new");
    assert.ok(Object.keys(r.data).length);
  }
  assert.equal(
    gazepointReply(
      "CALIBRATE_START",
      decode(bytes('<ACK ID="CALIBRATE_START" VALUE="1"/>\r\n')),
    ).data.VALUE,
    1,
  );
  assert.throws(
    () =>
      gazepointReply(
        "ENABLE_SEND_DATA",
        decode(bytes('<ACK ID="ENABLE_SEND_DATA" STATE="1" VALUE="0"/>\r\n')),
      ),
    code("format"),
  );
  assert.throws(
    () =>
      gazepointReply(
        "TIME_TICK_FREQUENCY",
        decode(bytes('<ACK ID="TIME_TICK_FREQUENCY" FREQ="0"/>\r\n')),
      ),
    code("format"),
  );
});
test("native calibration points and complete indexed results retain invalid-eye flags and extensions", () => {
  const m = decode(
    bytes(
      '<CAL ID="CALIB_RESULT" CALX2=".5" CALY2=".6" LX2=".4" LY2=".5" LV2="0" RX2=".7" RY2=".8" RV2="1" FUTURE="yes"/>\r\n',
    ),
  );
  assert.deepEqual(m.data.points, [
    {
      index: 2,
      CALX: 0.5,
      CALY: 0.6,
      LX: 0.4,
      LY: 0.5,
      LV: 0,
      RX: 0.7,
      RY: 0.8,
      RV: 1,
    },
  ]);
  assert.equal(m.attributes.FUTURE, "yes");
  assert.equal(
    decode(bytes('<CAL ID="NEW_EVENT" CUSTOM="1"/>\r\n')).data.extension,
    true,
  );
  assert.throws(
    () => decode(bytes('<CAL ID="CALIB_RESULT" LX1=".5"/>\r\n')),
    code("format"),
  );
  assert.throws(
    () => decode(bytes('<CAL ID="CALIB_RESULT" LX257=".5"/>\r\n')),
    code("capacity"),
  );
});
test("session is inert on open; fragmented/interleaved command replies preserve REC/CAL order and receipt stamps", async () => {
  const f = fake((s, push) => {
      assert.match(s, /GET ID="PRODUCT_ID"/);
      push(
        frame +
          '<CAL ID="CALIB_START_PT" PT="1" CALX=".5" CALY=".5"/>\r\n<ACK ID="PROD',
        10,
      );
      push('UCT_ID" VALUE="GP3"/>\r\n' + frame, 20);
    }),
    c = await connectGazepoint(opts(f));
  assert.equal(f.reads, 0);
  assert.equal(f.writes.length, 0);
  const ack = await c.get("PRODUCT_ID");
  assert.equal(ack.data.VALUE, "GP3");
  assert.equal(c.stats().queuedMessages, 2);
  const a = await c.read(),
    b = await c.read(),
    d = await c.read();
  assert.equal(a.message.tag, "REC");
  assert.equal(b.message.tag, "CAL");
  assert.equal(d.message.tag, "REC");
  assert.deepEqual(
    [a.receivedMessageIndex, b.receivedMessageIndex, d.receivedMessageIndex],
    [0, 1, 3],
  );
  assert.deepEqual(
    [a.receivedTimeMs, b.receivedTimeMs, d.receivedTimeMs],
    [10, 10, 20],
  );
  assert.equal(c.stats().queuedBytes, 0);
  assert.equal((await c.close()).forced, false);
});
test("common selected getters use one authoritative data/raw shape and native .api", async () => {
  const f = fake((s, push) => {
    const id = /ID="([^"]+)"/.exec(s)[1];
    push(`<ACK ID="${id}" STATE="1"/>\r\n`);
    if (id === "ENABLE_SEND_DATA")
      push(
        frame +
          frame +
          '<CAL ID="CALIB_RESULT_PT" PT="1" CALX=".5" CALY=".5"/>\r\n',
      );
  });
  const api = createHealthApi({
      eyes: gazepointDevice(["gaze", "pupil", "events"], opts(f)),
    }),
    e = api.device("eyes");
  await e.start({});
  assert.equal(f.writes.length, 13);
  assert.ok(
    !f.writes.some((s) =>
      /CALIBRATE|SCREEN_SIZE|TRACKER_DISPLAY|CURSOR/.test(s),
    ),
  );
  const g = await e.getGaze(),
    p = await e.getPupil(),
    events = await e.getEvents();
  assert.equal(g.status, "ok");
  assert.equal(g.data.gaze.BPOGX, -0.125);
  assert.equal(g.data.gaze.BPOGV, 0);
  assert.equal(p.data.pupil.LPUPILD, 0.0032);
  assert.equal(events.raw.message.tag, "CAL");
  assert.equal(g.raw.message.data.TIME_TICK, 9223372036854775807n);
  assert.equal(e.specific, undefined);
  assert.equal((await e.getHeartRate()).status, "unsupported");
  await e.disconnect();
  assert.equal(e.api.lastCloseResult.nativeAcquisitionStopped, false);
});
test("single-reader/control exclusion fails busy without closing active operation", async () => {
  const f = fake(),
    c = await connectGazepoint(opts(f)),
    read = c.read();
  await assert.rejects(c.get("PRODUCT_ID"), code("busy"));
  assert.equal(c.closed, false);
  f.push(frame);
  await read;
  await c.close();
});
test("caller input errors send nothing and leave link usable", async () => {
  const f = fake(),
    c = await connectGazepoint(opts(f));
  assert.throws(() => c.set("API_ID", { VALUE: "x" }), code("input"));
  assert.equal(c.closed, false);
  assert.equal(f.writes.length, 0);
  f.push(frame);
  await c.read();
  await c.close();
});
for (const [name, reply, expected] of [
  ["NACK", '<NACK ID="PRODUCT_ID" ERROR="refused"/>\r\n', "nack"],
  ["wrong ACK", '<ACK ID="SERIAL_ID" VALUE="1"/>\r\n', "format"],
  ["invalid ACK", '<ACK ID="PRODUCT_ID"/>\r\n', "format"],
])
  test(`${name} closes ambiguous command link and retains fault reply`, async () => {
    const f = fake((s, push) => push(reply)),
      c = await connectGazepoint(opts(f));
    await assert.rejects(
      c.get("PRODUCT_ID"),
      (e) => e.code === expected && text(e.reply.raw) === reply,
    );
    assert.equal(c.closed, true);
    assert.equal(f.port.closed, true);
  });
test("refused state echo fails rather than advertising a ready stream", async () => {
  const f = fake((s, push) =>
      push('<ACK ID="ENABLE_SEND_DATA" STATE="0"/>\r\n'),
    ),
    c = await connectGazepoint(opts(f));
  await assert.rejects(c.set("ENABLE_SEND_DATA", { STATE: 1 }), code("format"));
  assert.equal(c.closed, true);
});
test("pending message count and byte limits fail closed without dropping silently", async () => {
  for (const extra of [{ maxPendingMessages: 1 }, { maxPendingBytes: 32 }]) {
    const f = fake((s, push) =>
        push(frame + frame + '<ACK ID="PRODUCT_ID" VALUE="GP3"/>\r\n'),
      ),
      c = await connectGazepoint(opts(f, extra));
    await assert.rejects(c.get("PRODUCT_ID"), code("capacity"));
    assert.equal(c.closed, true);
    assert.equal(c.stats().queuedMessages, 0);
  }
});
test("whole-operation deadline is not reset by slowly arriving fragments", async () => {
  const f = fake(),
    c = await connectGazepoint(opts(f, { timeoutMs: 25 }));
  let timer = setInterval(() => f.push("<"), 5);
  try {
    await assert.rejects(c.read(), code("deadline"));
    assert.equal(f.port.closed, true);
  } finally {
    clearInterval(timer);
  }
});
test("abort and close cancel waiting native I/O; close is idempotent and records discarded bytes", async () => {
  const abort = new AbortController(),
    f = fake(),
    c = await connectGazepoint(opts(f, { signal: abort.signal }));
  f.push("<REC ");
  const read = c.read();
  await new Promise((r) => setTimeout(r, 0));
  abort.abort();
  await assert.rejects(read, code("aborted"));
  const a = c.close(),
    b = c.close();
  assert.equal(a, b);
  assert.equal((await a).discardedBytes, 5);
  assert.equal(c.stats().pendingBytes, 0);
});
test("owned port cannot be stolen; clean close permits reuse only when host explicitly reopens", async () => {
  const f = fake(),
    a = await connectGazepoint(opts(f));
  await assert.rejects(connectGazepoint(opts(f)), code("ownership"));
  assert.equal(f.port.closed, false);
  await a.close();
});
test("forced/unsettled close quarantines the port and reports the uncertain native state", async () => {
  const f = fake(() => {}, { hangClose: true }),
    c = await connectGazepoint(opts(f, { closeTimeoutMs: 5 }));
  const r = await c.close();
  assert.equal(r.forced, true);
  assert.equal(r.portClosed, false);
  await assert.rejects(connectGazepoint(opts(f)), code("ownership"));
});
test("late-open ownership is cleaned after abort without stealing an already leased object", async () => {
  const abort = new AbortController(),
    f = fake();
  let open;
  const p = connectGazepoint({
    ...opts(f),
    signal: abort.signal,
    openPort: () => new Promise((r) => (open = r)),
  });
  await new Promise((r) => setTimeout(r, 0));
  abort.abort();
  await assert.rejects(p, code("aborted"));
  open(f.port);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(f.port.closed, true);
});
test("oversized/shared/nonfinite host chunks and transport faults terminate with canonical errors", async () => {
  for (const part of [
    { bytes: new Uint8Array(64), receivedTimeMs: NaN },
    { bytes: new Uint8Array(new SharedArrayBuffer(64)), receivedTimeMs: 1 },
    { bytes: new Uint8Array(65), receivedTimeMs: 1 },
  ]) {
    const f = fake(),
      c = await connectGazepoint(opts(f, { maxChunkBytes: 64 }));
    f.push(part.bytes, part.receivedTimeMs);
    await assert.rejects(c.read(), code("capacity"));
  }
  const f = fake();
  f.port.read = async () => {
    throw new BytePortError("transport");
  };
  const c = await connectGazepoint(opts(f));
  await assert.rejects(c.read(), code("transport"));
});
test("host-pinned setup rejects retargeting before opening; selection is snapshotted and getters stay selective", async () => {
  const f = fake(),
    metrics = ["gaze"],
    api = createHealthApi({ g: gazepointDevice(metrics, opts(f)) }),
    g = api.device("g");
  metrics.push("pupil");
  assert.equal((await g.getPupil()).status, "unsupported");
  await assert.rejects(
    g.start({ source: { targetUserId: "other" } }),
    (e) => e.result.status === "source-error" && e.result.code === "ownership",
  );
  assert.equal(f.writes.length, 0);
  assert.equal(f.reads, 0);
});
test("one canonical event model retains native raw data and does not invent a calibration timestamp", () => {
  const b = {
    source,
    receivedTimeMs: 999,
    receivedMessageIndex: 7,
    clock: "native-relative-and-cpu-ticks-not-utc",
    message: decode(
      bytes('<CAL ID="CALIB_START_PT" PT="1" CALX=".5" CALY=".5"/>\r\n'),
    ),
  };
  const cal = gazepointEvents(b);
  assert.equal(cal.done, false);
  assert.equal(cal.raw[0], b);
  assert.deepEqual(cal.data.events[0].clock, {
    kind: "sample",
    index: 7,
    clockId: JSON.stringify(["c", "gp3"]) + ":received-message-order",
  });
  assert.equal(cal.data.events[0].code.value, "CALIB_START_PT");
  const user = gazepointEvents({ ...b, message: record() });
  assert.equal(user.data.events[0].clock.value, 9223372036854775807n);
  assert.equal(user.data.events[0].clock.unit, "cpu-tick");
  assert.equal(user.data.events[0].code.value, fixture.attributes.USER);
  const time = gazepointEvents({
    ...b,
    message: decode(bytes('<REC USER="marker" TIME=".25"/>\r\n')),
  });
  assert.equal(time.data.events[0].clock.kind, "device");
  assert.equal(time.data.events[0].clock.value, 0.25);
  assert.deepEqual(
    gazepointEvents({ ...b, message: decode(bytes('<REC CNT="1"/>\r\n')) }).data
      .events,
    [],
  );
});
test("immediately ready fragmented native reads yield so cancellation cannot be starved", async () => {
  const abort = new AbortController(),
    f = fake();
  let pulls = 0;
  f.port.read = async () => {
    pulls++;
    return { bytes: Uint8Array.of(32), receivedTimeMs: 1 };
  };
  const c = await connectGazepoint(
    opts(f, { signal: abort.signal, maxMessageBytes: 65536, timeoutMs: 1000 }),
  );
  const p = c.read();
  setTimeout(() => abort.abort(), 0);
  await assert.rejects(p, code("aborted"));
  assert.ok(pulls <= 256);
  assert.equal(f.port.closed, true);
});
