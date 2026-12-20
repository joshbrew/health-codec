import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import {
  viatomOxyModelDevice,
  createViatomOxyModel,
} from "../dist/local/viatom/oxy-models.js";
import { viatomFe60Device } from "../dist/local/viatom/oxy-fe60.js";
import {
  viatomOxy2ModelDevice,
  viatomOxy2AutomaticDevice,
  createViatomOxy2Model,
  createViatomOxy2Automatic,
} from "../dist/local/viatom/oxy2-models.js";
import { oxyModelPeer } from "./fixtures/viatom-oxy-models.mjs";
import { fe60Peer } from "./fixtures/viatom-oxy-fe60.mjs";
import { oxy2ModelPeer } from "./fixtures/viatom-oxy2-models.mjs";
import { oxy2AutomaticPeer } from "./fixtures/viatom-oxy2-automatic.mjs";
import { rawPpgPayload } from "./fixtures/viatom-raw-ppg.mjs";
import { nativeName } from "./fixtures/viatom-files.mjs";
import { recording } from "./fixtures/viatom.mjs";
const classic = {
  O2: 1,
  SleepO2: 3,
  O2NCI: 48,
  "BBSM S1": 64,
  "AI-S100": 72,
  O2S: 170,
  "Lepu PO6": 171,
  BM10: 182,
  JFR1001: 193,
  JFK1001: 197,
  OMP: 213,
  "O2R WAVE": 222,
};
const modern = {
  "O2Ring S": 124,
  "S8-AW": 144,
  "Band-WU": 175,
  SHQO2Pro: 180,
  "O2RMed S": 227,
};

test("each newly selected classic label retains raw optical/common/native file access through both explicit radio facades", async () => {
  for (const [name, id] of Object.entries(classic))
    for (const [peer, factory] of [
      [oxyModelPeer, viatomOxyModelDevice],
      [fe60Peer, viatomFe60Device],
    ]) {
      const p = peer({
          model: name,
          files: true,
          respond: ({ command }) =>
            command === 28 ? rawPpgPayload() : undefined,
        }),
        d = createHealthApi({
          ring: factory(
            { ppg: "raw-optical", heartRate: true, profile: true },
            { ...p.options, waveform: false },
          ),
        }).device("ring");
      assert.equal(p.calls.length, 0);
      try {
        await d.start({});
        const profile = (await d.getProfile()).data.profile;
        assert.equal(profile.model, name);
        assert.equal(profile.sdkModelId, id);
        const optical = await d.getPpg();
        assert.equal(optical.data.ppg.command, 28);
        assert.deepEqual(
          [...optical.data.ppg.redSdkSigned],
          [-2147483648, 246],
        );
        assert.equal(optical.raw.source.targetUserId, "fixture-owner");
        assert.deepEqual(
          [...(await d.getHeartRate()).data.heartRate.values],
          [511],
        );
        const c = d.api.connection();
        assert.equal((await c.listFiles()).files[0].name, nativeName);
        assert.deepEqual(
          (await c.readFile(nativeName)).bytes,
          recording("oxy"),
        );
        assert.equal(p.fileState.ends, 1);
      } finally {
        await d.disconnect();
      }
    }
});
test("each new OxyII label uses native demand/files or the separate automatic FIFO with concrete identity/source and expected raw fields", async () => {
  for (const [name, id] of Object.entries(modern)) {
    const p = oxy2ModelPeer({
        model: name,
        files: true,
        respond: ({ command }) => (command === 5 ? rawPpgPayload() : undefined),
      }),
      d = createHealthApi({
        ring: viatomOxy2ModelDevice(
          { ppg: "raw-optical", heartRate: true, profile: true },
          {
            ...p.options,
            fileAccess: { mode: "host-prepared-plaintext", maxChunkBytes: 64 },
          },
        ),
      }).device("ring");
    try {
      await d.start({});
      assert.equal((await d.getProfile()).data.profile.sdkModelId, id);
      assert.equal((await d.getPpg()).data.ppg.command, 5);
      assert.deepEqual(
        [...(await d.getHeartRate()).data.heartRate.values],
        [65],
      );
      const c = d.api.connection();
      await c.getConfig();
      assert.equal((await c.listFiles()).files[0].name, nativeName);
      assert.deepEqual((await c.readFile(nativeName)).bytes, recording("oxy2"));
      assert.equal(p.fileState.ends, 1);
    } finally {
      await d.disconnect();
    }
    const q = oxy2AutomaticPeer({ model: name }),
      a = createHealthApi({
        ring: viatomOxy2AutomaticDevice(
          {
            ppg: "raw-optical",
            accelerometer: true,
            sleep: true,
            profile: true,
          },
          q.options,
        ),
      }).device("ring");
    try {
      await a.start({});
      const m = (await a.getProfile()).data.profile;
      assert.equal(m.model, name);
      assert.equal(m.sdkModelId, id);
      assert.equal(m.family, "oxy2");
      q.emit(19);
      assert.equal((await a.getPpg()).data.ppg.infrared[0], 4294967295);
      q.emit(20);
      assert.deepEqual(
        [...(await a.getAccelerometer()).data.accelerometer.x],
        [-32768, 0],
      );
      q.emit(17);
      assert.equal((await a.getSleep()).data.sleep.wakeCountRaw, 255);
      assert.deepEqual(
        q.calls.map((x) => x[1]),
        [225],
      );
    } finally {
      await a.disconnect();
    }
  }
});
test("source labels stay canonical:registry-symbol spellings,marketing-like aliases and wrong dispatchers reject before I/O", () => {
  const p = oxyModelPeer();
  for (const model of [
    "CheckO2",
    "RingO2",
    "AI S100",
    "O2Ring S",
    "O2Ring-S",
    "MODEL_CHECKO2",
  ])
    assert.throws(() => createViatomOxyModel({ ...p.options, model }));
  assert.equal(p.calls.length, 0);
  const q = oxy2ModelPeer(),
    r = oxy2AutomaticPeer();
  for (const model of [
    "O2",
    "O2NCI",
    "O2Ring-S",
    "SHQO2 Pro",
    "O2RMed-S",
    "MODEL_O2RING_S",
  ]) {
    assert.throws(() => createViatomOxy2Model({ ...q.options, model }));
    assert.throws(() => createViatomOxy2Automatic({ ...r.options, model }));
  }
  assert.equal(q.calls.length, 0);
  assert.equal(r.calls.length, 0);
});
