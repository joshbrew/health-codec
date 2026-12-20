import test from "node:test";
import assert from "node:assert/strict";
import * as p from "../dist/local/viatom/pc300.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import { pc300Peer, pc300Ecg, pc300Oxygen } from "./fixtures/viatom-pc300.mjs";
const added = [
  ["PC-200-BLE", 104],
  ["CMI_PC303", 122],
  ["PC-200", 186],
  ["QC-200", 187],
  ["DUAL-SPP", 191],
];
const tick = () => new Promise((r) => setTimeout(r, 0));
test("five audited PC300 sibling selections retain literal SDK IDs and one frozen BLE protocol without discovery aliases", () => {
  for (const [model, id] of added) {
    const profile = p.viatomPc300Profiles[model];
    assert.equal(profile.sdkModelId, id);
    assert.strictEqual(profile.gatt, p.viatomPc300Profiles.PC_300SNT.gatt);
    assert.ok(Object.isFrozen(profile));
    assert.throws(() => {
      profile.sdkModelId = 0;
    });
  }
  assert.ok(Object.isFrozen(p.viatomPc300Profiles));
  for (const model of [
    "PC200",
    "QC200",
    "CMI-PC303",
    "DUAL-SPP-CLASSIC",
    "PC-200-SPP",
  ])
    assert.throws(() => p.createViatomPc300({ ...pc300Peer().options, model }));
});
test("each new model/both INFO editions uses granted BLE and three exact native pins with no acquisition/settings or serial emulation", async () => {
  for (const [model, id] of added)
    for (const infoEdition of ["ff02", "ff04"]) {
      const name = new TextEncoder().encode(model),
        nativeId = Uint8Array.of(id, 99, 128),
        x = pc300Peer({ model, infoEdition, name, id: nativeId }),
        g = gattFixture("oxy2", p.viatomPc300Profiles[model].gatt, { peer: x }),
        c = p.createViatomPc300(g.options);
      await c.ready;
      const m = c.metadata();
      assert.equal(m.model, model);
      assert.equal(m.sdkModelId, id);
      assert.deepEqual(m.nativeIdentity.raw, name);
      assert.deepEqual(m.nativeId.raw, nativeId);
      assert.equal(m.infoEdition, infoEdition);
      assert.equal(m.automaticMeasurementStart, false);
      assert.deepEqual(
        x.requests.map((r) => [r[2], r[4]]),
        [
          [255, 1],
          [255, 16],
          [255, infoEdition === "ff02" ? 2 : 4],
        ],
      );
      assert.equal(g.device.transport, "capacitor-bluetooth-le");
      await c.close();
      assert.equal(g.device.gatt.connected, false);
    }
});
test("each new selected model exposes full correlated sensor/raw fields through common handles and one canonical native cursor", async () => {
  for (const [model, id] of added) {
    const x = pc300Peer({ model }),
      d = createHealthApi({
        monitor: p.viatomPc300Device(
          {
            ecg: true,
            bloodPressure: true,
            oxygenSaturation: true,
            ppg: true,
            glucose: true,
            temperature: true,
            events: true,
            profile: true,
          },
          x.options,
        ),
      }).device("monitor");
    await d.start({});
    assert.equal((await d.getProfile()).data.profile.sdkModelId, id);
    x.emit(50, 0, pc300Ecg());
    const ecg = await d.getEcg();
    assert.equal(ecg.data.ecg.sourceWords.length, 25);
    assert.equal(ecg.data.ecg.values.length, 25);
    assert.equal(ecg.data.ecg.startIndex, 0);
    assert.equal(ecg.raw.source.deviceId, "selected");
    x.emit(67, 1, Uint8Array.of(255, 255, 100, 80, 79));
    assert.equal(
      (await d.getBloodPressure()).data.bloodPressure.systolicRaw,
      32767,
    );
    x.emit(83, 0, pc300Oxygen());
    assert.equal(
      (await d.getOxygenSaturation()).data.oxygenSaturation.parameters
        .pulseRate,
      65535,
    );
    x.emit(82, 1, Uint8Array.of(255, 128, 0, 127, 1));
    const ppg = (await d.getPpg()).data.ppg;
    assert.equal(ppg.samples.length, 5);
    assert.equal(ppg.startIndex, 0);
    x.emit(226, 1, Uint8Array.of(0, 1, 35));
    assert.equal((await d.getGlucose()).data.glucose.value, 12.3);
    x.emit(114, 1, Uint8Array.of(0, 2, 188));
    assert.equal((await d.getTemperature()).data.temperature.valueCelsius, 37);
    x.emit(226, 3, Uint8Array.of(0, 255, 255));
    assert.equal((await d.getEvents()).raw.data.analyte, "cholesterol");
    assert.equal(await d.api.connection().read(), null);
    assert.equal("specific" in d, false);
    await d.disconnect();
  }
});
test("each added model preserves explicit native modes/acquisition request semantics without treating model selection as sensor availability proof", async () => {
  for (const [model, id] of added) {
    const x = pc300Peer({ model }),
      c = p.createViatomPc300(x.options);
    await c.ready;
    assert.equal((await c.getInfo()).sdkModelId, id);
    assert.equal((await c.getBpMode()).data.mode, "child");
    await c.setBpMode(1);
    assert.equal((await c.getTempMode()).data.unit, "°F");
    await c.setTempMode(17);
    await c.getGlucometerType();
    await c.getEcgStatus();
    await c.startEcg();
    await c.setEcgDigit(1);
    await c.stopEcg();
    await c.startBloodPressure();
    await c.stopBloodPressure();
    assert.equal(await c.read(), null);
    const count = x.requests.length;
    await c.close();
    assert.equal(x.requests.length, count);
  }
});
test("all new model policies fail closed on native pin changes and release retained records/bytes through the shared lifecycle", async () => {
  for (const [model] of added) {
    let changed = false;
    const x = pc300Peer({
        model,
        respond: (q) =>
          changed && q.command === 255 && q.parameter === 1
            ? Uint8Array.of(0)
            : undefined,
      }),
      c = p.createViatomPc300(x.options);
    await c.ready;
    x.emit(50, 0, pc300Ecg());
    changed = true;
    await assert.rejects(c.getInfo(), (e) => e.code === "ownership");
    await tick();
    await assert.rejects(c.read());
    assert.equal(c.stats().queuedFrames, 0);
    assert.equal(c.stats().queuedBytes, 0);
    await c.close();
  }
});
