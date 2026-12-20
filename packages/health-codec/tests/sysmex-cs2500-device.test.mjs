import { test } from "node:test";
import assert from "node:assert/strict";
import {
  connectSysmexCs2500,
  sysmexCs2500Device,
  sysmexCs2500Results,
} from "../dist/clinical/sysmex-cs2500.js";
import { createHealthApi, consumeHealthStream } from "../dist/api/index.js";
import {
  AstmError,
  encodeAstmFrame,
  astmTextBytes,
} from "../dist/clinical/astm.js";
import { AstmTestPort, tick } from "./fixtures/astm-port.mjs";
import {
  cs2500Source,
  cs2500Capture,
  cs2500Frames,
  cs2500Application,
} from "./fixtures/cs2500-feed.mjs";
import { openSerialBytePort } from "../dist/local/serial-port.js";
const options = (port, more = {}) => ({
  source: cs2500Source,
  mode: "passive-tap",
  openPort: () => port,
  timeoutMs: 1000,
  closeTimeoutMs: 20,
  ...more,
});
const common = (o) =>
  createHealthApi({ lab: sysmexCs2500Device(o) }).device("lab");
const deferred = () => {
  let resolve;
  const promise = new Promise((r) => (resolve = r));
  return { promise, resolve };
};
test("direct typed feed retains exact native port,application/frame bytes and source clocks", async () => {
  const p = new AstmTestPort(cs2500Capture),
    c = await connectSysmexCs2500(options(p));
  try {
    assert.equal(c.api.port(), p);
    const b = await c.read();
    assert.equal(b.rawMessage, b.message.original);
    assert.deepEqual(b.rawMessage.raw, cs2500Application);
    assert.equal(b.source.targetUserId, "synthetic-owner");
    assert.equal(b.receivedTimeMs, 123);
    assert.equal(b.frames.length, 7);
    assert.equal(sysmexCs2500Results(b.message)[0].native.value.raw, "----.-");
    assert.equal(p.reads, 1);
    assert.equal(p.writes.length, 0);
  } finally {
    const r = await c.close();
    assert.equal(r.forced, false);
    assert.equal(r.nativeAcquisitionStopped, false);
    assert.equal(c.api.port(), p);
  }
});
test("common getters share one demand cursor,no prefetch and preserve native API/raw identity", async () => {
  const p = new AstmTestPort(Uint8Array.of(...cs2500Capture, ...cs2500Capture)),
    lab = common(options(p));
  await lab.start({});
  assert.equal(lab.api.connection().api.port(), p);
  try {
    const first = await lab.getEvents();
    assert.equal(first.status, "ok");
    assert.equal(first.data.events, first.raw.message);
    assert.deepEqual(first.raw.rawMessage.raw, cs2500Application);
    assert.equal(p.reads, 1);
    assert.equal(lab.api.stats().delivered, 1);
    await tick();
    assert.equal(lab.api.stats().pulls, 1);
    const second = await lab.getEvents();
    assert.equal(second.status, "ok");
    assert.equal(p.reads, 1);
    assert.equal(lab.api.stats().delivered, 2);
  } finally {
    await lab.disconnect();
  }
  assert.equal(lab.api.lastCloseResult.forced, false);
});
test("awaited stream callbacks hold back the next report and iterator return leaves disconnect ownership", async () => {
  const p = new AstmTestPort(Uint8Array.of(...cs2500Capture, ...cs2500Capture)),
    lab = common(options(p)),
    gate = deferred(),
    entered = deferred();
  await lab.start({});
  let calls = 0;
  const run = consumeHealthStream(lab.stream("events"), async (r) => {
    assert.equal(r.status, "ok");
    calls++;
    if (calls === 1) {
      entered.resolve();
      await gate.promise;
    }
    return false;
  });
  await entered.promise;
  assert.equal(lab.api.stats().delivered, 1);
  assert.equal(p.closed, false);
  gate.resolve();
  await run;
  assert.equal(calls, 1);
  assert.equal(p.closed, false);
  assert.equal(lab.api.stats().pulls, 1);
  await lab.disconnect();
});
test("direct and common reads reject overlaps without consuming another report", async () => {
  const p = new AstmTestPort(),
    c = await connectSysmexCs2500(options(p));
  const read = c.read();
  await assert.rejects(c.read(), (e) => e.code === "busy");
  p.push(cs2500Capture);
  await read;
  assert.equal(p.reads, 1);
  await c.close();
  const q = new AstmTestPort(),
    lab = common(options(q));
  await lab.start({});
  const pending = lab.getEvents();
  assert.equal((await lab.getEvents()).code, "busy");
  q.push(cs2500Capture);
  await pending;
  await lab.disconnect();
});
test("receiver protocol observation and frame acceptance complete before each ACK", async () => {
  const p = new AstmTestPort(cs2500Capture),
    gate = deferred(),
    entered = deferred();
  let protocols = 0,
    accepts = 0;
  const c = await connectSysmexCs2500(
    options(p, {
      mode: "receiver",
      onProtocol: async () => {
        protocols++;
      },
      acceptFrame: async (f, ctx) => {
        accepts++;
        assert.equal(ctx.source.targetUserId, "synthetic-owner");
        if (accepts === 1) {
          entered.resolve();
          await gate.promise;
        }
        f.raw.fill(0);
        return true;
      },
    }),
  );
  const read = c.read();
  await entered.promise;
  assert.deepEqual(
    p.writes.map((b) => b[0]),
    [6],
  );
  gate.resolve();
  const b = await read;
  assert.equal(b.message.profile, "sysmex-cs2500-us-3.01-e1394-97");
  assert.equal(accepts, 7);
  assert.equal(protocols, 8);
  assert.deepEqual(
    p.writes.map((b) => b[0]),
    Array(8).fill(6),
  );
  await c.close();
});
test("rejected frame can retry;duplicate does not rerun policy or duplicate the report", async () => {
  const p = new AstmTestPort(
    Uint8Array.of(
      5,
      ...cs2500Frames[0],
      ...cs2500Frames[0],
      ...cs2500Frames[0],
      ...cs2500Frames.slice(1).flatMap((f) => [...f]),
      4,
    ),
  );
  let count = 0;
  const c = await connectSysmexCs2500(
    options(p, { mode: "receiver", acceptFrame: () => ++count !== 1 }),
  );
  const b = await c.read();
  assert.equal(count, 8);
  assert.equal(b.diagnostics.policyRejections, 1);
  assert.equal(b.diagnostics.link.duplicateFrames, 1);
  assert.equal(p.writes[1][0], 21);
  assert.deepEqual(b.rawMessage.raw, cs2500Application);
  await c.close();
});
test("abort while awaiting policy cannot send a late ACK and retains forced cleanup until settlement", async () => {
  const p = new AstmTestPort(cs2500Capture),
    life = new AbortController(),
    gate = deferred(),
    entered = deferred();
  const c = await connectSysmexCs2500(
    options(p, {
      mode: "receiver",
      signal: life.signal,
      acceptFrame: async () => {
        entered.resolve();
        await gate.promise;
        return true;
      },
    }),
  );
  const read = c.read();
  await entered.promise;
  life.abort();
  await assert.rejects(read, (e) => e.code === "aborted");
  const receipt = await c.close();
  assert.equal(receipt.forced, true);
  assert.equal(p.writes.length, 1);
  gate.resolve();
  await tick();
  assert.equal(p.writes.length, 1);
  assert.equal((await c.close()).forced, true);
});
test("common caller lifecycle closes idle source and preserves native cleanup receipt", async () => {
  const p = new AstmTestPort(),
    life = new AbortController(),
    lab = common(options(p, { signal: life.signal }));
  await lab.start({});
  life.abort();
  await tick();
  await lab.disconnect();
  assert.equal(p.closed, true);
  assert.equal(lab.api.lastCloseResult.forced, false);
  assert.equal(lab.api.lastCloseResult.nativeAcquisitionStopped, false);
});
test("whole report timeout closes partial data;no empty EOF or fabricated result", async () => {
  const p = new AstmTestPort(Uint8Array.of(5, ...cs2500Frames[0])),
    c = await connectSysmexCs2500(options(p, { timeoutMs: 20 }));
  await assert.rejects(c.read(), (e) => e.code === "deadline");
  const r = await c.close();
  assert.equal(r.forced, false);
  assert.ok(r.applicationPartialBytes > 0);
  assert.equal(p.closed, true);
});
test("source projection failure closes the owned port and returns no partial typed report", async () => {
  const bytes = astmTextBytes("H|\\^&|||CN-6000||||||||E1394-97\rL|1|N\r"),
    p = new AstmTestPort(
      Uint8Array.of(5, ...encodeAstmFrame(1, bytes, "final"), 4),
    ),
    c = await connectSysmexCs2500(options(p));
  await assert.rejects(
    c.read(),
    (e) => e instanceof AstmError && e.code === "format",
  );
  assert.equal(p.closed, true);
  assert.equal((await c.close()).forced, false);
});
test("host option/source snapshots resist mutation;setup cannot retarget a connection", async () => {
  const p = new AstmTestPort(cs2500Capture),
    o = options(p, { source: { ...cs2500Source } }),
    lab = common(o);
  o.source.targetUserId = "changed";
  o.openPort = () => {
    throw Error("changed");
  };
  await assert.rejects(lab.start({ endpoint: "remote" }));
  await lab.start({});
  assert.equal(
    (await lab.getEvents()).raw.source.targetUserId,
    "synthetic-owner",
  );
  await lab.disconnect();
});
test("accessors,hidden or symbol controls,source overflow and invalid bounds reject before acquisition", async () => {
  let opens = 0,
    getters = 0;
  const base = options(new AstmTestPort(), {
    openPort: () => {
      opens++;
      throw Error("opened");
    },
  });
  for (const input of [
    { ...base, maxFrameTextBytes: 63994 },
    { ...base, source: { ...cs2500Source, transport: "bluetooth" } },
    { ...base, source: { ...cs2500Source, deviceId: "x".repeat(257) } },
    Object.defineProperty({ ...base }, "openPort", {
      get() {
        getters++;
        return base.openPort;
      },
    }),
    Object.defineProperty({ ...base }, "hidden", { value: undefined }),
    { ...base, [Symbol("hidden")]: undefined },
  ])
    await assert.rejects(connectSysmexCs2500(input), (e) => e.code === "input");
  for (const extra of [
    { maxRecords: 1 },
    { maxRecordBytes: 1 },
    { maxMessageFrames: 0 },
    { maxNativeFrameBytes: 0 },
    { timeoutMs: 0 },
  ])
    await assert.rejects(
      connectSysmexCs2500({ ...base, ...extra }),
      (e) => e instanceof AstmError,
    );
  assert.equal(opens, 0);
  assert.equal(getters, 0);
});
test("common frame source has exclusive ownership across native and vendor wrappers", async () => {
  const p = new AstmTestPort(cs2500Capture),
    c = await connectSysmexCs2500(options(p));
  await assert.rejects(
    connectSysmexCs2500(options(p)),
    (e) => e.code === "ownership",
  );
  assert.equal(p.closed, false);
  assert.equal(
    (await c.read()).message.profile,
    "sysmex-cs2500-us-3.01-e1394-97",
  );
  await c.close();
});
test("already-authorized Web Serial uses selected explicit UART and a passive common feed without writes", async () => {
  let uart,
    writes = 0;
  const native = {
    readable: null,
    writable: null,
    async open(o) {
      uart = o;
      this.readable = new ReadableStream({
        start: (c) => c.enqueue(cs2500Capture),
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
  const lab = common({
    ...options(undefined),
    openPort: (signal) =>
      openSerialBytePort(native, {
        baudRate: 9600,
        dataBits: 8,
        stopBits: 1,
        parity: "none",
        flowControl: "none",
        signal,
      }),
  });
  await lab.start({});
  assert.equal((await lab.getEvents()).status, "ok");
  assert.deepEqual(uart, {
    baudRate: 9600,
    dataBits: 8,
    stopBits: 1,
    parity: "none",
    flowControl: "none",
  });
  await lab.disconnect();
  assert.equal(writes, 0);
  assert.equal(lab.api.lastCloseResult.forced, false);
  assert.equal(native.readable, null);
});
test("failed native startup retains immutable forced cleanup evidence on the common API", async () => {
  const p = new AstmTestPort(),
    gate = deferred();
  p.ready = gate.promise;
  const lab = common(options(p, { timeoutMs: 10, closeTimeoutMs: 10 }));
  await assert.rejects(lab.start({}), { name: "HealthStartError" });
  const receipt = lab.api.lastCloseResult;
  assert.equal(receipt.forced, true);
  assert.equal(receipt.nativeAcquisitionStopped, false);
  assert.equal(Object.isFrozen(receipt), true);
  gate.resolve();
  await tick();
  assert.equal(lab.api.lastCloseResult, receipt);
  assert.equal(receipt.forced, true);
});
test("missing or accessor native cleanup flags cannot become confirmed cleanup", async () => {
  let invoked = 0;
  for (const report of [
    {},
    Object.defineProperty({}, "forced", {
      get() {
        invoked++;
        return false;
      },
    }),
  ]) {
    const p = new AstmTestPort();
    p.close = async () => {
      p.closed = true;
      return report;
    };
    const c = await connectSysmexCs2500(options(p));
    assert.equal((await c.close()).forced, true);
  }
  assert.equal(invoked, 0);
});
