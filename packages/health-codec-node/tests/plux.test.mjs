import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import {
  connectPlux,
  pluxAcquisition,
  pluxDevice,
  pluxEvents,
  PluxError,
} from "../src/plux.mjs";
import { createHealthApi } from "health-codec/api";
import { encodeHealthWire, decodeHealthWire } from "health-codec/rpc/wire";
import { pythonPath } from "./plux-test-runtime.mjs";
const modulePath = fileURLToPath(
    new URL("./fixtures/plux.py", import.meta.url),
  ),
  source = {
    targetUserId: "u",
    connectionId: "c",
    deviceId: "plux",
    transport: "native",
  },
  acquisition = {
    baseFreq: 1000,
    sources: [
      { port: 3, freqDivisor: 2 },
      { port: 9, chMask: 3 },
    ],
  },
  code = (c) => (e) => e instanceof PluxError && e.code === c,
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
let next = 0x20;
const options = (extra = {}) => ({
  pythonPath,
  modulePath,
  path: "BTH00:11:22:33:44:" + (next++ % 200).toString(16).padStart(2, "0"),
  timeoutMs: 2000,
  closeTimeoutMs: 1000,
  ...extra,
});
async function open(t, o = {}) {
  const c = await connectPlux(options(o));
  t.after(() => c.close());
  return c;
}
test("source layouts retain requested order,multi-derivation masks,native divisors and ADC widths", () => {
  const a = pluxAcquisition(acquisition);
  assert.deepEqual(
    a.columns.map((c) => [c.port, c.channel, c.freqDivisor]),
    [
      [3, 0, 2],
      [9, 0, 1],
      [9, 1, 1],
    ],
  );
  assert.equal(a.columns[0].sampleRateHz, 500);
  for (const a of [
    { baseFreq: 0, sources: [{ port: 1 }] },
    { baseFreq: 1000, sources: [{ port: 1, chMask: 3 }] },
    { baseFreq: 1000, sources: [{ port: 9, chMask: 0 }] },
    { baseFreq: 1000, sources: [{ port: 1 }, { port: 1 }] },
  ])
    assert.throws(() => pluxAcquisition(a), code("input"));
});
test("real isolated Python callbacks preserve tuple order,UInt16/UInt64,held values and native metadata on one thread", async (t) => {
  const c = await open(t, { expected: { uid: "fixture-uid", productID: 258 } });
  assert.equal(c.backend.version, "1.10");
  assert.equal(await c.getBattery(), -1);
  const sensors = await c.getSensors();
  assert.ok(sensors instanceof Map);
  assert.equal(
    sensors.get(3).characteristics.futureInteger,
    9223372036854775807n,
  );
  assert.deepEqual([...sensors.get(3).measurCalib], [0, 255]);
  assert.equal(sensors.get(3).productionTime.utcOffsetSeconds, null);
  await c.start(acquisition);
  await wait(25);
  const b = await c.read({ maxFrames: 16 });
  assert.ok(b.samples instanceof Uint16Array);
  assert.ok(b.sequences instanceof BigUint64Array);
  assert.equal(b.channelCount, 3);
  assert.ok(b.frameCount > 2);
  assert.equal(b.samples[0], 3);
  assert.equal(b.samples[3], 3);
  assert.equal(b.samples[1], 9);
  assert.equal(b.samples[4], 266);
  assert.equal(b.clock, "native-frame-sequence-no-utc");
  assert.equal((await c.close()).forced, false);
});
test("common source-pinned getters preserve raw tuples while marking held lower-rate samples", async () => {
  const d = pluxDevice(
      {
        ecg: [{ port: 3, channel: 0 }],
        nirs: [
          { port: 9, channel: 0 },
          { port: 9, channel: 1 },
        ],
        events: true,
      },
      { ...options(), source, acquisition },
    ),
    e = createHealthApi({ e: d }).device("e");
  await e.start({});
  try {
    await wait(20);
    const r = await e.getEcg();
    assert.equal(r.status, "ok");
    assert.deepEqual(
      [...r.data.ecg.channels[0].updated.slice(0, 4)],
      [1, 0, 1, 0],
    );
    assert.equal(r.data.ecg.channels[0].unit, "adc-count");
    assert.equal(r.raw.samples.length, r.raw.frameCount * 3);
    assert.equal(
      r.raw.events.some((e) => e.nativeType === "CalibrationData"),
      true,
    );
    assert.equal(
      pluxEvents(r.raw, source).data.events[0].clock.value,
      9007199254740997n,
    );
    const describe = await e.command("describe");
    assert.equal(describe.status, "ok");
    assert.ok(describe.data.sensors instanceof Map);
  } finally {
    await e.disconnect();
  }
  assert.equal(e.api.lastCloseResult.processExited, true);
  assert.equal(e.api.lastCloseResult.stopReturned, true);
  assert.equal(e.api.lastCloseResult.internalRecordingStopped, false);
});
test("MemoryDev reads preserve source calendar,exact session size and schedules;busy reads never stop acquisition", async (t) => {
  const c = await open(t, { deviceClass: "MemoryDev" });
  assert.equal((await c.getTime()).microsecond, 456789);
  assert.equal((await c.getSessions())[0].nFrames, 9007199254740997n);
  const nativeSource = (await c.getSessions())[0].sources[0];
  assert.equal(nativeSource.nativeType, "SessionSource");
  assert.equal(nativeSource.sensor.clas, 9);
  assert.equal(nativeSource.properties.nativeUnit, "adc-count");
  assert.equal((await c.getSchedules())[0].running, false);
  assert.equal(await c.getMemoryUsed(), 123);
  await c.start(acquisition);
  await assert.rejects(c.getSessions(), code("busy"));
  assert.equal(c.closed, false);
  await c.stop();
  await c.read({ maxFrames: 4096 });
  assert.equal((await c.getSessions()).length, 1);
});
test("SignalsDev rejects memory-only methods without closing or touching an unavailable SDK method", async (t) => {
  const c = await open(t);
  await assert.rejects(c.getTime(), code("unsupported"));
  assert.equal(await c.getNumChannels(), 0);
  assert.equal(c.closed, false);
});
test("canonical wire exact native integers,Maps,typed bytes and clock-bearing events survive transport again", async (t) => {
  const c = await open(t);
  await c.start(acquisition);
  await wait(20);
  const b = await c.read();
  const r = decodeHealthWire(
    encodeHealthWire({ sensors: await c.getSensors(), batch: b }),
  );
  assert.ok(r.sensors instanceof Map);
  assert.equal(
    r.sensors.get(9).characteristics.futureInteger,
    9223372036854775807n,
  );
  assert.ok(r.batch.samples instanceof Uint16Array);
  assert.equal(
    pluxEvents(r.batch, source).data.events[0].code.value,
    "DigInUpdate",
  );
});
test("sequence evidence reports forward gaps,repeats and resets without guessed wrap,zero fill or UTC", async (t) => {
  const c = await open(t, { path: "BTH00:11:22:33:44:11" });
  await c.start(acquisition);
  await wait(20);
  const b = await c.read({ maxFrames: 6 });
  assert.deepEqual([...b.sequences], [0n, 1n, 2n, 6n, 6n, 1n]);
  assert.deepEqual(
    b.discontinuities.map((d) => d.kind),
    ["forward-gap", "non-increasing", "non-increasing"],
  );
});
test("queue overflow is visible and terminates producer instead of silently overwriting", async (t) => {
  const c = await open(t, {
    path: "BTH00:11:22:33:44:12",
    maxBufferedFrames: 4,
  });
  await c.start(acquisition).catch((error) => assert.ok(code("overflow")(error)));
  await wait(30);
  await assert.rejects(c.read(), code("overflow"));
  assert.equal(c.closed, true);
});
test("malformed native frame widths and8bit overflow close the owned process", async (t) => {
  for (const suffix of ["14", "18"]) {
    const c = await open(t, { path: "BTH00:11:22:33:44:" + suffix });
    await c.start({ baseFreq: 1000, sources: [{ port: 3, nBits: 8 }] }).catch((error) => assert.ok(code("schema")(error)));
    await wait(20);
    await assert.rejects(c.read(), code("schema"));
    assert.equal(c.closed, true);
  }
});
test("one pending method rejects another without interleaving SDK calls", async (t) => {
  const c = await open(t, {
    path: "BTH00:11:22:33:44:15",
    receiveTimeoutMs: 100,
  });
  await c.start(acquisition);
  const read = c.read();
  await assert.rejects(c.getBattery(), code("busy"));
  await read;
  assert.equal(c.closed, false);
});
test("abort and deadlines terminate a blocked constructor and quarantine uncertain native ownership", async () => {
  const o = options({
    path: "BTH00:11:22:33:44:13",
    timeoutMs: 60,
    closeTimeoutMs: 50,
  });
  await assert.rejects(connectPlux(o), code("deadline"));
  await assert.rejects(connectPlux(o), code("ownership"));
  const a = new AbortController(),
    p = connectPlux(
      options({ path: "BTH00:11:22:33:45:13", signal: a.signal }),
    );
  setTimeout(() => a.abort(), 30);
  await assert.rejects(p, code("aborted"));
});
test("second normalized Bluetooth selector cannot steal/close the active owner;clean close releases lease", async (t) => {
  const o = options(),
    c = await connectPlux(o);
  t.after(() => c.close());
  await assert.rejects(
    connectPlux({ ...o, path: o.path.slice(3).toLowerCase() }),
    code("ownership"),
  );
  assert.equal(await c.getBattery(), -1);
  const report = await c.close();
  assert.equal(report.forced, false);
  assert.equal(report.stopReturned, false);
  const again = await connectPlux(o);
  await again.close();
});
test("native identity mismatch cannot start acquisition or become a ready common source", async () => {
  await assert.rejects(
    connectPlux(options({ expected: { uid: "other" } })),
    code("ownership"),
  );
});
test("missing SDK/explicit version mismatch fail before device touch and allow a corrected retry", async () => {
  const o = options();
  await assert.rejects(
    connectPlux({
      ...o,
      modulePath: join(tmpdir(), "missing-plux-module.pyd"),
    }),
    code("backend-missing"),
  );
  const c = await connectPlux(o);
  await c.close();
  const v = options();
  await assert.rejects(
    connectPlux({ ...v, expectedSdkVersion: "0.0" }),
    code("backend-version"),
  );
  const good = await connectPlux(v);
  await good.close();
});
test("invalid paths/runtime/identity/source mappings fail before starting a process", async () => {
  for (const extra of [
    { pythonPath: "python" },
    { modulePath: "plux.pyd" },
    { path: "BTH*" },
    { path: "/dev/../tty0" },
    { receiveTimeoutMs: 0 },
    { signal: {} },
    { expected: { whatever: "x" } },
  ])
    await assert.rejects(connectPlux(options(extra)), code("input"));
  assert.throws(
    () =>
      pluxDevice(
        { eeg: [{ port: 8, channel: 0 }] },
        { ...options(), source, acquisition },
      ),
    code("input"),
  );
  const d = pluxDevice(
      { eeg: [{ port: 3, channel: 0 }] },
      { ...options(), source, acquisition },
    ),
    e = createHealthApi({ e: d }).device("e");
  await assert.rejects(e.start({ path: "other" }));
});
test("SDK receive loop remains stopped and performs no sample pulls until explicitly started", async (t) => {
  const c = await open(t);
  await wait(30);
  const b = await c.read();
  assert.equal(b.frameCount, 0);
  assert.equal(b.active, false);
  assert.equal(b.acquisition, undefined);
  assert.equal((await c.close()).stopReturned, false);
});

