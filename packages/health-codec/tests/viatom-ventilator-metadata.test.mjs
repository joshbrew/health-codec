import test from "node:test";
import assert from "node:assert/strict";
import * as v from "../dist/local/viatom/ventilator.js";
import * as all from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import {
  ventilatorFrame,
  ventilatorPeer,
  ventilatorEvent,
} from "./fixtures/viatom-ventilator.mjs";
import {
  ventilatorInfo,
  ventilatorMetadataBodies,
  ventilatorMetadataQueries as queries,
} from "./fixtures/viatom-ventilator-metadata.mjs";
const parse = (c, b, type = 1) =>
  v.decodeViatomVentilatorData(
    v.createViatomVentilatorDecoder().push(ventilatorFrame(c, b, type))[0],
  );
const tick = () => new Promise((r) => setTimeout(r, 0));

test("all eight finite queries/all counters have exact empty source bodies; mutation/auth selectors stay rejected", () => {
  for (const [q, c] of [
    ...queries.map(([q, , c]) => [q, c]),
    ["rt-state", 53],
    ["rt-param", 54],
  ])
    for (let n = 0; n < 256; n++)
      assert.deepEqual(
        v.encodeViatomVentilatorQuery(q, n),
        ventilatorFrame(c, new Uint8Array(), 0, n),
      );
  for (const q of [
    "__proto__",
    "constructor",
    "set-system-setting",
    "encrypt",
    "clock",
    "start",
    225,
  ])
    assert.throws(() => v.encodeViatomVentilatorQuery(q));
});
test("all five exact model/GATT selections expose six typed read-only native queries without startup writes or duplicate events", async () => {
  for (const model of Object.keys(v.viatomVentilatorModels)) {
    const p = ventilatorPeer({ responses: ventilatorMetadataBodies() }),
      g = gattFixture("oxy2", v.viatomVentilatorGatt, { peer: p }),
      c = v.createViatomVentilator({ ...g.options, model });
    try {
      await c.ready;
      assert.equal(p.state.calls.length, 0);
      for (const [, , command, kind] of queries) {
        const method = queries.find((q) => q[2] === command)[1],
          r = await c[method]();
        assert.equal(r.data.kind, kind);
        assert.equal(r.frame.counterRaw, 77);
        assert.equal(r.frame.command, command);
        assert.equal(r.source.targetUserId, "fixture-owner");
        assert.equal(r.clockBasis, "host-receipt");
        assert.deepEqual(r.data.raw, ventilatorMetadataBodies()[command]);
      }
      assert.deepEqual(
        p.state.calls.map((b) => b[1]),
        queries.map((q) => q[2]),
      );
      assert.deepEqual(await c.readBatch(), []);
      assert.equal(c.stats().deliveredRecords, 6);
      for (const k of [
        "setSystemSetting",
        "setVentilationSetting",
        "ventilationSwitch",
      ])
        assert.equal(k in c, false);
    } finally {
      await c.close();
    }
  }
});
test("INFO preserves all public/hidden native fields, signed Java hardware/protocol quirks, serial trim and civil clock", () => {
  const b = ventilatorInfo(),
    r = parse(225, b);
  assert.equal(r.kind, "info");
  assert.equal(r.hardwareVersionRaw, 128);
  assert.equal(r.sdkHardwareVersion, "\uff80");
  assert.equal(r.softwareVersion, "4.3.2.1");
  assert.equal(r.bootloaderVersion, "8.7.6.5");
  assert.equal(r.branchCode.value, " CPAP   ");
  assert.equal(r.branchCode.sdk, " CPAP   ");
  assert.equal(r.fileVersionRaw, 255);
  assert.equal(r.deviceTypeRaw, 65535);
  assert.equal(r.protocolVersion, "255.128");
  assert.equal(r.sdkProtocolVersion, "4294967295.4294967168");
  assert.deepEqual(r.calendar, {
    year: 2024,
    month: 2,
    day: 29,
    hour: 23,
    minute: 59,
    second: 58,
    valid: true,
  });
  assert.equal(r.clockBasis, "device-local-civil-unspecified-zone");
  assert.equal(r.protocolMaxLengthRaw, 65535);
  assert.equal(r.serialLengthRaw, 7);
  assert.equal(r.sdkSerialLength, 7);
  assert.equal(r.serialLengthCapped, false);
  assert.equal(r.serialTruncated, false);
  assert.equal(r.serial.value, "SN1");
  assert.equal(r.serial.replacementBasis, "web-textdecoder");
  assert.deepEqual(r.reservedRaw, Uint8Array.of(165, 166, 1, 2, 3, 4));
  assert.deepEqual(r.extensions, Uint8Array.of(165, 166));
  b.fill(0);
  assert.equal(r.deviceTypeRaw, 65535);
  assert.equal(r.raw[20], 255);
});
test("all256 declared serial lengths distinguish cap/truncation/extensions; malformed text stays strict-null and byte-exact", () => {
  for (let n = 0; n < 256; n++) {
    const b = new Uint8Array(60).fill(65);
    b[37] = n;
    const r = parse(225, b);
    assert.equal(r.sdkSerialLength, Math.min(n, 18));
    assert.equal(r.serialLengthCapped, n > 18);
    assert.equal(r.serialTruncated, false);
    assert.equal(r.serial.raw.length, Math.min(n, 18));
    assert.equal(r.extensions.length, 22 - Math.min(n, 18));
    const s = parse(225, b.slice(0, 41));
    assert.equal(s.serialTruncated, Math.min(n, 18) > 3);
    assert.equal(s.serial.raw.length, Math.min(n, 18, 3));
  }
  const b = ventilatorInfo();
  b.set([239, 187, 191, 65, 32, 32, 32, 32], 9);
  b.set([237, 160, 128, 0, 32, 0, 0], 38);
  const r = parse(225, b);
  assert.equal(r.branchCode.value, "\ufeffA    ");
  assert.equal(r.serial.value, null);
  assert.deepEqual(r.serial.raw, b.slice(38, 45));
  assert.equal(r.serial.sdk, "\ufffd\ufffd\ufffd");
  b[26] = 13;
  assert.equal(parse(225, b).calendar.valid, false);
});
test("version reply retains five differently encoded version strings and every suffix byte", () => {
  const b = ventilatorMetadataBodies()[21],
    r = parse(21, b);
  assert.equal(r.hardwareVersion.value, "A");
  assert.equal(r.softwareVersion, "4.3.2.1");
  assert.equal(r.bootloaderVersion, "8.7.6.5");
  assert.equal(r.bluetoothVersion, "12.11.10.9");
  assert.equal(r.algorithmVersion, "16.15.14.13");
  assert.deepEqual(r.extensions, Uint8Array.of(165));
  b[0] = 128;
  const x = parse(21, b);
  assert.equal(x.hardwareVersion.value, null);
  assert.equal(x.hardwareVersion.sdk, "\ufffd");
  b[0] = 32;
  assert.equal(parse(21, b).hardwareVersion.value, "");
});
test("all256 settings flags, unsigned source fields, unknown pressure units and SDK-f32 projections survive", () => {
  for (let n = 0; n < 256; n++) {
    const s = parse(22, new Uint8Array(10).fill(n)),
      m = parse(24, new Uint8Array(11).fill(n));
    assert.equal(s.pressureUnitRaw, n);
    assert.equal(s.pressureUnit, n === 0 ? "cmH2O" : n === 1 ? "hPa" : null);
    assert.deepEqual(s.replacements, { filter: n, mask: n, tube: n, tank: n });
    for (const key of [
      "languageRaw",
      "brightnessRaw",
      "autoOffSecondsRaw",
      "volumeRaw",
    ])
      assert.equal(s[key], n);
    assert.equal(m.humidificationRaw, n);
    assert.deepEqual(m.pressureReduce, { eprRaw: n, iprRaw: n });
    assert.equal(m.autoStart, !!(n & 1));
    assert.equal(m.autoEnd, !!(n & 2));
    assert.equal(m.unknownAutoSwitchBitsRaw, n & 252);
    assert.equal(m.preHeat, n === 1);
    assert.equal(m.preHeatRaw, n);
    for (const key of ["rampPressure", "maskPressure"]) {
      assert.equal(m[key], n / 10);
      assert.equal(
        m["sdk" + key[0].toUpperCase() + key.slice(1)],
        Math.fround(n / 10),
      );
    }
    for (const key of ["rampTimeMinutesRaw", "tubeTypeRaw", "maskTypeRaw"])
      assert.equal(m[key], n);
    assert.equal(m.pressureUnit, "device-setting-required");
    assert.deepEqual(s.extensions, Uint8Array.of(n));
    assert.deepEqual(m.extensions, Uint8Array.of(n));
  }
});
test("all65536 composite settings words retain full LE16 rise/tidal and all14 ventilation prefix fields including unpublished limits", () => {
  for (let n = 0; n < 65536; n++) {
    const b = Uint8Array.from({ length: 15 }, (_, i) => (n + i * 17) & 255),
      d = new DataView(b.buffer);
    d.setUint16(8, n, true);
    const r = parse(32, b);
    assert.equal(r.ventilationModeRaw, b[0]);
    assert.deepEqual(r.prefixRaw, b.slice(0, 14));
    for (const [k, i] of [
      ["cpapPressure", 1],
      ["apapPressureMax", 2],
      ["apapPressureMin", 3],
      ["pressureInhale", 4],
      ["pressureExhale", 5],
      ["inhaleDuration", 6],
      ["inhaleDurationMax", 12],
      ["inhaleDurationMin", 13],
    ]) {
      assert.equal(r.values[k], b[i] / 10);
      assert.equal(r.sdkValues[k], Math.fround(b[i] / 10));
    }
    for (const [k, i] of [
      ["respiratoryRate", 7],
      ["inhaleSensitive", 10],
      ["exhaleSensitive", 11],
    ])
      assert.equal(r.values[k], b[i]);
    assert.equal(r.values.pressureRaiseDurationMs, n);
    assert.equal(r.sdkValues.pressureRaiseDurationMs, n);
    assert.deepEqual(r.extensions, b.slice(14));
    const w = b.slice(0, 11);
    new DataView(w.buffer).setUint16(2, n, true);
    const t = parse(34, w);
    assert.equal(t.tidalVolumeLowRaw, n);
    for (const [k, i] of [
      ["leakSecondsRaw", 0],
      ["minuteVentilationLowRaw", 1],
      ["respiratoryRateHighRaw", 4],
      ["respiratoryRateLowRaw", 5],
      ["oxygenSaturationLowRaw", 6],
      ["heartRateHighRaw", 7],
      ["heartRateLowRaw", 8],
      ["apneaSecondsRaw", 9],
    ])
      assert.equal(t[k], w[i]);
    assert.deepEqual(t.extensions, w.slice(10));
  }
});
test("every short metadata prefix including SDK's10..13 byte ventilation guard defect is opaque; every non-success type retains native error body", () => {
  for (const [, , c, , min] of queries) {
    for (let n = 0; n < min; n++) {
      const r = parse(c, new Uint8Array(n));
      assert.equal(r.kind, "opaque");
      assert.equal(r.reason, "short-known-prefix");
      assert.equal(r.raw.length, n);
    }
    for (let type = 0; type < 256; type++)
      if (type !== 1) {
        const r = parse(c, Uint8Array.of(255, 0, 165), type);
        assert.equal(r.kind, "response-error");
        assert.equal(r.packageTypeRaw, type);
        assert.deepEqual(r.raw, Uint8Array.of(255, 0, 165));
      }
  }
});
test("all metadata fragments/coalescence obey shared framing and retain suffixes without frame counter echo assumptions", () => {
  const bodies = ventilatorMetadataBodies(),
    rows = queries.map((q) => ventilatorFrame(q[2], bodies[q[2]])),
    b = Uint8Array.from(rows.flatMap((r) => [...r]));
  for (let split = 0; split <= b.length; split++) {
    const d = v.createViatomVentilatorDecoder(),
      r = [...d.push(b.slice(0, split)), ...d.push(b.slice(split))];
    assert.deepEqual(
      r.map((x) => x.raw),
      rows,
    );
    assert.deepEqual(
      r.map((x) => v.decodeViatomVentilatorData(x).kind),
      queries.map((q) => q[3]),
    );
  }
});
test("source constants are frozen canonical data, including all-zero alarm-level ambiguity and unmodified unknown codes", () => {
  assert.strictEqual(v.viatomVentilatorCodes, all.viatomVentilatorCodes);
  assert.equal(Object.keys(v.viatomVentilatorCodes.event).length, 52);
  assert.equal(Object.keys(v.viatomVentilatorCodes.response).length, 14);
  assert.deepEqual(
    Object.values(v.viatomVentilatorCodes.alarmLevel),
    [0, 0, 0, 0, 0],
  );
  for (const x of Object.values(v.viatomVentilatorCodes))
    assert.equal(Object.isFrozen(x), true);
  assert.equal(v.viatomVentilatorCodes.event.EVENT_SPONT, 610);
  assert.equal(v.viatomVentilatorCodes.response.TYPE_DECRYPT_FAILED, 243);
});
test("metadata query errors keep full source response and query lifetime shares busy/deadline/abort with interleaved telemetry", async () => {
  for (const [, , command] of queries)
    for (const cfg of [{ errorType: 242 }, { short: true }]) {
      const p = ventilatorPeer({
          responses: ventilatorMetadataBodies(),
          ...cfg,
        }),
        c = v.createViatomVentilator(p.options);
      try {
        await c.ready;
        const method = queries.find((q) => q[2] === command)[1];
        await assert.rejects(
          c[method](),
          (e) =>
            e instanceof v.ViatomVentilatorQueryError &&
            e.response.frame.command === command &&
            e.code === (cfg.short ? "format" : "device"),
        );
      } finally {
        await c.close();
      }
    }
  const p = ventilatorPeer({
      responses: ventilatorMetadataBodies(),
      hold: true,
    }),
    c = v.createViatomVentilator(p.options);
  await c.ready;
  const pending = c.getInfo();
  await tick();
  await assert.rejects(c.getSystemSetting(), (e) => e.code === "busy");
  p.emitRaw(ventilatorFrame(55, ventilatorEvent()));
  p.state.held();
  assert.equal((await pending).data.kind, "info");
  assert.equal((await c.read()).data.kind, "event");
  await c.close();
  const q = ventilatorPeer({
      responses: ventilatorMetadataBodies(),
      hold: true,
    }),
    d = v.createViatomVentilator({ ...q.options, timeoutMs: 20 });
  await d.ready;
  await assert.rejects(d.getWarningSetting(), (e) => e.code === "deadline");
  await d.close();
  const z = ventilatorPeer({
      responses: ventilatorMetadataBodies(),
      hold: true,
    }),
    abort = new AbortController(),
    e = v.createViatomVentilator({ ...z.options, signal: abort.signal });
  await e.ready;
  const pending2 = e.getVentilationSetting();
  await tick();
  abort.abort();
  await assert.rejects(pending2);
  await e.close();
});
test("exact retained arrays plus dynamic text budget, one-byte-under overflow and shared FIFO accounting", async () => {
  const arrays = (x) =>
    ArrayBuffer.isView(x)
      ? x.byteLength
      : x && typeof x === "object"
        ? Object.values(x).reduce((n, y) => n + arrays(y), 0)
        : 0;
  const textBytes = (r) =>
    2 *
    (r.kind === "info"
      ? [
          r.sdkHardwareVersion,
          r.softwareVersion,
          r.bootloaderVersion,
          r.protocolVersion,
          r.sdkProtocolVersion,
          r.branchCode.value ?? "",
          r.branchCode.sdk,
          r.serial.value ?? "",
          r.serial.sdk,
        ]
      : r.kind === "version-info"
        ? [
            r.hardwareVersion.value ?? "",
            r.hardwareVersion.sdk,
            r.softwareVersion,
            r.bootloaderVersion,
            r.bluetoothVersion,
            r.algorithmVersion,
          ]
        : []
    ).reduce((n, s) => n + s.length, 0);
  for (const [, , command] of queries) {
    const b = ventilatorMetadataBodies()[command],
      wire = ventilatorFrame(command, b),
      charge =
        wire.length +
        b.length +
        arrays(parse(command, b)) +
        textBytes(parse(command, b));
    for (const under of [0, 1]) {
      const p = ventilatorPeer(),
        c = v.createViatomVentilator({
          ...p.options,
          maxBufferedBytes: charge - under,
        });
      await c.ready;
      p.emitRaw(wire);
      if (under) {
        await tick();
        await assert.rejects(c.read(), (e) => e.code === "capacity");
        assert.equal(c.stats().queuedBytes, 0);
      } else {
        assert.equal(c.stats().queuedBytes, charge);
        assert.equal((await c.read()).frame.command, command);
        assert.equal(c.stats().queuedBytes, 0);
      }
      await c.close();
    }
  }
});
test("common events drain all six metadata shapes in source order while profile stays static and settings do not relabel telemetry", async () => {
  const p = ventilatorPeer({ responses: ventilatorMetadataBodies() }),
    d = createHealthApi({
      vent: v.viatomVentilatorDevice(
        { events: true, profile: true },
        p.options,
      ),
    }).device("vent");
  try {
    await d.start({});
    const c = d.api.connection();
    for (const [, , command] of queries)
      p.emitRaw(ventilatorFrame(command, ventilatorMetadataBodies()[command]));
    for (const [, , command, kind] of queries) {
      const r = await d.getEvents();
      assert.equal(r.raw.data.kind, kind);
      assert.equal(r.data.events.data.events[0].code.value, command);
    }
    await c.getSystemSetting();
    assert.equal(
      (await d.getProfile()).data.profile.pressureUnit,
      "device-setting-required",
    );
    assert.deepEqual(
      p.state.calls.map((b) => b[1]),
      [22],
    );
    assert.equal("specific" in d, false);
  } finally {
    await d.disconnect();
  }
});
