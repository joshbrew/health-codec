import test from "node:test";
import assert from "node:assert/strict";
import {
  openIntersonRfSource as open,
  intersonRfDevice,
} from "../dist/local/interson.js";
import { createHealthApi } from "../dist/api/index.js";
import { intersonSourceFixture as fixture } from "./interson-source-fixture.mjs";
const delay = (n) => new Promise((r) => setTimeout(r, n));
test("inert typed host setup/profile/imaging preserve source-specific shape and concrete native tools", async () => {
  for (const format of ["seemore-sdk1-rf", "simpli-array-sdk2-rf"]) {
    let opens = 0;
    const source = fixture({ format }),
      def = intersonRfDevice({
        format,
        open: (setup, signal) => {
          opens++;
          assert.deepEqual(setup, { owner: "selected" });
          assert.equal(signal.aborted, false);
          return source;
        },
      }),
      d = createHealthApi({ rf: def }).device("rf");
    assert.equal(opens, 0);
    await d.start({ owner: "selected" });
    assert.equal(opens, 1);
    const profile = await d.getProfile();
    assert.equal(
      profile.data.profile.lines,
      format === "seemore-sdk1-rf" ? 241 : 127,
    );
    assert.equal(source.nativeTool().reads, 0);
    const r = await d.getImaging();
    assert.equal(r.status, "ok");
    assert.equal(r.data.imaging.samples[0], -32768);
    assert.equal(r.raw.kind, "rf");
    assert.equal(d.api.connection().api.source(), source);
    assert.equal(d.api.connection().api.source().nativeTool().reads, 1);
    await d.disconnect();
    assert.equal(source.nativeTool().closes, 1);
  }
});
test("native DTO clocks,typed views and full backing aliases are owned without converting values", async () => {
  const backing = new ArrayBuffer(32),
    bytes = new Uint8Array(backing, 8, 8),
    words = new Uint16Array(backing, 8, 4),
    view = new DataView(backing, 8, 8);
  bytes.fill(255);
  const native = {
      ticks: 0xffffffffffffffffn,
      unit: "unresolved",
      nan: NaN,
      negativeZero: -0,
      missing: undefined,
      text: "\0\ud800",
      bytes,
      words,
      view,
      backing,
      list: [1, null, false, undefined],
    },
    source = fixture({ native }),
    c = await open({}, { format: source.format, open: () => source });
  const r = await c.read();
  bytes.fill(0);
  native.list[0] = 9;
  assert.equal(r.native.ticks, 0xffffffffffffffffn);
  assert.ok(Number.isNaN(r.native.nan));
  assert.ok(Object.is(r.native.negativeZero, -0));
  assert.equal(r.native.text, native.text);
  assert.equal(r.native.bytes[0], 255);
  assert.equal(r.native.words[0], 65535);
  assert.equal(r.native.view.getUint8(0), 255);
  assert.equal(r.native.list[0], 1);
  assert.equal(r.native.bytes.buffer, r.native.backing);
  assert.equal(r.native.words.buffer, r.native.backing);
  assert.equal(r.native.bytes.byteOffset, 8);
  assert.notEqual(r.native.backing, backing);
  assert.ok(Object.isFrozen(r.native));
  await c.close();
});
test("standard metadata numeric typed arrays preserve complete source storage", async () => {
  const arrays = [
    new Int8Array([-128]),
    new Uint8Array([255]),
    new Uint8ClampedArray([255]),
    new Int16Array([-32768]),
    new Uint16Array([65535]),
    new Int32Array([-2147483648]),
    new Uint32Array([0xffffffff]),
    new Float32Array([-0, NaN]),
    new Float64Array([Infinity, -Infinity, NaN]),
    new BigInt64Array([-1n]),
    new BigUint64Array([0xffffffffffffffffn]),
  ];
  const source = fixture({ native: arrays }),
    c = await open({}, { format: source.format, open: () => source }),
    r = await c.read();
  for (let i = 0; i < arrays.length; i++) {
    assert.equal(r.native[i].constructor, arrays[i].constructor);
    assert.deepEqual(
      new Uint8Array(r.native[i].buffer),
      new Uint8Array(arrays[i].buffer),
    );
  }
  await c.close();
});
test("metadata backing/string/node/depth budgets reject independently of RF size", async () => {
  for (const [native, limits] of [
    [{ text: "x".repeat(100) }, { maxNativeBytes: 16 }],
    [
      { view: new Uint8Array(new ArrayBuffer(4096), 0, 1) },
      { maxNativeBytes: 1024 },
    ],
    [Array.from({ length: 20 }, () => 1), { maxNativeNodes: 8 }],
    [[[[[1]]]], { maxNativeDepth: 2 }],
    [1n << 100000n, { maxNativeBytes: 1024 }],
  ]) {
    const source = fixture({ native }),
      c = await open(
        {},
        { format: source.format, open: () => source, ...limits },
      );
    await assert.rejects(c.read(), { code: "capacity" });
    assert.equal(c.closed, true);
    assert.equal(c.stats().framesRead, 0);
    assert.equal((await c.close()).forced, false);
  }
  const source = fixture();
  source.read = async () => ({ kind: "rf", data: source.data });
  const empty = await open(
    {},
    { format: source.format, open: () => source, maxNativeBytes: 0 },
  );
  assert.equal((await empty.read()).nativeRetainedBytes, 0);
  await empty.close();
});
test("cycles,accessors,shared buffers,class instances and sparse arrays reject without metadata getter execution", async () => {
  let gets = 0;
  const getter = {
      get nativeClock() {
        gets++;
        return 1;
      },
    },
    cycle = {};
  cycle.self = cycle;
  const weird = [];
  weird.length = 1;
  weird[4294967295] = 1;
  for (const native of [
    getter,
    cycle,
    new Date(),
    new Map(),
    new Uint8Array(new SharedArrayBuffer(8)),
    Array(1),
    weird,
  ]) {
    const source = fixture({ native }),
      c = await open({}, { format: source.format, open: () => source });
    await assert.rejects(c.read(), { code: "invalid-output" });
    await c.close();
  }
  assert.equal(gets, 0);
});
test("finite done/end states preserve the final frame and repeated EOF causes no source I/O", async () => {
  const source = fixture({ count: 1 }),
    c = await open({}, { format: source.format, open: () => source });
  const r = await c.read();
  assert.equal(r.done, true);
  assert.equal(r.frame.samples.at(-1), 32767);
  assert.equal((await c.read()).kind, "end");
  assert.equal((await c.read()).done, true);
  assert.equal(source.nativeTool().reads, 1);
  assert.equal(c.stats().cachedFrames, 0);
  await c.close();
  const empty = {
    format: "simpli-array-sdk2-rf",
    read: async () => ({ kind: "end" }),
    close() {},
  };
  const e = await open({}, { format: empty.format, open: () => empty });
  assert.equal((await e.read()).frame, null);
  assert.equal(e.stats().ended, true);
  await e.close();
});
test("opaque events and temporary empty pulls remain visible;imaging filtering is counted", async () => {
  const source = fixture();
  let step = 0;
  const read = source.read;
  source.read = async (signal) =>
    ++step === 1
      ? null
      : step === 2
        ? { kind: "event", native: { log: "unaltered", clock: -1n } }
        : read(signal);
  const d = createHealthApi({
    rf: intersonRfDevice({ format: source.format, open: () => source }),
  }).device("rf");
  await d.start({});
  const event = await d.getEvents();
  assert.equal(event.raw.kind, "event");
  assert.equal(event.data.events.native.clock, -1n);
  assert.equal(d.api.stats().emptyPulls, 1);
  const image = await d.getImaging();
  assert.equal(image.status, "ok");
  await d.disconnect();
  const another = fixture();
  let n = 0;
  const base = another.read;
  another.read = async (s) =>
    n++ === 0 ? { kind: "event", native: { log: 1 } } : base(s);
  const filtered = createHealthApi({
    rf: intersonRfDevice({ format: another.format, open: () => another }),
  }).device("rf");
  await filtered.start({});
  assert.equal((await filtered.getImaging()).status, "ok");
  assert.equal(filtered.api.stats().ignored, 1);
  await filtered.disconnect();
  const flooded = fixture();
  flooded.read = async () => ({ kind: "event", native: { log: 1 } });
  const bounded = createHealthApi({
    rf: intersonRfDevice({
      format: flooded.format,
      open: () => flooded,
      maxSkippedReadings: 1,
      emptyPollMs: 1,
      maxEmptyPollMs: 5,
    }),
  }).device("rf");
  await bounded.start({});
  const failure = await bounded.getImaging();
  assert.equal(failure.status, "source-error");
  assert.equal(failure.code, "capacity");
  assert.equal(bounded.api.stats().ignored, 2);
  await bounded.disconnect();
});
test("one native reader is leased;busy reads do not close the active source", async () => {
  const source = fixture();
  let release;
  source.read = () =>
    new Promise((r) => (release = () => r({ kind: "rf", data: source.data })));
  const c = await open({}, { format: source.format, open: () => source });
  const pending = c.read();
  await assert.rejects(c.read(), { code: "busy" });
  assert.equal(c.closed, false);
  release();
  assert.equal((await pending).frame.lines, 127);
  await c.close();
});
test("deadline and abort fence late source responses and report forced cleanup until they settle", async () => {
  for (const abort of [false, true]) {
    let release;
    const source = fixture();
    source.read = () =>
      new Promise(
        (r) => (release = () => r({ kind: "rf", data: source.data })),
      );
    const life = new AbortController(),
      c = await open(
        {},
        {
          format: source.format,
          open: () => source,
          timeoutMs: 15,
          closeTimeoutMs: 5,
        },
        life.signal,
      ),
      pending = c.read();
    if (abort) life.abort();
    await assert.rejects(pending, (e) =>
      ["aborted", "closed", "deadline"].includes(e.code),
    );
    assert.equal((await c.close()).forced, true);
    release();
    await delay(5);
    assert.equal(c.stats().framesRead, 0);
    assert.equal(source.nativeTool().closes, 1);
    assert.equal(c.closed, true);
  }
});
test("late open and failed source validation retain ownership and cleanup receipts", async () => {
  let release;
  const source = fixture(),
    life = new AbortController(),
    pending = open(
      {},
      {
        format: source.format,
        open: () => new Promise((r) => (release = () => r(source))),
        timeoutMs: 100,
        closeTimeoutMs: 5,
      },
      life.signal,
    );
  life.abort();
  await assert.rejects(
    pending,
    (e) => e.code === "aborted" && e.closeResult.forced,
  );
  release();
  await delay(5);
  assert.equal(source.nativeTool().closes, 1);
  const wrong = fixture({ format: "seemore-sdk1-rf" });
  await assert.rejects(
    open({}, { format: "simpli-array-sdk2-rf", open: () => wrong }),
    (e) => e.code === "invalid-output" && e.closeResult.forced === false,
  );
  assert.equal(wrong.nativeTool().closes, 1);
});
test("host-pinned format changes fail before a further native read", async () => {
  const source = fixture(),
    c = await open({}, { format: source.format, open: () => source });
  source.format = "seemore-sdk1-rf";
  await assert.rejects(c.read(), { code: "invalid-output" });
  assert.equal(source.nativeTool().reads, 0);
  assert.equal(source.nativeTool().closes, 1);
});
test("unknown source errors are sanitized and native forced-close receipts survive", async () => {
  const source = fixture();
  source.read = async () => {
    throw Error("private-path-token");
  };
  source.close = () => ({ forced: true });
  const c = await open({}, { format: source.format, open: () => source });
  await assert.rejects(
    c.read(),
    (e) => e.code === "source-error" && !e.message.includes("private"),
  );
  assert.deepEqual(await c.close(), { forced: true });
  assert.equal(c.api.lastCloseResult.forced, true);
});
test("strict factory/open/packet options reject getters,unknown fields and unsupported native packets", async () => {
  let calls = 0;
  const source = fixture(),
    options = {
      format: source.format,
      open: () => {
        calls++;
        return source;
      },
    };
  for (const extra of [
    {
      get timeoutMs() {
        throw Error("must not run");
      },
    },
    { maxNativeBytes: undefined },
    { maxNativeNodes: 0 },
    { maxSkippedReadings: 0 },
    { emptyPollMs: 0 },
    { emptyPollMs: 500, maxEmptyPollMs: 250 },
    { maxNativeDepth: 17 },
    { unrelated: true },
  ])
    assert.throws(
      () =>
        intersonRfDevice(
          Object.defineProperties(
            { ...options },
            Object.getOwnPropertyDescriptors(extra),
          ),
        ),
      { code: "input" },
    );
  assert.equal(calls, 0);
  for (const packet of [
    { kind: "rf", data: source.data, done: undefined },
    { kind: "end", data: source.data },
    { kind: "event" },
    { kind: "bogus" },
  ]) {
    const s = fixture();
    s.read = async () => packet;
    const c = await open({}, { format: s.format, open: () => s });
    await assert.rejects(c.read());
    assert.equal(c.closed, true);
  }
});
test("129 demanded frames create no prefetch,decoded history or implicit native controls", async () => {
  const source = fixture({ count: 129 }),
    d = createHealthApi({
      rf: intersonRfDevice({ format: source.format, open: () => source }),
    }).device("rf");
  await d.start({});
  assert.equal(source.nativeTool().reads, 0);
  let count = 0;
  for await (const r of d.stream("imaging")) {
    assert.equal(r.status, "ok");
    count++;
    assert.equal(source.nativeTool().reads, count);
  }
  assert.equal(count, 129);
  assert.equal(d.api.connection().stats().cachedFrames, 0);
  await d.disconnect();
  assert.equal(source.nativeTool().closes, 1);
});
test("failed opener cleanup remains unconfirmed through sanitization and common setup", async () => {
  const fail = () => {
    const error = Error("private native failure");
    Object.defineProperty(error, "closeResult", { value: { forced: true } });
    throw error;
  };
  await assert.rejects(
    open({}, { format: "simpli-array-sdk2-rf", open: fail }),
    (e) =>
      e.code === "source-error" &&
      e.closeResult.forced === true &&
      !e.message.includes("private"),
  );
  const device = createHealthApi({
    rf: intersonRfDevice({ format: "simpli-array-sdk2-rf", open: fail }),
  }).device("rf");
  await assert.rejects(device.start({}), { code: "source-error" });
  assert.equal(device.api.lastCloseResult.forced, true);
});
test("same definition cannot reopen unconfirmed native ownership;late clean release permits retry", async () => {
  const source = fixture(),
    base = source.read;
  let opens = 0,
    release;
  source.read = () =>
    new Promise((r) => (release = () => r({ kind: "rf", data: source.data })));
  const d = createHealthApi({
    rf: intersonRfDevice({
      format: source.format,
      open: () => {
        opens++;
        return source;
      },
      timeoutMs: 15,
      closeTimeoutMs: 5,
    }),
  }).device("rf");
  await d.start({});
  const old = d.api.connection();
  // The common pull layer reports native faults as source-error; the source
  // deadline/cleanup receipt remains available through its concrete API.
  assert.equal((await d.getImaging()).status, "source-error");
  await d.disconnect();
  assert.equal(old.api.cleanupConfirmed, false);
  await assert.rejects(d.start({}), { code: "source-error" });
  assert.equal(opens, 1);
  assert.equal(d.api.lastCloseResult.forced, true);
  release();
  await delay(5);
  assert.equal(old.api.cleanupConfirmed, true);
  assert.equal(old.api.lastCloseResult.forced, true);
  source.read = base;
  await d.start({});
  assert.equal(opens, 2);
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.forced, false);
  let openLate,
    attempts = 0;
  const late = fixture(),
    pendingDevice = createHealthApi({
      rf: intersonRfDevice({
        format: late.format,
        open: () =>
          ++attempts === 1
            ? new Promise((r) => (openLate = () => r(late)))
            : late,
        timeoutMs: 15,
        closeTimeoutMs: 5,
      }),
    }).device("rf");
  await assert.rejects(pendingDevice.start({}), { code: "source-error" });
  await assert.rejects(pendingDevice.start({}), { code: "source-error" });
  assert.equal(attempts, 1);
  openLate();
  await delay(5);
  await pendingDevice.start({});
  assert.equal(attempts, 2);
  await pendingDevice.disconnect();
});