test("stopped buffered data blocks restart without closing;draining permits a new epoch", async (t) => {
  const c = await open(t);
  await c.start(acquisition);
  await wait(15);
  const stopped = await c.stop();
  assert.ok(stopped.bufferedFrames > 0);
  await assert.rejects(c.start(acquisition), code("busy"));
  assert.equal(c.closed, false);
  const old = await c.read({ maxFrames: 4096 });
  assert.equal(old.active, false);
  assert.equal(old.epoch, 1);
  await c.start(acquisition);
  assert.equal((await c.read()).epoch, 2);
  await c.close();
  assert.equal(c.diagnostics().active, false);
});

test("invalid batch arguments do not terminate a healthy process", async (t) => {
  const c = await open(t);
  for (const input of [null, 2, [], { maxFrames: 0 }])
    await assert.rejects(c.read(input), code("input"));
  assert.equal(await c.getBattery(), -1);
});

test("abort during a hung native operation rejects promptly and quarantines uncertain ownership", async (t) => {
  const a = new AbortController(),
    o = options({
      path: "BTH00:11:22:33:44:19",
      signal: a.signal,
      closeTimeoutMs: 100,
    });
  const c = await connectPlux(o);
  t.after(() => c.close());
  const p = c.getBattery();
  setTimeout(() => a.abort(), 20);
  await assert.rejects(p, code("aborted"));
  assert.equal((await c.close()).forced, true);
  await assert.rejects(
    connectPlux({ ...o, signal: undefined }),
    code("ownership"),
  );
});

