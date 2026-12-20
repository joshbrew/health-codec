import test from "node:test";
import assert from "node:assert/strict";
import {
  createViatomEcgModel,
  viatomEcgModelDevice,
  viatomEcgModelProfiles,
} from "../dist/local/viatom/ecg-models.js";
import {
  createViatomEcgModel as rootCreate,
  ViatomError,
  createViatomEcg,
  viatomEcgGatt,
} from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import { ecgModelPeer, modelCases } from "./fixtures/viatom-ecg-models.mjs";
import { counts, nativeName, opaqueRecording } from "./fixtures/viatom-ecg.mjs";
import { monitorFile } from "./fixtures/viatom-monitor-session.mjs";
import { info } from "./fixtures/viatom.mjs";
const code = (c) => (e) => e instanceof ViatomError && e.code === c;
test("canonical imports and immutable exact model/dispatcher selectors exclude Pulsebit and unknown spellings", () => {
  assert.equal(rootCreate, createViatomEcgModel);
  assert.equal(Object.keys(viatomEcgModelProfiles).length, 23);
  assert.ok(Object.isFrozen(viatomEcgModelProfiles));
  for (const [model, id, family] of modelCases) {
    const p = viatomEcgModelProfiles[model];
    assert.equal(p.sdkModelId, id);
    assert.equal(p.family, family);
    assert.deepEqual(p.gatt, viatomEcgGatt);
    assert.ok(Object.isFrozen(p));
  }
  assert.equal(viatomEcgModelProfiles.HHM4, undefined);
  assert.equal(viatomEcgModelProfiles.Pulsebit, undefined);
});
test("all23 selected models retain identity,INFO-only setup and exact family command/sequence/data policies", async () => {
  for (const [model, id, family] of modelCases) {
    const f = ecgModelPeer(model),
      c = createViatomEcgModel(f.options);
    try {
      await c.ready;
      assert.deepEqual(
        f.fileState.commands.map((r) => r.command),
        [225],
      );
      const m = c.metadata();
      assert.equal(m.model, model);
      assert.equal(m.sdkModelId, id);
      assert.equal(m.family, family);
      assert.equal(m.info.serial, "SYNTHETIC");
      assert.equal(m.identity, "selected-link-and-pinned-native-info");
      assert.equal(f.fileState.commands[0].sequence, family === "er2" ? 1 : 0);
      const r = await c.read();
      assert.equal(r.data.family, family);
      assert.equal(r.frame.command, family === "er3" ? 6 : 3);
      assert.equal(r.clock.timeMs, r.frame.receivedTimeMs);
      assert.equal(r.clockBasis, "host-receipt");
      if (family === "er1" || family === "er2") {
        assert.deepEqual([...r.data.wave.values], counts);
        assert.equal(r.data.wave.invalid.at(-1), 1);
        assert.equal(r.data.wave.millivolts, null);
        assert.deepEqual(
          f.fileState.commands[1].payload,
          family === "er1" ? Uint8Array.of(125) : new Uint8Array(),
        );
        assert.equal((await c.listFiles()).files[0].name, nativeName);
        assert.equal(c.getMode, undefined);
      } else {
        assert.equal((await c.getMode()).mode, 0xf2345678);
        assert.equal(c.listFiles, undefined);
        assert.ok(r.data.wave.decoded.values instanceof Int16Array);
      }
      assert.ok((await c.getConfig()).raw instanceof Uint8Array);
    } finally {
      const report = await c.close();
      assert.equal(report.forced, false);
      assert.equal(report.nativeAcquisitionStopped, false);
    }
  }
});
test("ER and Lepod model native downloads share exact opaque bytes,bounds,awaited chunks and acknowledged END", async () => {
  for (const model of ["ER1-S", "DuoEK", "Lepod Pro"]) {
    const f = ecgModelPeer(model),
      c = createViatomEcgModel(f.options),
      chunks = [];
    try {
      await c.ready;
      const r = await c.readFile(nativeName, {
        onChunk: async (part) => {
          await Promise.resolve();
          chunks.push(part);
        },
      });
      assert.deepEqual(
        r.bytes,
        model === "Lepod Pro" ? monitorFile : opaqueRecording,
      );
      assert.equal(r.complete, true);
      assert.equal(f.fileState.ends, 1);
      assert.equal(chunks.at(-1).done, true);
      assert.equal(r.end.command, 244);
      assert.equal(r.family, viatomEcgModelProfiles[model].family);
      if (model === "DuoEK")
        assert.ok(
          f.fileState.commands
            .filter((r) => r.command >= 242 && r.command <= 244)
            .every((r) => r.sequence === 0),
        );
    } finally {
      await c.close();
    }
  }
});
test("compact common getters retain concrete product metadata,raw frames and target user with one demand cursor", async () => {
  for (const model of ["HHM1", "HHM2", "Lepod Pro"]) {
    const f = ecgModelPeer(model),
      monitor = model === "Lepod Pro";
    const d = createHealthApi({
      board: viatomEcgModelDevice(
        {
          ecg: true,
          heartRate: true,
          profile: true,
          ...(monitor
            ? { oxygenSaturation: true, temperature: true, respiration: true }
            : {}),
        },
        f.options,
      ),
    }).device("board");
    try {
      await d.start({});
      const p = await d.getProfile();
      assert.equal(p.data.profile.model, model);
      assert.equal(f.fileState.commands.length, 1);
      const r = await d.getEcg();
      assert.equal(r.status, "ok");
      assert.equal(r.raw.source.targetUserId, "fixture-owner");
      assert.ok(r.raw.frame.raw instanceof Uint8Array);
      assert.equal(r.raw.index, 0);
      assert.equal((await d.getHeartRate()).raw.index, 1);
      assert.equal(d.api.connection().metadata().model, model);
      assert.equal((await d.getSleep()).status, "unsupported");
      assert.equal(d.specific, undefined);
      if (monitor) {
        assert.ok(
          (await d.getTemperature()).data.temperature.rawValues instanceof
            Uint16Array,
        );
        assert.ok(
          (await d.getRespiration()).data.respiration.values instanceof
            Uint16Array,
        );
      }
    } finally {
      await d.disconnect();
    }
  }
});
test("required pins and incompatible family,auth,protocol and mapping options reject before opening a link", () => {
  const f = ecgModelPeer();
  for (const change of [
    { model: "Pulsebit" },
    { model: "HHM4" },
    { model: "duoek" },
    { model: "__proto__" },
    { profile: "auto" },
    { expectedSerial: "" },
    { expectedSerial: "ÃƒÆ’Ã‚Â©" },
    { expectedBranch: "short" },
    { expectedFirmware: undefined },
    { expectedFirmware: [1, 2, 3, NaN] },
    { family: "er1" },
    { fileAccess: {} },
    { expectedInfo: {} },
    { decode: { wave: "guess" } },
  ])
    assert.throws(
      () => createViatomEcgModel({ ...f.options, ...change }),
      code("input"),
    );
  assert.throws(
    () => viatomEcgModelDevice({ oxygenSaturation: true }, f.options),
    code("input"),
  );
  assert.throws(() => viatomEcgModelDevice({}, f.options), code("input"));
  const p = ecgModelPeer("Lepod Pro");
  assert.throws(
    () => createViatomEcgModel({ ...p.options, calibration: "native-counts" }),
    code("input"),
  );
  assert.equal(f.fileState.commands.length, 0);
});
test("wrong serial,branch or firmware closes without any live/file request", async () => {
  for (const change of [
    { expectedSerial: "OTHER" },
    { expectedBranch: "OTHER001" },
    { expectedFirmware: [9, 0, 5, 0] },
  ]) {
    const f = ecgModelPeer("ER1-W"),
      c = createViatomEcgModel({ ...f.options, ...change });
    await assert.rejects(c.ready, code("ownership"));
    await c.close();
    assert.deepEqual(
      f.fileState.commands.map((r) => r.command),
      [225],
    );
    assert.equal(c.closed, true);
  }
});
test("snapshotted serial,firmware,model,source and returned metadata cannot change session identity", async () => {
  const f = ecgModelPeer("HHM3"),
    options = {
      ...f.options,
      source: { ...f.options.source },
      expectedFirmware: [1, 0, 5, 0],
    },
    c = createViatomEcgModel(options);
  options.model = "ER1";
  options.expectedFirmware[0] = 9;
  options.source.targetUserId = "wrong";
  try {
    await c.ready;
    const m = c.metadata();
    m.info.serial = "changed";
    m.info.raw.fill(0);
    assert.equal(c.metadata().model, "HHM3");
    assert.equal(c.metadata().info.serial, "SYNTHETIC");
    assert.equal((await c.read()).source.targetUserId, "fixture-owner");
    await c.getInfo();
  } finally {
    await c.close();
  }
});
test("INFO refresh repeats the identity guard and never accepts a swapped serial", async () => {
  let queries = 0;
  const f = ecgModelPeer("ER2-S", {
      respond: ({ command }) => {
        if (command !== 225) return;
        const b = info();
        if (++queries > 1) b[38] = 88;
        return b;
      },
    }),
    c = createViatomEcgModel(f.options);
  try {
    await c.ready;
    await assert.rejects(c.getInfo(), code("ownership"));
    assert.equal(c.metadata().info.serial, "SYNTHETIC");
  } finally {
    await c.close();
  }
});
test("model and generic ECG imports share link ownership and release it after close", async () => {
  const f = ecgModelPeer("ER1-H"),
    a = createViatomEcgModel(f.options);
  await a.ready;
  const { profile, model, ...options } = f.options,
    b = createViatomEcg({ ...options, family: "er1" });
  await assert.rejects(b.ready, code("ownership"));
  await b.close();
  await a.close();
  const fresh = ecgModelPeer("ER1-H"),
    next = createViatomEcgModel(fresh.options);
  await next.ready;
  await next.close();
});
test("model-native cancellation fences a held file and retains bounded END/close behavior", async () => {
  const abort = new AbortController(),
    f = ecgModelPeer("DuoEK", { holdChunk: true }),
    c = createViatomEcgModel({ ...f.options, signal: abort.signal });
  await c.ready;
  const pending = c.readFile(nativeName);
  for (let n = 0; n < 50 && !f.fileState.held; n++)
    await new Promise((r) => setTimeout(r, 1));
  assert.ok(f.fileState.held);
  abort.abort();
  await assert.rejects(pending);
  await c.close();
  assert.equal(c.closed, true);
});

test("all23 selectors use the exact granted BLE/Capacitor GATT route and detach the device on close", async () => {
  for (const [model] of modelCases) {
    const f = ecgModelPeer(model, {}, viatomEcgGatt),
      c = createViatomEcgModel(f.options);
    try {
      await c.ready;
      await c.read();
      assert.deepEqual(f.requested, [
        viatomEcgGatt.service,
        viatomEcgGatt.command,
        viatomEcgGatt.response,
      ]);
      assert.equal(c.metadata().model, model);
    } finally {
      await c.close();
      assert.equal(f.device.gatt.connected, false);
    }
  }
});
