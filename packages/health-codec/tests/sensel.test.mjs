import test from "node:test";
import assert from "node:assert/strict";
import {
  createSensel,
  senselDevice,
  decodeSenselFrame,
  decodeSenselReply,
  senselReadCommand,
  senselWriteCommand,
  SenselError,
} from "../dist/local/sensel.js";
import { openSerialBytePort } from "../dist/local/serial-port.js";
import { createHealthApi } from "../dist/api/index.js";
import { source, context, payload, fixture } from "./fixtures/sensel.mjs";
const code = (c) => (e) => e instanceof SenselError && e.code === c;
const open = (f) => ({
  ...f.options,
  openPort: (signal) =>
    openSerialBytePort(f.native, {
      baudRate: 115200,
      signal,
      timeoutMs: 500,
      closeTimeoutMs: 200,
    }),
});
test("native commands/replies use exact length/register/checksum and owned payload bytes", () => {
  assert.deepEqual([...senselReadCommand(38, 0)], [129, 38, 0]);
  assert.deepEqual(
    [...senselWriteCommand(37, Uint8Array.of(1))],
    [1, 37, 1, 1, 1],
  );
  assert.deepEqual(
    [...decodeSenselReply(Uint8Array.of(3, 15, 0, 2, 0, 65, 66, 131), 15, 0)],
    [65, 66],
  );
  assert.throws(
    () => decodeSenselReply(Uint8Array.of(1, 0, 1, 0, 5, 6), 0, 1),
    code("format"),
  );
});
for (let mask = 0; mask < 16; mask++)
  test(
    "frame content bitmask " +
      mask +
      " retains raw sections and exact native clocks",
    () => {
      const raw = payload({ mask }),
        r = decodeSenselFrame(raw, context);
      raw.fill(0);
      assert.equal(r.contentMask, mask);
      assert.equal(r.timestamp, 0xffffffff);
      assert.equal(r.raw[0], mask);
      if (mask & 1) {
        assert.equal(r.forceImage.rawCounts.length, 1269);
        assert.deepEqual([...r.forceImage.rawCounts.slice(0, 3)], [0, 16, 0]);
        assert.equal(r.forceImage.values[1], 2);
        assert.equal(r.forceImage.interpolation, "none");
      }
      if (mask & 2) {
        assert.deepEqual([...r.labels.values.slice(0, 3)], [2, 3, 255]);
      }
      if (mask & 8)
        assert.deepEqual([...r.accelerometer], [-32768, 4660, 32767]);
      if (mask & 4) {
        assert.equal(r.contacts[0].raw.peak.x, 20);
        assert.equal(r.contacts[0].peak.sdkX, 20 / 256);
        assert.equal(r.contacts[0].areaUnit, "native-unspecified");
      }
    },
  );