test("quiet native acquisition services stop/close using only the owner thread", async (t) => {
  const c = await open(t, {
    path: "BTH00:11:22:33:44:15",
    receiveTimeoutMs: 10,
  });
  await c.start(acquisition);
  assert.equal((await c.read()).frameCount, 0);
  assert.equal((await c.close()).forced, false);
});

test("Python uses the existing canonical wire for command values,special floats and typed output with explicit graph limits", () => {
  const script = `import sys,struct
sys.path.insert(0,sys.argv[1])
from health_wire import encode,decode,Typed
incoming=decode(sys.stdin.buffer.read())
cycle=[]
cycle.append(cycle)
failures=[]
for value,maximum in [(cycle,8388608),({'large':'x'*100},16)]:
 try: encode(value,maximum)
 except ValueError as e: failures.append(str(e))
sys.stdout.buffer.write(encode({'incoming':incoming,'special':[float('nan'),float('inf'),-float('inf'),-0.0],'typed':Typed('f64',struct.pack('<ddd',1.25,float('nan'),-0.0)),'failures':failures}))
`;
  const r = spawnSync(
    pythonPath,
    [
      "-I",
      "-B",
      "-c",
      script,
      fileURLToPath(new URL("../src/transports/process/python", import.meta.url)),
    ],
    {
      input: encodeHealthWire({
        exact: 9007199254740997n,
        bytes: Uint8Array.of(0, 255),
        empty: undefined,
      }),
      windowsHide: true,
      timeout: 3000,
    },
  );
  assert.equal(r.status, 0, r.stderr?.toString());
  const value = decodeHealthWire(r.stdout);
  assert.equal(value.incoming.exact, 9007199254740997n);
  assert.deepEqual([...value.incoming.bytes], [0, 255]);
  assert.equal(value.incoming.empty, null); // command-subset undefined becomes Python None
  assert.equal(Number.isNaN(value.special[0]), true);
  assert.equal(value.special[1], Infinity);
  assert.equal(value.special[2], -Infinity);
  assert.equal(Object.is(value.special[3], -0), true);
  assert.ok(value.typed instanceof Float64Array);
  assert.equal(Number.isNaN(value.typed[1]), true);
  assert.equal(Object.is(value.typed[2], -0), true);
  assert.deepEqual([...value.failures], ["cycle", "capacity"]);
});
