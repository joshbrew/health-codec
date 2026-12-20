import test from "node:test";
import assert from "node:assert/strict";
import {
  decodeViatomEcgConfig,
  decodeViatomMonitorMode,
  createViatomEcgModel,
  viatomEcgModelDevice,
} from "../dist/local/viatom/ecg-models.js";
import {
  decodeViatomEcgConfig as rootDecode,
  decodeViatomMonitorMode as rootMode,
  ViatomError,
  viatomEcgGatt,
} from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import { configPayload, configPeer } from "./fixtures/viatom-ecg-config.mjs";
import { modelCases } from "./fixtures/viatom-ecg-models.mjs";
const code = (c) => (e) => e instanceof ViatomError && e.code === c;
test("one canonical config/mode decoder exposes ER1 native switches and only source-present thresholds", () => {
  assert.equal(rootDecode, decodeViatomEcgConfig);
  assert.equal(rootMode, decodeViatomMonitorMode);
  for (let flag = 0; flag < 256; flag++) {
    const b = Uint8Array.of(flag, 255, 128),
      r = decodeViatomEcgConfig("er1", b);
    assert.equal(r.vibration, !!(flag & 1));
    assert.equal(r.flagsRaw, flag);
    assert.equal(r.unknownFlags, flag & 254);
    assert.equal(r.threshold1, 255);
    assert.equal(r.threshold2, 128);
    assert.equal(r.thresholdUnit, null);
    assert.equal(r.thresholdsPresent, true);
    assert.equal(r.layout, "thresholds3");
    b.fill(0);
    assert.equal(r.raw[0], flag);
  }
  for (const b of [
    Uint8Array.of(1),
    Uint8Array.of(1, 200),
    Uint8Array.of(1, 150, 170, 199),
  ]) {
    const r = decodeViatomEcgConfig("er1", b);
    assert.equal(r.threshold1, null);
    assert.equal(r.threshold2, null);
    assert.equal(r.thresholdsPresent, false);
    assert.equal(
      r.layout,
      b.length === 1 ? "switch-only" : "unrecognized-extension",
    );
    assert.deepEqual(
      r.extension,
      b.length === 1 ? new Uint8Array() : b.slice(1),
    );
  }
});
test("ER2 preserves signed Java vector/count bytes and every unsigned16 motion-window word", () => {
  const b = Uint8Array.of(255, 128, 254, 0, 0),
    view = new DataView(b.buffer);
  for (let word = 0; word < 65536; word++) {
    view.setUint16(3, word, true);
    const r = decodeViatomEcgConfig("er2", b);
    assert.equal(r.motionWindows, word);
    assert.equal(r.vector, -128);
    assert.equal(r.motionCount, -2);
    assert.equal(r.soundOn, true);
    assert.equal(r.layout, "motion5");
  }
  for (let value = 0; value < 256; value++) {
    b[1] = value;
    b[2] = value;
    const r = decodeViatomEcgConfig("er2", b);
    assert.equal(r.vector, (value << 24) >> 24);
    assert.equal(r.motionCount, (value << 24) >> 24);
  }
  for (const n of [1, 2, 3, 4, 6]) {
    const b = new Uint8Array(n);
    b[0] = 255;
    const r = decodeViatomEcgConfig("er2", b);
    assert.equal(r.soundOn, true);
    assert.equal(r.vector, null);
    assert.equal(r.motionCount, null);
    assert.equal(r.motionWindows, null);
    assert.equal(r.motionSettingsPresent, false);
    assert.deepEqual(r.raw, b);
  }
});
test("modern ER3/Lepod config09 preserves all flag/logo combinations and reserved extensions", () => {
  for (const family of ["er3", "lepod"])
    for (let flag = 0; flag < 256; flag++)
      for (let logo = 0; logo < 256; logo++) {
        const r = decodeViatomEcgConfig(family, Uint8Array.of(flag, logo));
        assert.equal(r.family, family);
        assert.equal(r.isEuroStandard, !!(flag & 1));
        assert.equal(r.unknownFlags, flag & 254);
        assert.equal(r.logo, logo);
        assert.equal(r.reserved.length, 0);
      }
  const raw = configPayload("er3"),
    r = decodeViatomEcgConfig("er3", raw);
  assert.deepEqual(r.reserved, raw.slice(2));
  raw.fill(0);
  assert.equal(r.logo, 254);
  assert.equal(r.reserved[0], 2);
});
test("separate mode00 keeps known source filter descriptions and every unknown unsigned code unchanged", () => {
  for (const family of ["er3", "lepod"]) {
    for (const [mode, name, band] of [
      [0, "monitoring", [0.5, 40]],
      [1, "surgical", [1, 20]],
      [2, "st", [0.05, 40]],
      [255, null, null],
    ]) {
      const r = decodeViatomMonitorMode(family, Uint8Array.of(mode));
      assert.equal(r.mode, mode);
      assert.equal(r.documentedMode, name);
      assert.deepEqual(r.documentedPassbandHz, band);
    }
    for (let length = 1; length <= 4; length++) {
      const b = Uint8Array.of(0x78, 0x56, 0x34, 0xf2).slice(0, length),
        r = decodeViatomMonitorMode(family, b);
      assert.equal(r.mode, [0x78, 0x5678, 0x345678, 0xf2345678][length - 1]);
      assert.equal(r.documentedMode, null);
      assert.deepEqual(r.raw, b);
    }
  }
});
test("codec bounds reject malformed input before interpretations or oversized allocations", () => {
  for (const family of ["er1", "er2", "er3", "lepod"]) {
    assert.throws(
      () => decodeViatomEcgConfig(family, new Uint8Array()),
      code("format"),
    );
    assert.throws(
      () => decodeViatomEcgConfig(family, new Uint8Array(8193)),
      code("capacity"),
    );
    assert.throws(
      () =>
        decodeViatomEcgConfig(family, new Uint8Array(new SharedArrayBuffer(4))),
      code("input"),
    );
  }
  for (const family of ["er3", "lepod"]) {
    assert.throws(
      () => decodeViatomEcgConfig(family, Uint8Array.of(1)),
      code("format"),
    );
    assert.throws(
      () => decodeViatomMonitorMode(family, new Uint8Array()),
      code("format"),
    );
    assert.throws(
      () => decodeViatomMonitorMode(family, new Uint8Array(5)),
      code("capacity"),
    );
  }
  assert.throws(
    () => decodeViatomEcgConfig("ecn", Uint8Array.of(1, 2)),
    code("input"),
  );
  assert.throws(
    () => decodeViatomMonitorMode("er1", Uint8Array.of(1)),
    code("input"),
  );
});
test("all23 selected model policies query exact config00/09 with typed data and untouched native frame", async () => {
  for (const [model, id, family] of modelCases) {
    const f = configPeer(model),
      c = createViatomEcgModel(f.options);
    try {
      await c.ready;
      assert.equal(c.stats().polls, 0);
      const r = await c.getConfig();
      assert.equal(r.family, family);
      assert.equal(r.data.family, family);
      assert.equal(r.command, family === "er1" || family === "er2" ? 0 : 9);
      assert.deepEqual(r.payload, configPayload(family));
      assert.equal(r.raw[0], 165);
      assert.equal(r.source.targetUserId, "fixture-owner");
      assert.equal(r.source.deviceId, "selected");
      assert.equal(r.clockBasis, "host-receipt");
      assert.equal(r.clock.timeMs, r.receivedTimeMs);
      assert.equal(c.metadata().sdkModelId, id);
      assert.equal(c.stats().polls, 0);
      if (family === "er3" || family === "lepod") {
        const mode = await c.getMode();
        assert.equal(mode.mode, 2);
        assert.equal(mode.documentedMode, "st");
        assert.deepEqual(mode.documentedPassbandHz, [0.05, 40]);
        assert.equal(mode.raw.command, 0);
      } else assert.equal(c.getMode, undefined);
    } finally {
      await c.close();
    }
  }
});
test("common native API exposes typed configuration without implicit profile queries or data-index changes", async () => {
  const f = configPeer("ER2"),
    d = createHealthApi({
      board: viatomEcgModelDevice({ ecg: true, profile: true }, f.options),
    }).device("board");
  try {
    await d.start({});
    assert.equal((await d.getProfile()).data.profile.sdkModelId, 33);
    assert.equal(d.api.connection().stats().frames, 1);
    const r = await d.api.connection().getConfig();
    assert.equal(r.data.vector, -128);
    assert.equal(r.data.motionCount, -2);
    assert.equal(r.data.motionWindows, 65535);
    assert.equal((await d.getEcg()).raw.index, 0);
  } finally {
    await d.disconnect();
  }
});
test("modern config and mode are distinct data products,not aliases or guessed legacy mode replies", async () => {
  const f = configPeer("ER3"),
    c = createViatomEcgModel(f.options);
  try {
    await c.ready;
    const config = await c.getConfig(),
      mode = await c.getMode();
    assert.equal(config.data.logo, 254);
    assert.equal(config.data.isEuroStandard, true);
    assert.equal(config.data.mode, undefined);
    assert.equal(mode.mode, 2);
    assert.equal(mode.logo, undefined);
    assert.equal(mode.raw.command, 0);
    assert.equal(config.command, 9);
  } finally {
    await c.close();
  }
});
test("configuration operations retain native busy/abort lease and never send a configuration write", async () => {
  const f = configPeer("ER1", {
      respond: (q) => (q.command === 0 ? { noReply: true } : undefined),
    }),
    controller = new AbortController(),
    c = createViatomEcgModel({ ...f.options, signal: controller.signal });
  await c.ready;
  const pending = c.getConfig();
  await assert.rejects(c.getAxis(), code("busy"));
  controller.abort();
  await assert.rejects(pending, code("aborted"));
  const closed = await c.close();
  assert.equal(closed.nativeAcquisitionStopped, false);
  assert.equal(f.state.closeCalls, 1);
});
test("malformed/status/cap configuration replies fail closed without partial settings or fallback", async () => {
  for (const [model, bad] of [
    ["ER1", new Uint8Array()],
    ["ER2", new Uint8Array()],
    ["ER3", Uint8Array.of(1)],
    ["Lepod", Uint8Array.of(1)],
  ]) {
    const family = modelCases.find((r) => r[0] === model)[2],
      command = family === "er1" || family === "er2" ? 0 : 9,
      f = configPeer(model, {
        respond: (q) => (q.command === command ? bad : undefined),
      }),
      c = createViatomEcgModel(f.options);
    await c.ready;
    await assert.rejects(c.getConfig(), code("format"));
    assert.equal(c.closed, true);
    await c.close();
  }
  const f = configPeer("ER1", {
      respond: (q) =>
        q.command === 0 ? { payload: Uint8Array.of(1), status: 2 } : undefined,
    }),
    c = createViatomEcgModel(f.options);
  await c.ready;
  await assert.rejects(c.getConfig(), code("device"));
  await c.close();
});
test("all four configuration families use the existing selected BLE/Capacitor GATT and cleanup", async () => {
  for (const model of ["ER1", "ER2", "ER3", "Lepod"]) {
    const f = configPeer(model, {}, viatomEcgGatt),
      c = createViatomEcgModel(f.options);
    try {
      await c.ready;
      assert.equal(
        (await c.getConfig()).data.family,
        model === "Lepod" ? "lepod" : model.toLowerCase(),
      );
      assert.deepEqual(f.requested, [
        viatomEcgGatt.service,
        viatomEcgGatt.command,
        viatomEcgGatt.response,
      ]);
    } finally {
      await c.close();
    }
    assert.equal(f.device.gatt.connected, false);
  }
});
