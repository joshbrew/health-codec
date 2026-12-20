import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import {
  createRdaDecoder,
  connectRda,
  brainProductsDevice,
  rdaMicrovolts,
  rdaMarkerEvents,
  RdaError,
} from "../dist/local/brainproducts.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  source,
  cat,
  envelope,
  start,
  data,
  marker,
  stop,
  RdaTestPort,
} from "./fixtures/rda.mjs";
const vectors = JSON.parse(
  await readFile(
    new URL("./fixtures/rda-reference.json", import.meta.url),
    "utf8",
  ),
).vectors;
const collect = (bytes, options = {}) => {
  const p = createRdaDecoder(options),
    out = [];
  p.feed(bytes, (x) => {
    out.push(x);
  });
  return { p, out };
};
const options = (port, extra = {}) => ({
  source,
  openPort: () => port,
  timeoutMs: 500,
  closeTimeoutMs: 100,
  ...extra,
});
const error = (code) => (e) => e instanceof RdaError && e.code === code;
const tick = () => new Promise((r) => setTimeout(r, 0));

test("independent Python source vectors preserve all channels, native values, scaling, markers and wrap", () => {
  for (const v of vectors) {
    const raw = Uint8Array.from(v.raw),
      { p, out } = collect(raw);
    assert.equal(createHash("sha256").update(raw).digest("hex"), v.sha256);
    assert.deepEqual(
      out.map((x) => x.kind),
      ["start", "data", "data", "stop"],
    );
    assert.deepEqual([...out[1].samples], v.samples);
    assert.deepEqual(
      rdaMicrovolts(out[1]).map((x) => [...x]),
      v.microvolts,
    );
    assert.equal(out[1].metadata.channelCount, v.channels);
    assert.equal(out[1].markers[1].points, 10);
    assert.equal(out[1].markers[1].channel, v.channels - 1);
    assert.deepEqual([...out[1].markers[1].raw.slice(-2)], [17, 34]);
    assert.equal(out[2].continuity.kind, "contiguous");
    assert.equal(out[2].blockNumber, 0);
    assert.equal(p.metadata(), undefined);
    p.finish();
    assert.equal(p.stats().allocatedBytes, 0);
  }
});
test("every byte split, one-byte fragments and coalesced messages decode identically", () => {
  const bytes = cat(start(), data(), stop());
  for (let cut = 1; cut < bytes.length; cut++) {
    const p = createRdaDecoder(),
      out = [];
    p.feed(bytes.subarray(0, cut), (v) => {
      out.push(v);
    });
    p.feed(bytes.subarray(cut), (v) => {
      out.push(v);
    });
    assert.equal(out.length, 3);
    assert.deepEqual([...out[1].samples], [1, 2, 3, 4]);
    p.finish();
  }
  const p = createRdaDecoder(),
    out = [];
  for (const b of bytes)
    p.feed(Uint8Array.of(b), (x) => {
      out.push(x);
    });
  assert.equal(out.length, 3);
});
test("callback credit stops on a message boundary; no retained output queue or borrowed Buffer memory", () => {
  const bytes = Buffer.from(cat(start(), data(), data({ block: 11 }))),
    p = createRdaDecoder(),
    out = [];
  const used = p.feed(bytes, (x) => {
    out.push(x);
    return false;
  });
  assert.equal(used, start().length);
  assert.equal(p.stats().pendingBytes, 0);
  p.feed(bytes.subarray(used), (x) => {
    out.push(x);
  });
  bytes.fill(0);
  assert.equal(out[0].raw[0], 142);
  assert.deepEqual([...out[1].samples], [1, 2, 3, 4]);
  assert.equal(out[1].markers[0].raw.buffer, out[1].raw.buffer);
});
test("published metadata cannot mutate parser state; original float bits and nonfinite values remain raw", () => {
  const bytes = data({ samples: [-0, NaN, Infinity, -Infinity] }),
    { p, out } = collect(start());
  out[0].raw.fill(0);
  assert.throws(() => {
    out[0].metadata.channels[0].resolutionMicrovolts = 99;
  }, TypeError);
  p.feed(bytes, (x) => {
    out.push(x);
  });
  assert(Object.is(out[1].samples[0], -0));
  assert(Number.isNaN(out[1].samples[1]));
  assert.equal(out[1].samples[2], Infinity);
  assert.deepEqual(out[1].raw, bytes);
});
test("ASCII preserves undecodable source text; explicit UTF8/Windows1252 do not guess encodings", () => {
  const bytes = start({ names: ["Cz", "é"] }),
    a = collect(bytes).out[0];
  assert.equal(a.metadata.channels[1].name, undefined);
  assert.equal(
    collect(bytes, { textEncoding: "utf-8" }).out[0].metadata.channels[1].name,
    "é",
  );
  const western = start({ names: ["Cz", Uint8Array.of(233)] });
  assert.equal(
    collect(western, { textEncoding: "windows-1252" }).out[0].metadata
      .channels[1].name,
    "é",
  );
  assert.equal(
    collect(western, { textEncoding: "utf-8" }).out[0].metadata.channels[1]
      .name,
    undefined,
  );
});
test("Start/Stop/restart and native NEWSTATE boundaries reset block evidence without inventing timestamps", () => {
  const { out } = collect(
    cat(
      start(),
      data({ block: 10 }),
      data({ block: 12 }),
      data({ block: 12 }),
      data({ block: 1 }),
      envelope(5, Uint8Array.of(1)),
      data({ block: 50 }),
      stop(),
      start(),
      data(),
    ),
  );
  assert.deepEqual(
    out.filter((x) => x.kind === "data").map((x) => x.continuity.kind),
    ["first", "gap", "duplicate", "backward-or-reset", "first", "first"],
  );
  assert.equal(out[2].continuity.missingBlocks, 1);
  assert.equal(out.at(-1).epoch, 2);
  assert.equal(out[5].kind, "opaque");
  assert.throws(() => collect(cat(start(), stop(), data())), error("format"));
  assert.throws(() => collect(data()), error("format"));
});
test("opaque INFO/impedance/keepalive/unknown payloads stay byte-exact; default float32 rejects integer data", () => {
  for (const type of [0, 5, 6, 7, 8, 9, 10000, 0xffffffff]) {
    const raw = envelope(type, Uint8Array.of(0, 255, 2)),
      p = collect(raw).out[0];
    assert.equal(p.nativeType, type);
    assert.equal(p.kind, "opaque");
    assert.deepEqual(p.raw, raw);
  }
  assert.throws(() => collect(envelope(2)), error("unsupported"));
});
test("bad GUID/lengths fail before large allocations, with no scanning or silent resynchronization", () => {
  for (const offset of [0, 1, 15]) {
    const bad = start();
    bad[offset] ^= 1;
    const p = createRdaDecoder();
    assert.throws(() => p.feed(bad, () => {}), error("format"));
    assert.equal(p.stats().allocatedBytes, 0);
    assert.equal(p.stats().closed, true);
  }
  for (const size of [0, 23, 0xffffffff]) {
    const bad = envelope(10000);
    new DataView(bad.buffer).setUint32(16, size, true);
    assert.throws(() => collect(bad), error(size < 24 ? "format" : "capacity"));
  }
});
test("channel/point/value/marker/string/message/fragment/record budgets are enforced", () => {
  const cases = [
    [start(), { maxChannels: 1 }],
    [start(), { maxStringBytes: 1 }],
    [cat(start(), data()), { maxPoints: 1 }],
    [cat(start(), data()), { maxSampleValues: 3 }],
    [cat(start(), data()), { maxMarkers: 0 }],
    [start(), { maxMessageBytes: 24 }],
    [cat(envelope(9), envelope(9)), { maxRecordsPerFeed: 1 }],
  ];
  for (const [raw, o] of cases)
    assert.throws(() => collect(raw, o), error("capacity"));
  const p = createRdaDecoder({ maxFragments: 1 });
  p.feed(start().subarray(0, 5), () => {});
  assert.throws(() => p.feed(start().subarray(5), () => {}), error("capacity"));
});
test("malformed Start fixed fields, resolutions, NULs, truncation and trailing bytes fail closed", () => {
  for (const [at, val] of [
    [28, 0],
    [28, NaN],
    [28, Infinity],
    [36, NaN],
    [36, Infinity],
  ]) {
    const bad = start();
    new DataView(bad.buffer).setFloat64(at, val, true);
    assert.throws(() => collect(bad), error("format"));
  }
  const bad = start();
  bad[bad.length - 1] = 65;
  assert.throws(() => collect(bad), error("format"));
  const extra = cat(start(), Uint8Array.of(0));
  new DataView(extra.buffer).setUint32(16, extra.length, true);
  assert.throws(() => collect(extra), error("format"));
  assert.throws(() => collect(envelope(1, new Uint8Array(4))), error("format"));
  assert.throws(() => collect(envelope(3, Uint8Array.of(0))), error("format"));
});
test("finite native resolution values are not turned into a validity decision; projection dimensions are bounded", () => {
  const p = collect(cat(start({ resolutions: [0, -2] }), data())).out[1];
  assert.deepEqual(
    rdaMicrovolts(p).map((v) => [...v]),
    [
      [0, 0],
      [-4, -8],
    ],
  );
  for (const bad of [
    { ...p, points: 0 },
    { ...p, samples: new Uint8Array(4) },
    { ...p, metadata: { ...p.metadata, channels: [] } },
    { ...p, metadata: { ...p.metadata, channelCount: 0 } },
  ])
    assert.throws(() => rdaMicrovolts(bad), error("input"));
});
test("marker bounds/size/channel/position/NULs are checked; native duration and extension bytes are preserved", () => {
  for (const m of [
    marker({ position: 2 }),
    marker({ channel: 2 }),
    marker({ channel: -2 }),
  ])
    assert.throws(
      () => collect(cat(start(), data({ markers: [m] }))),
      error("format"),
    );
  for (const size of [0, 17, 0xffffffff]) {
    const m = marker();
    new DataView(m.buffer).setUint32(0, size, true);
    assert.throws(
      () => collect(cat(start(), data({ markers: [m] }))),
      error("format"),
    );
  }
  const m = marker();
  m[m.length - 1] = 1;
  assert.throws(
    () => collect(cat(start(), data({ markers: [m] }))),
    error("format"),
  );
  const extra = cat(data(), Uint8Array.of(1));
  new DataView(extra.buffer).setUint32(16, extra.length, true);
  assert.throws(() => collect(cat(start(), extra)), error("format"));
  const a = collect(
    cat(
      start(),
      data({
        markers: [marker({ points: 0xffffffff, extra: Uint8Array.of(4, 5) })],
      }),
    ),
  ).out[1];
  assert.equal(a.markers[0].points, 0xffffffff);
});
test("invalid options/inputs, truncated EOF, callback reentrancy/errors and close release state", () => {
  for (const o of [
    { maxChannels: 0 },
    { maxMessageBytes: Infinity },
    { maxMarkers: -1 },
    { maxFragments: 0 },
    { maxRecordsPerFeed: 0 },
    { textEncoding: "guess" },
  ])
    assert.throws(() => createRdaDecoder(o), error("input"));
  const p = createRdaDecoder();
  assert.throws(() => p.feed(new Uint8Array(), () => {}), error("input"));
  if (typeof SharedArrayBuffer !== "undefined")
    assert.throws(
      () => p.feed(new Uint8Array(new SharedArrayBuffer(24)), () => {}),
      error("input"),
    );
  p.feed(start().subarray(0, 30), () => {});
  assert.equal(p.stats().pendingBytes, 30);
  assert.throws(() => p.finish(), error("format"));
  assert.equal(p.stats().allocatedBytes, 0);
  assert.throws(() => p.feed(start(), () => {}), error("closed"));
  const q = createRdaDecoder();
  assert.throws(
    () => q.feed(start(), () => q.feed(start(), () => {})),
    error("busy"),
  );
  assert.equal(q.stats().closed, true);
  const r = createRdaDecoder();
  r.feed(start(), () => r.close());
  assert.equal(r.stats().active, false);
});
test("native session pulls exactly one envelope, retains suffix ownership and never writes or drains ahead", async () => {
  const bytes = Buffer.from(cat(start(), data(), data({ block: 11 }))),
    port = new RdaTestPort([bytes]),
    c = await connectRda(options(port));
  assert.equal(port.reads, 0);
  const first = await c.read();
  assert.equal(first.packet.kind, "start");
  bytes.fill(0);
  assert.equal((await c.read()).packet.samples[0], 1);
  assert.equal((await c.read()).packet.blockNumber, 11);
  assert.equal(port.reads, 1);
  assert.equal(c.metadata().channelCount, 2);
  const report = await c.close();
  assert.equal(report.forced, false);
  assert.equal(report.nativeAcquisitionStopped, false);
  assert.equal(report.partialBytes, 0);
  assert.equal(c.stats().allocatedBytes, 0);
  assert.equal(port.closeCalls, 1);
  await c.close();
  assert.equal(port.closeCalls, 1);
});
test("common getters/streams preserve exact types, owner, markers and block-local canonical events", async () => {
  const port = new RdaTestPort([cat(start(), data(), data({ block: 11 }))]),
    board = createHealthApi({
      board: brainProductsDevice(options(port)),
    }).device("board");
  await board.start({});
  const eeg = await board.getEeg();
  assert.equal(eeg.status, "ok");
  assert.deepEqual([...eeg.data.eeg.samples], [1, 2, 3, 4]);
  assert.equal(eeg.raw.source.targetUserId, source.targetUserId);
  assert.equal(eeg.raw.clock, "block-relative-no-utc");
  const events = await board.getEvents();
  assert.equal(events.status, "ok");
  assert.equal(events.data.events[0].clock.kind, "sample");
  assert.equal(events.data.events[0].clock.index, 0);
  assert.equal(events.raw.packet.markers[0].description, "S  1");
  assert.equal(board.api.stats().delivered, 2);
  assert.equal(board.api.connection().metadata().channelCount, 2);
  await board.disconnect();
  assert.equal(port.closed, true);
});
test("marker event identifiers are owner/block specific; unknown text keeps native byte codes", () => {
  const p = collect(
      cat(
        start(),
        data({ markers: [marker({ type: Uint8Array.of(255), channel: 1 })] }),
      ),
    ).out[1],
    reading = {
      source,
      packet: p,
      receivedTimeMs: 1,
      receivedPacketIndex: 1,
      clock: "block-relative-no-utc",
    },
    a = rdaMarkerEvents(reading);
  assert.equal(a[0].code.system, "brainvision-rda-marker-type-bytes");
  assert.equal(a[0].code.value, "ff");
  assert.equal(a[0].channel, 1);
  assert.notEqual(
    a[0].clock.clockId,
    rdaMarkerEvents({ ...reading, receivedPacketIndex: 2 })[0].clock.clockId,
  );
});
test("exclusive native reads and lifetime abort wake pending reads and clean the owned transport", async () => {
  const port = new RdaTestPort(),
    abort = new AbortController(),
    c = await connectRda(options(port, { signal: abort.signal }));
  const reading = c.read();
  await tick();
  await assert.rejects(c.read(), error("busy"));
  abort.abort();
  await assert.rejects(reading, error("aborted"));
  assert.equal((await c.close()).forced, false);
  assert.equal(port.closed, true);
});
test("whole read deadline is not renewed by tiny fragments; immediate read loops yield for abort", async () => {
  const raw = start(),
    port = new RdaTestPort(
      [...raw].map((x) => Uint8Array.of(x)),
      { delay: 3 },
    ),
    c = await connectRda(options(port, { timeoutMs: 20 }));
  await assert.rejects(c.read(), error("deadline"));
  assert.equal(c.closed, true);
  const p = new RdaTestPort(
      [...envelope(9, new Uint8Array(20000))].map((x) => Uint8Array.of(x)),
    ),
    a = new AbortController(),
    s = await connectRda(options(p, { signal: a.signal }));
  setTimeout(() => a.abort(), 0);
  await assert.rejects(s.read(), error("aborted"));
  assert.ok(p.reads <= 128);
  assert.equal(s.closed, true);
});
test("invalid host chunks and exceptions close visibly without exposing arbitrary host errors", async () => {
  for (const chunk of [new Uint8Array(), new Uint8Array(33)]) {
    const p = new RdaTestPort([chunk]),
      s = await connectRda(options(p, { maxChunkBytes: 32 }));
    await assert.rejects(s.read(), error("capacity"));
    assert.equal(p.closed, true);
  }
  const p = new RdaTestPort();
  p.read = () => Promise.reject(Error("private host address"));
  const c = await connectRda(options(p));
  await assert.rejects(
    c.read(),
    (e) => error("transport")(e) && !e.message.includes("private"),
  );
});
test("borrowed/open ports are not closed; forced or unacknowledged cleanup retains a quarantine lease", async () => {
  const p = new RdaTestPort(),
    a = await connectRda(options(p));
  await assert.rejects(connectRda(options(p)), error("ownership"));
  assert.equal(p.closeCalls, 0);
  await a.close();
  const q = new RdaTestPort([], { forced: true }),
    c = await connectRda(options(q));
  assert.equal((await c.close()).forced, true);
  q.closed = false;
  await assert.rejects(connectRda(options(q)), error("ownership"));
  const r = new RdaTestPort([], { stuckClose: true }),
    s = await connectRda(options(r, { closeTimeoutMs: 10 }));
  assert.equal((await s.close()).forced, true);
  await assert.rejects(connectRda(options(r)), error("ownership"));
});
test("preabort does not open; late opening result is closed and no abandoned read is declared clean", async () => {
  const a = new AbortController();
  a.abort();
  let opens = 0;
  await assert.rejects(
    connectRda(
      options(new RdaTestPort(), {
        signal: a.signal,
        openPort: () => {
          opens++;
        },
      }),
    ),
    error("aborted"),
  );
  assert.equal(opens, 0);
  let resolve;
  const late = new RdaTestPort(),
    opening = connectRda(
      options(late, {
        timeoutMs: 10,
        closeTimeoutMs: 10,
        openPort: () =>
          new Promise((r) => {
            resolve = r;
          }),
      }),
    );
  await assert.rejects(opening, error("deadline"));
  resolve(late);
  await tick();
  assert.equal(late.closed, true);
  const p = new RdaTestPort();
  p.read = () => new Promise(() => {});
  const c = await connectRda(options(p, { timeoutMs: 10, closeTimeoutMs: 10 }));
  await assert.rejects(c.read(), error("deadline"));
  assert.equal((await c.close()).forced, true);
});
