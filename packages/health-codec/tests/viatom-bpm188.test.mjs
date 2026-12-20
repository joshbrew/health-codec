import test from "node:test";
import assert from "node:assert/strict";
import * as bpm from "../dist/local/viatom/bpm188.js";
import * as all from "../dist/local/viatom.js";
import * as air from "../dist/local/viatom/airbp.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import {
  bpmFrame,
  bpmInfo,
  bpmRecord,
  bpmHistory,
  bpmPeer,
} from "./fixtures/viatom-bpm188.mjs";
const commands = (p) => p.requests.map((r) => r.command),
  decode = (code, payload) =>
    bpm.createViatomBpm188Decoder().push(bpmFrame(code, payload))[0],
  tick = () => new Promise((r) => setTimeout(r, 0)),
  handle = (definition) => createHealthApi({ d: definition }).device("d");
test("isolated BPM entry shares canonical aggregate factory/error and exposes its distinct reviewed GATT", () => {
  assert.strictEqual(bpm.createViatomBpm188, all.createViatomBpm188);
  assert.strictEqual(bpm.ViatomError, all.ViatomError);
  assert.equal(
    bpm.viatomBpm188Gatt.service,
    "000018f0-0000-1000-8000-00805f9b34fb",
  );
  assert.notEqual(bpm.viatomBpm188Gatt.service, air.viatomAirBpGatt.service);
});
test("literal request vectors match INFO/state/history and reject every time/start/stop/unknown control", () => {
  assert.deepEqual(
    [...bpm.encodeViatomBpm188Request(3)],
    [2, 64, 220, 1, 171, 54],
  );
  assert.deepEqual(
    [...bpm.encodeViatomBpm188Request(24)],
    [2, 64, 220, 1, 178, 47],
  );
  assert.deepEqual(
    [...bpm.encodeViatomBpm188Request(23)],
    [2, 64, 220, 5, 177, 0, 0, 0, 0, 40],
  );
  for (let n = 0; n < 256; n++)
    if (![3, 23, 24].includes(n))
      assert.throws(() => bpm.encodeViatomBpm188Request(n));
});
test("all byte splits and coalescing preserve XOR frames,original message bytes and mapped SDK kinds", () => {
  const packets = [
      bpmFrame(0xab, bpmInfo()),
      bpmFrame(0x00, Uint8Array.of(255)),
      bpmFrame(0xb3, bpmRecord({ uid: 1 })),
    ],
    input = Uint8Array.from(packets.flatMap((p) => [...p]));
  for (let i = 0; i <= input.length; i++) {
    const d = bpm.createViatomBpm188Decoder(),
      rows = [...d.push(input.slice(0, i)), ...d.push(input.slice(i))];
    assert.deepEqual(
      rows.map((r) => r.command),
      [3, 25, 23],
    );
    assert.deepEqual(
      rows.map((r) => r.raw),
      packets,
    );
    assert.equal(rows[2].messageCodeRaw, 179);
    assert.equal(d.bufferedBytes, 0);
  }
});
test("native content length accepts1..127 only and malformed header/direction/XOR is terminal", () => {
  for (const n of [0, 128, 255])
    assert.throws(() =>
      bpm.createViatomBpm188Decoder().push(Uint8Array.of(2, 64, 221, n)),
    );
  for (const size of [0, 1, 14, 126]) {
    const b = bpmFrame(0xb2, new Uint8Array(size)),
      d = bpm.createViatomBpm188Decoder();
    assert.equal(d.push(b)[0].payload.length, size);
  }
  for (const at of [0, 1, 2, 10]) {
    const b = bpmFrame(0xab, bpmInfo());
    b[at] ^= 1;
    const d = bpm.createViatomBpm188Decoder();
    assert.throws(() => d.push(b));
    assert.throws(() => d.push(bpmFrame(0xab, bpmInfo())));
  }
  assert.throws(() =>
    bpm
      .createViatomBpm188Decoder()
      .push(new Uint8Array(new SharedArrayBuffer(6))),
  );
});
test("decoder bounds coalesced bursts and retains partial bytes without fake completion", () => {
  const d = bpm.createViatomBpm188Decoder(),
    b = bpmFrame(0x1c, bpmRecord());
  assert.deepEqual(d.push(b.slice(0, -1)), []);
  assert.equal(d.bufferedBytes, b.length - 1);
  const burst = Uint8Array.from(
    Array.from({ length: 257 }, () => [
      ...bpmFrame(0xb2, Uint8Array.of(2)),
    ]).flat(),
  );
  assert.throws(() => bpm.createViatomBpm188Decoder().push(burst));
});
test("INFO preserves unsigned/signed firmware views,date bytes and absence of serial identity", () => {
  const b = bpmInfo(),
    r = bpm.decodeViatomBpm188Info(b);
  assert.equal(r.version, "1.2");
  assert.equal(r.dateFields.valid, true);
  assert.equal(r.raw[5], 165);
  b.fill(0);
  assert.equal(r.raw[0], 1);
  const high = bpm.decodeViatomBpm188Info(Uint8Array.of(255, 128, 255, 2, 29));
  assert.equal(high.version, "255.128");
  assert.equal(high.sdkVersion, "-1.-128");
  assert.equal(high.dateFields.year, 2255);
  assert.equal(high.dateFields.sdkSignedYear, 1999);
  assert.equal("serial" in high, false);
  for (let n = 0; n < 5; n++)
    assert.throws(() => bpm.decodeViatomBpm188Info(new Uint8Array(n)));
});
test("BE16 record preserves full pressures/store ID,user flag,minute precision,invalid calendar and extension bytes", () => {
  const b = bpmRecord({
      sys: 65535,
      dia: 32768,
      store: 65535,
      pulse: 255,
      uid: 1,
    }),
    r = bpm.decodeViatomBpm188Record(b);
  assert.equal(r.systolicRaw, 65535);
  assert.equal(r.diastolicRaw, 32768);
  assert.equal(r.storeId, 65535);
  assert.equal(r.pulseRate, 255);
  assert.equal(r.irregularHrFlagRaw, 255);
  assert.equal(r.irregularHr, true);
  assert.equal(r.deviceUserIdRaw, 1);
  assert.equal(r.calendar.year, 2024);
  assert.equal(r.calendar.precision, "minute");
  assert.equal("second" in r.calendar, false);
  assert.equal(r.calendar.valid, true);
  assert.equal(r.raw[14], 165);
  assert.equal(
    bpm.decodeViatomBpm188Record(bpmRecord({ year: 23 })).calendar.valid,
    false,
  );
  for (let n = 0; n < 14; n++)
    assert.throws(() => bpm.decodeViatomBpm188Record(new Uint8Array(n)));
});
test("all unsigned16 pressure combinations follow the SDK fallback excluding reserved message codes", () => {
  const reserved = new Set([0xab, 0xb0, 0xb1, 0xb2, 0xb3, 0x1c, 0x3c]);
  for (let n = 0; n < 65536; n++) {
    const high = n >>> 8;
    if (reserved.has(high)) continue;
    const data = bpm.decodeViatomBpm188Data(
      decode(high, Uint8Array.of(n & 255)),
    );
    assert.equal(data.kind, "pressure");
    assert.equal(data.pressureRaw, n);
    assert.equal(data.unit, "native");
  }
});
test("all state/error codes and full record-shaped bank terminals retain unknown values without checksum-as-data bugs", () => {
  for (let n = 0; n < 256; n++) {
    const state = bpm.decodeViatomBpm188Data(decode(0xb2, Uint8Array.of(n)));
    assert.equal(state.codeRaw, n);
    assert.equal(state.state === null, n > 6);
    const error = bpm.decodeViatomBpm188Data(
      decode(0x3c, Uint8Array.of(9, 8, 7, 6, 5, n)),
    );
    assert.equal(error.codeRaw, n);
    assert.equal(error.error === null, n < 1 || n > 8);
  }
  assert.equal(
    bpm.decodeViatomBpm188Data(decode(0xb1, bpmRecord())).bankTerminal,
    false,
  );
  assert.equal(
    bpm.decodeViatomBpm188Data(decode(0xb3, bpmRecord())).bankTerminal,
    true,
  );
  for (let n = 0; n < 6; n++)
    assert.throws(() =>
      bpm.decodeViatomBpm188Data(decode(0x3c, new Uint8Array(n))),
    );
  assert.throws(() =>
    bpm.decodeViatomBpm188Data(decode(0xb2, new Uint8Array())),
  );
  assert.throws(() =>
    bpm.decodeViatomBpm188Data(decode(0xb3, new Uint8Array(13))),
  );
});
test("INFO-only native setup never writes clock/control/history;explicit state request retains raw and metadata identity limit", async () => {
  const p = bpmPeer(),
    c = bpm.createViatomBpm188(p.options);
  await c.ready;
  assert.deepEqual(commands(p), [3]);
  assert.equal(await c.read(), null);
  assert.equal(c.metadata().identity, "selected-link-and-firmware-only");
  assert.equal(c.metadata().automaticClockSync, false);
  assert.equal((await c.getState()).data.state, "measuring");
  await c.getInfo();
  assert.deepEqual(commands(p), [3, 24, 3]);
  assert.equal((await c.close()).linkClosed, true);
});
test("firmware/device pins and definition-time copies reject wrong source without leaking queued live data", async () => {
  for (const kind of ["version", "device"]) {
    const p = bpmPeer(),
      c = bpm.createViatomBpm188({
        ...p.options,
        ...(kind === "version"
          ? { expectedVersion: [9, 9] }
          : { expectedDeviceId: "wrong" }),
      });
    await assert.rejects(c.ready, (e) => e.code === "ownership");
    await c.close();
    assert.equal(p.state.closeCalls, 1);
  }
  const p = bpmPeer(),
    c = bpm.createViatomBpm188(p.options);
  p.options.expectedVersion[0] = 9;
  await c.ready;
  assert.equal(c.metadata().info.version, "1.2");
  await c.close();
});
test("native live FIFO preserves pressure/result/state/error,host receipt clocks and source without polling", async () => {
  const p = bpmPeer(),
    c = bpm.createViatomBpm188(p.options);
  await c.ready;
  p.emit(0, Uint8Array.of(123));
  p.emit(0x1c, bpmRecord({ uid: 1 }));
  p.emit(0xb2, Uint8Array.of(6));
  p.emit(0x3c, Uint8Array.of(0, 0, 0, 0, 0, 4));
  const rows = [await c.read(), await c.read(), await c.read(), await c.read()];
  assert.deepEqual(
    rows.map((r) => r.data.kind),
    ["pressure", "result", "state", "measurement-error"],
  );
  assert.equal(rows[0].frame.family, "bpm188");
  assert.equal(rows[0].clock.timeMs, rows[0].frame.receivedTimeMs);
  assert.equal(rows[0].source.targetUserId, "fixture-owner");
  assert.equal(await c.read(), null);
  assert.deepEqual(commands(p), [3]);
  await c.close();
});
test("two-bank history requires BOTH terminal records,keeps terminal rows/raw and supports repeated fresh requests", async () => {
  const p = bpmPeer(),
    c = bpm.createViatomBpm188(p.options);
  await c.ready;
  for (let i = 0; i < 2; i++) {
    const h = await c.readHistory();
    assert.equal(h.records.length, 4);
    assert.equal(h.complete, true);
    assert.equal(h.completion, "both-native-bank-terminals");
    assert.deepEqual(
      h.bankEnds.map((e) => e.data.record.deviceUserIdRaw),
      [0, 1],
    );
    assert.deepEqual(
      h.records.map((e) => e.data.record.storeId),
      [0x1234, 65535, 0x1235, 65534],
    );
    assert.equal(h.records[2].data.bankTerminal, true);
    assert.ok(h.receivedBytes > 0);
  }
  assert.deepEqual(commands(p), [3, 23, 23]);
  assert.equal((await c.close()).forced, false);
});
test("history allows reversed bank completion and interleaved live data without routing history into live getters", async () => {
  const p = bpmPeer({
      history: [
        [0xb3, bpmRecord({ uid: 1 })],
        [0, Uint8Array.of(44)],
        [0xb3, bpmRecord()],
      ],
    }),
    c = bpm.createViatomBpm188(p.options);
  await c.ready;
  const h = await c.readHistory();
  assert.equal(h.records.length, 2);
  assert.equal((await c.read()).data.pressureRaw, 44);
  assert.equal(await c.read(), null);
  await c.close();
});
test("missing-bank deadline cancels pending history and settles clean close rather than returning a partial success or false forced cleanup", async () => {
  const p = bpmPeer({ history: [[0xb3, bpmRecord()]] }),
    c = bpm.createViatomBpm188(p.options);
  await c.ready;
  await assert.rejects(
    c.readHistory({ timeoutMs: 15 }),
    (e) => e.code === "deadline",
  );
  const close = await c.close();
  assert.equal(close.linkClosed, true);
  assert.equal(close.forced, false);
  assert.equal(c.stats().historyActive, false);
  assert.equal(p.state.closeCalls, 1);
});
test("record/byte budgets,post-terminal data,unknown terminal bank,short markers and unsolicited history fail closed", async () => {
  for (const mode of [
    "records",
    "bytes",
    "after-end",
    "unknown",
    "short",
    "unsolicited",
  ]) {
    const history =
        mode === "after-end"
          ? [
              [0xb3, bpmRecord()],
              [0xb1, bpmRecord()],
            ]
          : mode === "unknown"
            ? [[0xb3, bpmRecord({ uid: 2 })]]
            : mode === "short"
              ? [[0xb3, new Uint8Array(13)]]
              : bpmHistory(),
      p = bpmPeer({ history }),
      c = bpm.createViatomBpm188(p.options);
    await c.ready;
    if (mode === "unsolicited") {
      p.emit(0xb1, bpmRecord());
      await assert.rejects(c.read());
    } else
      await assert.rejects(
        c.readHistory(
          mode === "records"
            ? { maxRecords: 1 }
            : mode === "bytes"
              ? { maxBytes: 1 }
              : {},
        ),
      );
    const close = await c.close();
    assert.equal(close.linkClosed, true);
    assert.equal(close.forced, false);
  }
});
test("history abort/explicit close/CRC faults reject the transfer and settle native close;concurrent query rejects busy", async () => {
  for (const mode of ["abort", "close", "crc"]) {
    const p = bpmPeer({ history: [] }),
      c = bpm.createViatomBpm188(p.options),
      abort = new AbortController();
    await c.ready;
    const pending = c.readHistory({ signal: abort.signal, timeoutMs: 1000 });
    await tick();
    await assert.rejects(c.getState(), (e) => e.code === "busy");
    if (mode === "abort") abort.abort();
    if (mode === "close") void c.close();
    if (mode === "crc") {
      const raw = bpmFrame(0xb3, bpmRecord());
      raw[raw.length - 1] ^= 1;
      p.emitRaw(raw);
    }
    await assert.rejects(pending);
    const close = await c.close();
    assert.equal(close.linkClosed, true);
    assert.equal(close.forced, false);
    assert.equal(p.state.closeCalls, 1);
  }
});
test("bounded live overflow,malformed result and unexpected time/INFO replies do not silently drop or normalize data", async () => {
  for (const mode of ["overflow", "result", "time", "info"]) {
    const p = bpmPeer(),
      c = bpm.createViatomBpm188({ ...p.options, maxBufferedFrames: 1 });
    await c.ready;
    if (mode === "overflow") {
      p.emit(0, Uint8Array.of(1));
      p.emit(0, Uint8Array.of(2));
    }
    if (mode === "result") p.emit(0x1c, new Uint8Array(13));
    if (mode === "time") p.emit(0xb0, new Uint8Array());
    if (mode === "info") p.emit(0xab, bpmInfo());
    await assert.rejects(c.read());
    const close = await c.close();
    assert.equal(close.linkClosed, true);
  }
});
test("distinct GATT and small writes work through structural browser/Capacitor link without querying another family service", async () => {
  const p = bpmPeer(),
    g = gattFixture("bpm188", bpm.viatomBpm188Gatt, { peer: p }),
    c = bpm.createViatomBpm188({
      ...p.options,
      openLink: undefined,
      device: g.device,
    });
  await c.ready;
  assert.equal(g.requested[0], bpm.viatomBpm188Gatt.service);
  assert.equal((await c.getState()).data.codeRaw, 2);
  assert.equal((await c.close()).linkClosed, true);
  assert.equal(g.device.gatt.connected, false);
  const q = bpmPeer();
  q.link.maxWriteBytes = 3;
  const d = bpm.createViatomBpm188(q.options);
  await d.ready;
  await d.readHistory();
  assert.ok(q.writes.every((b) => b.length <= 3));
  await d.close();
});
test("isolated families share native link lease and forced close quarantine across BPM/AirBP", async () => {
  const p = bpmPeer(),
    a = bpm.createViatomBpm188(p.options);
  await a.ready;
  const b = air.createViatomAirBp({
    ...p.options,
    profile: "airbp-sdk139",
    expectedInfo: {
      serial: "SYNTHETIC",
      branch: "SYNTH001",
      firmware: [1, 2, 3, 4],
      deviceType: 4,
    },
  });
  await assert.rejects(b.ready, (e) => e.code === "ownership");
  await b.close();
  assert.equal(p.state.closeCalls, 0);
  p.link.close = async () => ({ forced: true });
  await a.close();
  const c = bpm.createViatomBpm188(p.options);
  await assert.rejects(c.ready, (e) => e.code === "ownership");
  await c.close();
});
test("common live getters filter other user results in events/data/raw;untagged pressure/state stay explicit", async () => {
  const p = bpmPeer(),
    d = handle(
      bpm.viatomBpm188Device(
        {
          pressure: true,
          bloodPressure: true,
          heartRate: true,
          events: true,
          profile: true,
        },
        { ...p.options, deviceUserId: 1 },
      ),
    );
  await d.start({});
  p.emit(0, Uint8Array.of(123));
  assert.equal((await d.getPressure()).data.pressure.pressureRaw, 123);
  p.emit(0x1c, bpmRecord());
  p.emit(0x1c, bpmRecord({ uid: 1 }));
  const result = await d.getBloodPressure();
  assert.equal(result.data.bloodPressure.deviceUserIdRaw, 1);
  assert.equal(result.raw.data.record.deviceUserIdRaw, 1);
  p.emit(0x1c, bpmRecord({ uid: 1, pulse: 77 }));
  assert.equal((await d.getHeartRate()).data.heartRate.values[0], 77);
  p.emit(0x1c, bpmRecord());
  p.emit(0xb2, Uint8Array.of(6));
  const event = await d.getEvents();
  assert.equal(event.raw.data.kind, "state");
  assert.equal((await d.getProfile()).data.profile.selectedDeviceUserId, 1);
  assert.equal("specific" in d, false);
  await d.disconnect();
});
test("common finite history closes native link before exposure and excludes other-user rows/end-frame bodies from normalized/raw/profile", async () => {
  const p = bpmPeer(),
    d = handle(
      bpm.viatomBpm188HistoryDevice(
        { bloodPressure: true, heartRate: true, profile: true },
        { ...p.options, deviceUserId: 1, batchRecords: 1 },
      ),
    );
  await d.start({});
  assert.equal(p.state.closeCalls, 1);
  const m = (await d.getProfile()).data.profile;
  assert.equal(m.selectedRecords, 2);
  assert.equal("bankEnds" in m, false);
  const bp = await d.getBloodPressure();
  assert.equal(bp.data.bloodPressure.records[0].deviceUserIdRaw, 1);
  assert.equal(bp.raw.block.records.length, 1);
  assert.equal(bp.raw.block.records[0].data.record.deviceUserIdRaw, 1);
  assert.equal((await d.getHeartRate()).data.heartRate.values[0], 83);
  const tail = [];
  for await (const r of d.stream("bloodPressure")) tail.push(r);
  assert.equal(tail.length, 0);
  const api = d.api.connection();
  assert.equal(api.history().records.length, 4);
  assert.deepEqual(api.acquisition().bankTerminals, [0, 1]);
  assert.equal("bankEnds" in api.acquisition(), false);
  await d.disconnect();
});
test("finite history refuses incomplete/forced native cleanup and invalid device bank/history options before exposing data", async () => {
  for (const mode of ["missing", "forced"]) {
    const p = bpmPeer({
      history: mode === "missing" ? [[0xb3, bpmRecord()]] : bpmHistory(),
    });
    if (mode === "forced") p.link.close = async () => ({ forced: true });
    const d = handle(
      bpm.viatomBpm188HistoryDevice(
        { bloodPressure: true },
        { ...p.options, deviceUserId: 1, history: { timeoutMs: 15 } },
      ),
    );
    await assert.rejects(d.start({}));
    await d.disconnect();
  }
  const p = bpmPeer();
  for (const deviceUserId of [-1, 2, 255])
    assert.throws(() =>
      bpm.viatomBpm188HistoryDevice(
        { bloodPressure: true },
        { ...p.options, deviceUserId },
      ),
    );
  assert.throws(() =>
    bpm.viatomBpm188HistoryDevice(
      { ecg: true },
      { ...p.options, deviceUserId: 1 },
    ),
  );
  assert.throws(() =>
    bpm.viatomBpm188HistoryDevice(
      { bloodPressure: true },
      { ...p.options, deviceUserId: 1, history: { maxRecords: 0 } },
    ),
  );
  assert.throws(() =>
    bpm.createViatomBpm188({ ...p.options, expectedVersion: new Array(2) }),
  );
  assert.deepEqual(commands(p), []);
});
