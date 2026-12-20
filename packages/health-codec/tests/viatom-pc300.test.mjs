import test from "node:test";
import assert from "node:assert/strict";
import * as p from "../dist/local/viatom/pc300.js";
import * as all from "../dist/local/viatom.js";
import * as old from "../dist/local/viatom/pc100.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import { pcFrame, pcCrc } from "./fixtures/viatom-pc60.mjs";
import {
  pc300Peer,
  pc300Info,
  pc300Name,
  pc300Oxygen,
  pc300Ecg,
} from "./fixtures/viatom-pc300.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0)),
  frame = (c, s, b) => p.createViatomPc300Decoder().push(pcFrame(c, s, b))[0],
  decode = (c, s, b) => p.decodeViatomPc300Data(frame(c, s, b));
test("nine exact PC300 family selections have source SDK IDs,one FFF protocol and canonical public identity", () => {
  assert.strictEqual(p.createViatomPc300, all.createViatomPc300);
  assert.strictEqual(p.ViatomError, old.ViatomError);
  for (const [model, id] of [
    ["PC_300SNT", 55],
    ["PC_300SNT-BLE", 94],
    ["GM_300SNT", 111],
    ["GM_300SNT-BLE", 128],
    ["PC-200-BLE", 104],
    ["CMI_PC303", 122],
    ["PC-200", 186],
    ["QC-200", 187],
    ["DUAL-SPP", 191],
  ]) {
    const v = p.viatomPc300Profiles[model];
    assert.equal(v.sdkModelId, id);
    assert.equal(v.gatt.command, "0000fff2-0000-1000-8000-00805f9b34fb");
    assert.ok(Object.isFrozen(v));
  }
  assert.equal(Object.keys(p.viatomPc300Profiles).length, 9);
});
test("all finite requests and enum settings follow independent CRC vectors including BP read sentinel16", () => {
  const rows = [
    ["identity", undefined, 255, 1, []],
    ["native-id", undefined, 255, 16, []],
    ["info-ff02", undefined, 255, 2, []],
    ["info-ff04", undefined, 255, 4, []],
    ["ecg-status", undefined, 49, 2, []],
    ["bp-mode-read", undefined, 64, 3, [16]],
    ["temp-mode-read", undefined, 114, 3, []],
    ["glucometer-type", undefined, 228, 1, []],
    ["ecg-start", undefined, 48, 1, []],
    ["ecg-stop", undefined, 48, 2, []],
    ["bp-start", undefined, 64, 1, []],
    ["bp-stop", undefined, 64, 2, []],
    ...[0, 1, 2].map((v) => ["bp-mode-write", v, 64, 3, [v]]),
    ...[17, 18, 33, 34, 49, 50, 65, 66].map((v) => [
      "temp-mode-write",
      v,
      114,
      2,
      [v],
    ]),
    ...[0, 1].map((v) => ["ecg-digit", v, 48, 5, [v]]),
  ];
  for (const [op, v, c, s, b] of rows) {
    const raw = [170, 85, c, b.length + 2, s, ...b];
    assert.deepEqual(
      [...p.encodeViatomPc300Request(op, v)],
      [...raw, pcCrc(raw)],
    );
  }
  for (const [op, v] of [
    ["clock", undefined],
    ["shutdown", undefined],
    ["delete", undefined],
    ["set-glucometer", 0],
    ["bp-mode-write", 3],
    ["bp-mode-write", -1],
    ["temp-mode-write", 16],
    ["ecg-digit", 2],
    ["info-ff04", 1],
    ["bp-mode-read", 16],
    ["__proto__", 1],
  ])
    assert.throws(() => p.encodeViatomPc300Request(op, v));
});
test("shared strict AA55 command/parameter framer handles all splits,coalesced native feeds and erased reset state", () => {
  const packets = [
      pcFrame(255, 1, pc300Name()),
      pcFrame(255, 4, pc300Info()),
      pcFrame(50, 0, pc300Ecg()),
      pcFrame(83, 0, pc300Oxygen()),
      pcFrame(226, 1, Uint8Array.of(0, 1, 35)),
    ],
    raw = Uint8Array.from(packets.flatMap((x) => [...x]));
  for (let i = 0; i <= raw.length; i++) {
    const d = p.createViatomPc300Decoder(),
      rows = [...d.push(raw.slice(0, i)), ...d.push(raw.slice(i))];
    assert.deepEqual(
      rows.map((r) => r.raw),
      packets,
    );
    assert.equal(rows[2].command, 50);
    assert.equal(rows[2].parameterRaw, 0);
    assert.equal(d.finish().frames, 5);
    d.reset();
    assert.equal(d.push(packets[0]).length, 1);
  }
  const d = p.createViatomPc300Decoder();
  d.push(raw.slice(0, 3));
  assert.throws(() => d.finish());
  d.reset();
  assert.equal(d.bufferedBytes, 0);
  const bad = packets[0].slice();
  bad[bad.length - 1] ^= 1;
  assert.throws(() => d.push(bad));
  assert.throws(() => d.push(raw));
  d.reset();
  assert.equal(d.push(raw).length, 5);
  assert.throws(() =>
    p.decodeViatomPc300Data({ ...frame(50, 0, pc300Ecg()), family: "pc100" }),
  );
});
test("all256 INFO nibble/flag bytes obey2/3/4/extended layout and preserve absence instead of zero defaults", () => {
  for (let n = 0; n < 256; n++)
    for (const size of [2, 3, 4, 5]) {
      const raw = new Uint8Array(size).fill(n),
        d = p.decodeViatomPc300Info(raw),
        v = `${n >>> 4}.${n & 15}`;
      assert.equal(d.softwareVersion, size === 4 ? `${v}.${v}` : v);
      assert.equal(d.hardwareVersion, v);
      assert.equal(d.versionEncoding, "decimal-nibble-text");
      assert.equal(d.flagsRaw, size === 2 ? undefined : n);
      assert.equal(d.batteryLevelRaw, size === 2 ? undefined : n & 15);
      assert.equal(d.chargingRaw, size === 2 ? undefined : n >>> 4);
      assert.equal(d.extensions.length, size === 5 ? 2 : 0);
      assert.deepEqual(d.raw, raw);
    }
  assert.throws(() => p.decodeViatomPc300Info(new Uint8Array(1)));
});
test("all65536 ECG words in both packet-digit formats retain raw words,centered8/12bit counts and exact SDK float32 mV", () => {
  for (let word = 0; word < 65536; word++)
    for (const digit of [0, 1]) {
      const d = p.decodeViatomPc300Ecg(pc300Ecg(digit, word)),
        count = digit === 0 ? word & 255 : word & 4095,
        center = count - (digit === 0 ? 128 : 2048),
        expected = Math.fround(
          center * Math.fround(digit === 0 ? 0.03508772 : 0.002538071),
        );
      assert.equal(d.sourceWords[1], word);
      assert.equal(d.counts[1], count);
      assert.equal(d.centeredCounts[1], center);
      assert.equal(d.values[1], expected);
      assert.equal(d.digit, digit);
      assert.equal(d.values.length, 25);
      assert.equal(d.reservedRaw, 165);
      assert.deepEqual([...d.extensions], [90]);
    }
});
test("all ECG sequence/probe/result bytes preserve preparation,raw flags and analysis code without clinical diagnosis", () => {
  for (let n = 0; n < 256; n++) {
    const raw = pc300Ecg(1, 65535, n);
    raw[51] = n;
    raw[52] = n;
    const d = p.decodeViatomPc300Ecg(raw),
      a = decode(51, 0, Uint8Array.of(n, n, n, 165));
    assert.equal(d.sequenceRaw, n);
    assert.equal(d.preparingReport, n === 0);
    assert.equal(d.probeOff, !!(n & 128));
    assert.equal(d.statusRaw, n);
    assert.equal(d.reservedRaw, n);
    assert.equal(a.analysisCodeRaw, n);
    assert.equal(a.heartRate, n);
    assert.equal(a.reservedRaw, n);
    assert.equal(a.poorSignalReport, n === 255);
  }
  for (let n = 0; n < 53; n++)
    assert.throws(() => p.decodeViatomPc300Ecg(new Uint8Array(n)));
});
test("all65536 glucose binary and packed-decimal words retain encoding errors,flags,unit and SDK float values", () => {
  for (let n = 0; n < 65536; n++) {
    const binary = decode(226, 1, Uint8Array.of(1, n >>> 8, n & 255, 165)),
      bcd = decode(115, 0, Uint8Array.of(0, n >>> 8, n & 255));
    assert.equal(binary.value, n);
    assert.equal(binary.wordRaw, n);
    assert.equal(binary.unit, "mg/dL");
    const digits = [n >>> 12, (n >>> 8) & 15, (n >>> 4) & 15, n & 15],
      valid = digits.every((x) => x < 10),
      value = valid
        ? (digits[0] * 1000 + digits[1] * 100 + digits[2] * 10 + digits[3]) / 10
        : null;
    assert.equal(bcd.value, value);
    assert.equal(bcd.sdkValue, value === null ? null : Math.fround(value));
    assert.equal(bcd.validEncoding, valid);
    assert.equal(bcd.unit, "mmol/L");
    assert.equal(bcd.wordRaw, n);
  }
});
test("all65536 temperature offsets preserve full words,double/SDKfloat values and no clipping or hidden unit conversion", () => {
  for (let n = 0; n < 65536; n++) {
    const d = decode(114, 1, Uint8Array.of(255, n >>> 8, n & 255, 165));
    assert.equal(d.offsetRaw, n);
    assert.equal(d.valueCelsius, 30 + n / 100);
    assert.equal(d.sdkValueCelsius, Math.fround(30 + Math.fround(n / 100)));
    assert.equal(d.resultRaw, 3);
    assert.equal(d.bit4Raw, true);
    assert.deepEqual([...d.extensions], [165]);
  }
});
test("all source flags retain BP seven-bit errors,low-battery14/15,pressure unit codes and oxygen status SDK quirk", () => {
  for (let n = 0; n < 256; n++) {
    const e = decode(67, 2, Uint8Array.of(n, 165)),
      live = decode(66, 0, Uint8Array.of(n, 255, 165)),
      o = decode(83, 0, pc300Oxygen(n, n)),
      state = decode(81, 2, Uint8Array.of(n, 165)),
      status = decode(49, 2, Uint8Array.of(n));
    assert.equal(e.codeRaw, n & 127);
    assert.equal(e.errorTypeRaw, n >>> 7);
    assert.equal(
      e.interpretation === null,
      ((n & 127) > 6 && ![14, 15].includes(n & 127)) || (n & 127) === 0,
    );
    assert.equal(live.pressureRaw, ((n & 15) << 8) | 255);
    assert.equal(live.unitCodeRaw, n >>> 6);
    assert.equal(live.pulseSignal, !!(n & 16));
    assert.equal(o.probeOff, !!(n & 2));
    assert.equal(o.pulseSearching, !!(n & 4));
    assert.equal(state.bit6Raw, !!(n & 64));
    assert.equal(state.sdkBit6ShiftEqualsOne, false);
    assert.equal(status.digit, n >>> 7);
    assert.equal(status.probeOff, !!(n & 64));
  }
});
test("raw ancillary analytes,mode enums,config/module info,unknown receipts and short sensor shapes remain explicit", () => {
  for (let n = 0; n < 256; n++) {
    const bp = decode(64, 3, Uint8Array.of(n)),
      temp = decode(114, 3, Uint8Array.of(n)),
      glu = decode(228, 1, Uint8Array.of(n, 165)),
      cfg = decode(254, 2, Uint8Array.of(n, 165));
    assert.equal(bp.mode, ["adult", "newborn", "child"][n] ?? null);
    assert.equal(
      temp.mode !== null,
      [17, 18, 33, 34, 49, 50, 65, 66].includes(n),
    );
    assert.equal(glu.valueRaw, n);
    assert.equal(cfg.bit0Raw, n & 1);
  }
  for (const [selector, analyte] of [
    [2, "uric-acid"],
    [3, "cholesterol"],
  ]) {
    const d = decode(226, selector, Uint8Array.of(255, 255, 255, 165));
    assert.equal(d.analyte, analyte);
    assert.equal(d.wordRaw, 65535);
    assert.equal(d.unit, "unestablished");
  }
  for (const cmd of [49, 81])
    assert.equal(decode(cmd, 1, Uint8Array.of(0xab, 0xcd)).kind, "module-info");
  assert.equal(decode(52, 0, Uint8Array.of(255)).kind, "opaque");
  for (const [c, s, min] of [
    [255, 16, 1],
    [255, 4, 2],
    [50, 0, 53],
    [51, 0, 3],
    [83, 0, 5],
    [67, 1, 5],
    [67, 2, 1],
    [66, 0, 2],
    [226, 1, 3],
    [226, 2, 3],
    [115, 0, 3],
    [114, 1, 3],
    [64, 3, 1],
    [114, 3, 1],
    [228, 1, 1],
  ])
    for (let n = 0; n < min; n++)
      assert.throws(() => decode(c, s, new Uint8Array(n)));
});
test("all nine selected models and both explicit INFO editions pin native reads on granted GATT with no clock/acquisition/settings write", async () => {
  for (const model of Object.keys(p.viatomPc300Profiles))
    for (const infoEdition of ["ff02", "ff04"]) {
      const x = pc300Peer({ model, infoEdition }),
        g = gattFixture("oxy2", p.viatomPc300Profiles[model].gatt, { peer: x }),
        c = p.createViatomPc300(g.options);
      x.options.expectedInfoPayload.fill(0);
      x.options.expectedIdentityPayload.fill(0);
      x.options.expectedNativeIdPayload.fill(0);
      await c.ready;
      assert.deepEqual(
        x.requests.map((r) => [r[2], r[4]]),
        [
          [255, 1],
          [255, 16],
          [255, infoEdition === "ff02" ? 2 : 4],
        ],
      );
      assert.equal(c.metadata().model, model);
      assert.equal(
        c.metadata().sdkModelId,
        p.viatomPc300Profiles[model].sdkModelId,
      );
      assert.equal(c.metadata().automaticClockSync, false);
      assert.equal(c.metadata().automaticMeasurementStart, false);
      assert.deepEqual(
        g.requested,
        Object.values(p.viatomPc300Profiles[model].gatt).slice(0, 3),
      );
      await c.close();
      assert.equal(g.device.gatt.connected, false);
    }
});
test("native readonly mode/status/type queries and explicit acquisition/settings controls preserve source replies and exact request shapes", async () => {
  const x = pc300Peer(),
    c = p.createViatomPc300(x.options);
  x.link.maxWriteBytes = 1;
  await c.ready;
  assert.equal((await c.getBpMode()).data.mode, "child");
  for (const n of [0, 1, 2])
    assert.equal((await c.setBpMode(n)).data.valueRaw, n);
  assert.equal((await c.getTempMode()).data.unit, "°F");
  for (const n of [17, 18, 33, 34, 49, 50, 65, 66])
    assert.equal((await c.setTempMode(n)).data.control, "temperature-mode");
  assert.equal((await c.getGlucometerType()).data.valueRaw, 255);
  assert.equal((await c.getEcgStatus()).data.digit, 1);
  assert.equal((await c.startEcg()).data.selectorRaw, 1);
  assert.equal((await c.stopEcg()).data.selectorRaw, 2);
  assert.equal((await c.startBloodPressure()).data.control, "blood-pressure");
  await c.stopBloodPressure();
  await c.setEcgDigit(0);
  await c.setEcgDigit(1);
  assert.equal((await c.getInfo()).info.softwareVersion, "10.11.12.13");
  assert.ok(x.writes.every((w) => w.length === 1));
  const count = x.requests.length;
  await assert.rejects(c.setBpMode(3));
  await assert.rejects(c.setTempMode(0));
  await assert.rejects(c.setEcgDigit(2));
  assert.equal(x.requests.length, count);
  await c.close();
});
test("common getters carry ECG/PPG independent indices,BP variants,all HR origins,glucose/temperature raw source data and events", async () => {
  const x = pc300Peer(),
    d = createHealthApi({
      pc: p.viatomPc300Device(
        {
          ecg: true,
          bloodPressure: true,
          oxygenSaturation: true,
          heartRate: true,
          ppg: true,
          glucose: true,
          temperature: true,
          events: true,
          profile: true,
        },
        x.options,
      ),
    }).device("pc");
  await d.start({});
  assert.equal((await d.getProfile()).data.profile.sdkModelId, 55);
  assert.equal("specific" in d, false);
  for (let i = 0; i < 3; i++) {
    x.emit(50, 0, pc300Ecg(i & 1));
    const e = await d.getEcg();
    assert.equal(e.data.ecg.startIndex, i * 25);
    assert.equal(e.data.ecg.values.length, 25);
    assert.equal(e.data.ecg.scaleBasis, "sdk-packet-digit");
    x.emit(82, 1, Uint8Array.of(255, 128, 0, 127, 1, 254, 253));
    const w = (await d.getPpg()).data.ppg;
    assert.equal(w.startIndex, i * 7);
    assert.equal(w.samples.length, 7);
  }
  x.emit(67, 1, Uint8Array.of(255, 255, 100, 80, 79));
  assert.equal(
    (await d.getBloodPressure()).data.bloodPressure.systolicRaw,
    32767,
  );
  x.emit(67, 2, Uint8Array.of(14));
  assert.equal((await d.getBloodPressure()).data.bloodPressure.codeRaw, 14);
  x.emit(66, 0, Uint8Array.of(255, 255));
  assert.equal((await d.getBloodPressure()).data.bloodPressure.unitCodeRaw, 3);
  x.emit(83, 0, pc300Oxygen());
  assert.equal(
    (await d.getOxygenSaturation()).data.oxygenSaturation.parameters.pulseRate,
    65535,
  );
  for (const [cmd, s, body, origin] of [
    [83, 0, pc300Oxygen(), "oxygen"],
    [67, 1, Uint8Array.of(0, 120, 90, 80, 70), "blood-pressure"],
    [51, 0, Uint8Array.of(255, 165, 80), "ecg"],
  ]) {
    x.emit(cmd, s, body);
    assert.equal((await d.getHeartRate()).data.heartRate.origin, origin);
  }
  x.emit(226, 1, Uint8Array.of(0, 1, 35));
  const g = await d.getGlucose();
  assert.equal(g.data.glucose.value, 12.3);
  assert.equal(g.raw.source.targetUserId, x.options.source.targetUserId);
  x.emit(114, 1, Uint8Array.of(0, 2, 188));
  assert.equal((await d.getTemperature()).data.temperature.valueCelsius, 37);
  x.emit(226, 2, Uint8Array.of(0, 255, 255));
  assert.equal((await d.getEvents()).raw.data.analyte, "uric-acid");
  assert.equal(d.api.connection().metadata().profile, "pc300-sdk139");
  await d.disconnect();
});
test("exact queued array-backing budgets,independent indices,wrap/close and partial decoder cleanup remain bounded", async () => {
  const x = pc300Peer(),
    c = p.createViatomPc300({
      ...x.options,
      maxBufferedFrames: 1,
      maxBufferedBytes: 469,
    });
  await c.ready;
  for (let i = 0; i < 8; i++) {
    x.emit(50, 0, pc300Ecg());
    assert.equal(c.stats().queuedBytes, 469);
    assert.equal((await c.read()).ecgStartIndex, i * 25);
    assert.equal(c.stats().queuedBytes, 0);
    assert.equal(await c.read(), null);
  }
  x.emit(82, 1, new Uint8Array(7));
  assert.equal(c.stats().queuedBytes, 55);
  x.emitRaw(Uint8Array.of(170, 85));
  const a = c.close();
  assert.strictEqual(a, c.close());
  const closed = await a;
  assert.equal(closed.discardedFrames, 1);
  assert.equal(closed.partialBytes, 2);
  assert.equal(closed.nativeAcquisitionStopped, false);
  assert.equal(c.stats().queuedBytes, 0);
  assert.equal(c.stats().pendingBytes, 0);
  for (const extra of [{ maxBufferedFrames: 1 }, { maxBufferedBytes: 468 }]) {
    const x = pc300Peer(),
      c = p.createViatomPc300({ ...x.options, ...extra });
    await c.ready;
    x.emit(50, 0, pc300Ecg());
    if (extra.maxBufferedFrames) x.emit(82, 1, new Uint8Array());
    await tick();
    await assert.rejects(c.read(), (e) => e.code === "capacity");
    assert.equal(c.stats().queuedFrames, 0);
    assert.equal(c.stats().queuedBytes, 0);
    await c.close();
  }
});
test("all three pin/link failures and explicit INFO edition mismatches close before controls without probing another edition", async () => {
  for (const fault of ["name", "id", "info", "link", "edition"]) {
    const x = pc300Peer({
      respond:
        fault === "edition"
          ? (q) => {
              if (q.command === 255 && q.parameter === 4) {
                q.emit(255, 2, pc300Info());
                return { noReply: true };
              }
            }
          : undefined,
    });
    if (fault === "name") x.options.expectedIdentityPayload = Uint8Array.of(0);
    if (fault === "id") x.options.expectedNativeIdPayload = Uint8Array.of(0);
    if (fault === "info") x.options.expectedInfoPayload = Uint8Array.of(1, 2);
    if (fault === "link") x.link.id = "other";
    const c = p.createViatomPc300(x.options);
    await assert.rejects(c.ready, (e) => e.code === "ownership");
    assert.ok(x.requests.every((r) => r[2] === 255));
    await c.close();
  }
});
test("malformed samples/query selectors/unsolicited query receipts and CRC corruption fail visibly", async () => {
  for (const [cmd, s, body] of [
    [50, 0, new Uint8Array(52)],
    [83, 0, new Uint8Array(4)],
    [255, 4, pc300Info()],
    [64, 3, Uint8Array.of(0)],
    [114, 3, Uint8Array.of(17)],
  ]) {
    const x = pc300Peer(),
      c = p.createViatomPc300(x.options);
    await c.ready;
    x.emit(cmd, s, body);
    await tick();
    await assert.rejects(c.read());
    await c.close();
  }
  const x = pc300Peer({
      respond: (q) => {
        if (q.command === 114 && q.parameter === 3) {
          q.emit(114, 2);
          return { noReply: true };
        }
      },
    }),
    c = p.createViatomPc300(x.options);
  await c.ready;
  await assert.rejects(c.getTempMode(), (e) => e.code === "ownership");
  await c.close();
});
test("invalid models/editions/pins/bounds/mappings reject before opening with unsupported SDK mutations absent", () => {
  const x = pc300Peer();
  for (const extra of [
    { model: "PC303" },
    { model: "__proto__" },
    { infoEdition: "auto" },
    { expectedIdentityPayload: undefined },
    { expectedNativeIdPayload: new Uint8Array() },
    { expectedInfoPayload: Uint8Array.of(0) },
    { maxBufferedFrames: 4097 },
    { maxBufferedBytes: 67108865 },
  ])
    assert.throws(() => p.createViatomPc300({ ...x.options, ...extra }));
  for (const m of [{}, { ecg: false }, { sleep: true }])
    assert.throws(() => p.viatomPc300Device(m, x.options));
  assert.equal(x.requests.length, 0);
});
test("shared exclusive lifetime handles busy/deadline,abort,duplicate ownership and forced-close quarantine", async () => {
  const x = pc300Peer({
      respond: (q) => (q.command === 228 ? { noReply: true } : undefined),
    }),
    c = p.createViatomPc300({ ...x.options, timeoutMs: 40 });
  await c.ready;
  const pending = c.getGlucometerType();
  await tick();
  await assert.rejects(c.startEcg(), (e) => e.code === "busy");
  await assert.rejects(pending, (e) => e.code === "deadline");
  await c.close();
  const a = new AbortController(),
    q = pc300Peer({ respond: () => ({ noReply: true }) }),
    d = p.createViatomPc300({ ...q.options, signal: a.signal });
  await tick();
  a.abort();
  await assert.rejects(d.ready);
  await d.close();
  const z = pc300Peer(),
    first = p.createViatomPc300(z.options);
  await first.ready;
  const second = all.createViatomPc300(z.options);
  await assert.rejects(second.ready, (e) => e.code === "ownership");
  await second.close();
  assert.equal(z.state.closeCalls, 0);
  z.link.close = async () => ({ forced: true });
  assert.equal((await first.close()).forced, true);
  const third = p.createViatomPc300(z.options);
  await assert.rejects(third.ready, (e) => e.code === "ownership");
  await third.close();
});