test("all16 optional contact layouts preserve signed deltas/angles and raw versus SDK-scaled peak", () => {
  for (let mask = 0; mask < 16; mask++) {
    const r = decodeSenselFrame(
        payload({ mask: 4, contactMask: mask }),
        context,
      ),
      c = r.contacts[0];
    assert.equal(r.contactMask, mask);
    assert.equal(Boolean(c.ellipse), Boolean(mask & 1));
    assert.equal(Boolean(c.deltas), Boolean(mask & 2));
    assert.equal(Boolean(c.box), Boolean(mask & 4));
    assert.equal(Boolean(c.peak), Boolean(mask & 8));
    if (c.deltas) {
      assert.equal(c.deltas.xMm, -1);
      assert.equal(c.raw.deltas.force, -16);
    }
    if (c.ellipse) assert.equal(c.ellipse.orientationDegrees, -2);
  }
});
test("high grid decodes exactly without upsampling or fallback", () => {
  const c = { ...context, compression: Uint8Array.of(0, 0, 93, 53, 2, 2) },
    r = decodeSenselFrame(payload({ high: true }), c);
  assert.equal(r.forceImage.rawCounts.length, 4929);
  assert.throws(() => decodeSenselFrame(payload(), c), code("format"));
});
test("truncation,trailing bytes,unsupported masks and run overruns fail within bounded bytes", () => {
  const valid = payload();
  for (let end = 0; end < valid.length; end++)
    assert.throws(() => decodeSenselFrame(valid.slice(0, end), context));
  assert.throws(
    () => decodeSenselFrame(Uint8Array.from([...valid, 0]), context),
    code("format"),
  );
  const b = valid.slice();
  b[0] = 128;
  assert.throws(() => decodeSenselFrame(b, context), code("unsupported"));
  assert.throws(
    () =>
      decodeSenselFrame(Uint8Array.of(1, 0, 0, 0, 0, 0, 3, 255, 255), context),
    code("format"),
  );
});
test("host-selected serial setup verifies model,returns identity,reads back configuration,and restores settings", async () => {
  const f = fixture({ chunks: 1 }),
    c = createSensel({ ...open(f), serial: undefined });
  await c.ready;
  const native = c.metadata();
  assert.equal(native.serial, f.options.serial);
  assert.equal(native.sensor.columns, 185);
  assert.equal(native.context.compression[2], 47);
  native.context.compression[2] = 0;
  assert.equal(c.metadata().context.compression[2], 47);
  const r = await c.read();
  assert.equal(r.kind, "frame");
  assert.equal(r.frame.forceImage.values[1], 2);
  assert.equal(r.continuity.counterDelta, null);
  assert.equal((await c.read()).continuity.counterDelta, 1);
  assert.deepEqual(await c.close(), {
    forced: false,
    portClosed: true,
    nativeAcquisitionStopped: true,
    settingsRestored: true,
  });
  assert.equal(f.registers.get(37)[0], 0);
  assert.equal(f.registers.get(35)[0], 0);
  assert.equal(f.registers.get(36)[0], 4);
  assert.equal(f.registers.get(75)[0], 1);
  assert.equal(f.state.closed, 1);
});
test("wrong serial and an already-scanning sensor are rejected before configuration writes", async () => {
  for (const [change, expected] of [
    [(f) => (f.options.serial = "OTHER"), "ownership"],
    [(f) => f.registers.set(37, Uint8Array.of(1)), "ownership"],
  ]) {
    const f = fixture();
    change(f);
    const c = createSensel(open(f));
    await assert.rejects(c.ready, code(expected));
    const report = await c.close();
    assert.equal(
      f.log.some((x) => x.command === 1),
      false,
    );
    assert.equal(report.nativeAcquisitionStopped, false);
  }
});
test("bad checksum and configuration drift fail setup and close the transport", async () => {
  for (const args of [{ badChecksum: true }, { corruptReadback: true }]) {
    const f = fixture(args),
      c = createSensel(open(f));
    await assert.rejects(c.ready);
    await c.close();
    assert.equal(c.closed, true);
    assert.equal(f.state.closed, 1);
  }
});
test("read-only native register access is serialized and scan-read cannot bypass acquisition cursor", async () => {
  const f = fixture(),
    c = createSensel(open(f));
  await c.ready;
  try {
    const pending = c.readRegister(64, 1);
    await assert.rejects(c.read(), code("busy"));
    assert.equal((await pending)[0], 16);
    assert.throws(() => c.readRegister(38, 0), code("input"));
  } finally {
    await c.close();
  }
});
test("generic getters and profile reads preserve raw data without an artificial pressure getter", async () => {
  const f = fixture(),
    d = createHealthApi({
      d: senselDevice(
        { force: true, accelerometer: true, events: true, profile: true },
        open(f),
      ),
    }).device("d");
  await d.start({});
  try {
    const p = await d.getProfile();
    assert.equal(p.raw.kind, "profile");
    assert.equal(f.state.frames, 0);
    const r = await d.getForce();
    assert.equal(r.status, "ok");
    assert.equal(r.data.force.image.unit, "sdk-grams");
    assert.equal(r.raw.kind, "frame");
    assert.equal(r.raw.frame.contacts[0].forceGrams, 10);
    const a = await d.getAccelerometer();
    assert.deepEqual([...a.data.accelerometer.values], [-32768, 4660, 32767]);
    const e = await d.getEvents();
    assert.equal(e.data.events.data.events[0].code.value, 1);
  } finally {
    await d.disconnect();
  }
  assert.equal(d.api.lastCloseResult.settingsRestored, true);
});
test("getter offerings must be requested in the native frame configuration", () => {
  const f = fixture();
  assert.throws(
    () => senselDevice({ accelerometer: true }, { ...open(f), contentMask: 4 }),
    code("input"),
  );
  assert.throws(
    () => senselDevice({ events: true }, { ...open(f), contentMask: 1 }),
    code("input"),
  );
});
test("whole open deadline and late-port cleanup are bounded", async () => {
  let release,
    closed = 0;
  const c = createSensel({
    ...fixture().options,
    timeoutMs: 5,
    closeTimeoutMs: 10,
    openPort: () => new Promise((r) => (release = r)),
  });
  await assert.rejects(c.ready, code("deadline"));
  const r = await c.close();
  assert.equal(r.forced, true);
  release({
    ready: Promise.resolve(),
    closed: false,
    read() {},
    write() {},
    async close() {
      closed++;
      return { forced: false };
    },
  });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(closed, 1);
});
test("counter rollover,skips and duplicate modulo values remain explicit without inventing acquisition continuity", async () => {
  const f = fixture(),
    c = createSensel(open(f));
  await c.ready;
  try {
    f.state.frames = 255;
    assert.equal((await c.read()).frame.rollingCounter, 255);
    const wrap = await c.read();
    assert.equal(wrap.continuity.counterDelta, 1);
    f.state.frames = 3;
    assert.equal((await c.read()).continuity.skippedLowerBound, 2);
    f.state.frames = 3;
    const repeat = await c.read();
    assert.equal(repeat.continuity.counterDelta, 0);
    assert.equal(repeat.continuity.ambiguous, true);
    assert.equal(repeat.continuity.skippedLowerBound, null);
  } finally {
    await c.close();
  }
});
test("borrowed active connection is rejected without closing or reconfiguring its owner", async () => {
  const f = fixture();
  let port;
  const a = createSensel({
    ...f.options,
    openPort: (signal) =>
      (port = openSerialBytePort(f.native, { baudRate: 115200, signal })),
  });
  await a.ready;
  try {
    const writes = f.log.filter((x) => x.command === 1).length,
      b = createSensel({ ...f.options, openPort: () => port });
    await assert.rejects(b.ready, code("ownership"));
    assert.equal((await b.close()).portClosed, false);
    assert.equal(port.closed, false);
    assert.equal(f.log.filter((x) => x.command === 1).length, writes);
    assert.equal((await a.read()).kind, "frame");
  } finally {
    await a.close();
  }
});
test("idle abort restores scan/settings before aborting the owned serial transport", async () => {
  const f = fixture(),
    ac = new AbortController(),
    c = createSensel({ ...open(f), signal: ac.signal });
  await c.ready;
  ac.abort();
  const r = await c.close();
  assert.equal(r.nativeAcquisitionStopped, true);
  assert.equal(r.settingsRestored, true);
  assert.equal(f.state.closed, 1);
  await assert.rejects(c.read(), code("aborted"));
  const initializing=fixture(),abortSetup=new AbortController();
  initializing.state.onRequest=(command,address)=>{if(command===1&&address===35)abortSetup.abort();};
  const opening=createSensel({...open(initializing),signal:abortSetup.signal});
  await assert.rejects(opening.ready,code('closed'));
  const report=await opening.close();
  assert.equal(report.settingsRestored,true);
  assert.equal(initializing.log.some(x=>x.command===1&&x.address===37&&x.raw[3]===1),false);
});
test("whole reply deadline cannot be reset by a slow byte trickle", async () => {
  let closed = false,
    reads = 0;
  const c = createSensel({
    ...fixture().options,
    timeoutMs: 15,
    closeTimeoutMs: 25,
    openPort: () => ({
      ready: Promise.resolve(),
      get closed() {
        return closed;
      },
      async write() {},
      async read() {
        reads++;
        await new Promise((r) => setTimeout(r, 5));
        return { bytes: Uint8Array.of(1), receivedTimeMs: 1 };
      },
      async close() {
        closed = true;
        return { forced: false };
      },
    }),
  });
  await assert.rejects(c.ready, code("deadline"));
  await c.close();
  assert.ok(reads < 8);
  assert.equal(closed, true);
});
