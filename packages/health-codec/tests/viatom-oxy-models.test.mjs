import test from "node:test";
import assert from "node:assert/strict";
import * as model from "../dist/local/viatom/oxy-models.js";
import * as all from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture, recording } from "./fixtures/viatom.mjs";
import { nativeName } from "./fixtures/viatom-files.mjs";
import {
  oxyModelPeer,
  classicInfo,
  oxyModelPins,
} from "./fixtures/viatom-oxy-models.mjs";
const models = {
  O2Ring: 4,
  O2M: 25,
  BabyO2: 13,
  BabyO2N: 29,
  O2BAND: 2,
  WearO2: 5,
  SleepU: 6,
  Oxylink: 10,
  KidsO2: 11,
  Oxyfit: 20,
  OxyRing: 63,
  OxyU: 69,
  CMRing: 66,
  "O2M-WPS": 101,
  "Oxyfit-WPS": 112,
  "KidsO2-WPS": 113,
  O2RingF: 203,
  "O2Ring-RE": 217,
  "OxyU SE": 225,
  SHQFlex: 232,
  "O2 Intg": 233,
  "MT PO2": 242,
  "MT PO4": 243,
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
const tick = () => new Promise((r) => setTimeout(r, 0));
test("35 exact classic model policies preserve distinct SDK labels,immutable GATT and aggregate identity", () => {
  assert.strictEqual(model.createViatomOxyModel, all.createViatomOxyModel);
  assert.strictEqual(model.ViatomError, all.ViatomError);
  assert.deepEqual(
    Object.keys(model.viatomOxyModelProfiles),
    Object.keys(models),
  );
  assert.ok(Object.isFrozen(model.viatomOxyModelProfiles));
  for (const [name, id] of Object.entries(models)) {
    const p = model.viatomOxyModelProfiles[name];
    assert.equal(p.sdkModelId, id);
    assert.equal(p.family, "oxy");
    assert.strictEqual(p.gatt, model.viatomGatt.oxy);
    assert.ok(Object.isFrozen(p));
  }
  assert.equal("viatomLiveDevice" in all, false);
});
test("all35 selections use exact classic structural GATT and stable native INFO pins without clock/auth/probe commands", async () => {
  for (const name of Object.keys(models)) {
    const p = oxyModelPeer({ model: name }),
      g = gattFixture("oxy", model.viatomGatt.oxy, { peer: p }),
      c = model.createViatomOxyModel(g.options);
    p.options.expectedInfo.SN = "changed";
    await c.ready;
    const m = c.metadata();
    assert.equal(m.model, name);
    assert.equal(m.sdkModelId, models[name]);
    assert.equal(m.profile, "oxy-classic-models-sdk139");
    assert.equal(m.expectedInfo.SN, "SYNTHETIC");
    assert.deepEqual(
      p.calls.map((r) => r[1]),
      [20],
    );
    assert.deepEqual(g.requested, [
      model.viatomGatt.oxy.service,
      model.viatomGatt.oxy.command,
      model.viatomGatt.oxy.response,
    ]);
    await c.close();
  }
});
test("volatile native battery/time/file-list fields can change while stable serial/software/hardware/branch remain enforced", async () => {
  let n = 0;
  const p = oxyModelPeer({
      respond: ({ command }) =>
        command === 20
          ? classicInfo({
              CurBAT: `${n++}%`,
              CurTIME: `time-${n}`,
              FileList: `[file${n}]`,
              Future: { n },
            })
          : undefined,
    }),
    c = model.createViatomOxyModel(p.options);
  await c.ready;
  assert.equal(c.metadata().info.CurBAT, "0%");
  assert.equal((await c.getInfo()).CurBAT, "1%");
  const files = await c.listFiles();
  assert.equal(files.files[0].name, "file3");
  assert.equal(c.metadata().info.json.Future.n, 3);
  assert.equal(c.metadata().expectedInfo.SN, "SYNTHETIC");
  await c.close();
});
test("every stable identity mismatch rejects during setup and on INFO/list refresh,with exact scalar types", async () => {
  for (const field of [
    "SN",
    "SoftwareVer",
    "HardwareVer",
    "BranchCode",
    "Model",
  ]) {
    for (const operation of ["setup", "info", "list"]) {
      let count = 0;
      const p = oxyModelPeer({
        respond: ({ command }) =>
          command === 20
            ? classicInfo({
                Model: "native-model",
                ...(operation === "setup" || count++ > 0
                  ? { [field]: "different" }
                  : {}),
              })
            : undefined,
      });
      p.options.expectedInfo.Model = "native-model";
      const c = model.createViatomOxyModel(p.options);
      if (operation === "setup")
        await assert.rejects(c.ready, (e) => e.code === "ownership");
      else {
        await c.ready;
        await assert.rejects(
          operation === "info" ? c.getInfo() : c.listFiles(),
          (e) => e.code === "ownership",
        );
      }
      await c.close();
    }
  }
  const p = oxyModelPeer({
    respond: ({ command }) =>
      command === 20 ? classicInfo({ SoftwareVer: 1 }) : undefined,
  });
  p.options.expectedInfo.SoftwareVer = "1";
  const c = model.createViatomOxyModel(p.options);
  await assert.rejects(c.ready, (e) => e.code === "ownership");
  await c.close();
});
test("common/native handles preserve concrete model metadata and canonical correlated raw data/getter shapes", async () => {
  const p = oxyModelPeer(),
    d = createHealthApi({
      ring: model.viatomOxyModelDevice(
        {
          oxygenSaturation: true,
          heartRate: true,
          ppg: true,
          activity: true,
          profile: true,
        },
        p.options,
      ),
    }).device("ring");
  assert.equal(p.calls.length, 0);
  await d.start({});
  const profile = await d.getProfile();
  assert.equal(profile.data.profile.model, "SleepU");
  assert.equal(profile.data.profile.sdkModelId, 6);
  const o = await d.getOxygenSaturation();
  assert.deepEqual([...o.data.oxygenSaturation.values], [97, 97]);
  assert.equal(o.raw.readings[0].pulseRate, 511);
  assert.equal(o.raw.source.targetUserId, p.options.source.targetUserId);
  const h = await d.getHeartRate();
  assert.ok(h.data.heartRate.values instanceof Uint16Array);
  const w = await d.getPpg();
  assert.equal(w.data.ppg.length, 1);
  assert.deepEqual([...w.data.ppg[0].values], [10, 156, 246, 20]);
  assert.equal(d.api.connection().metadata().model, "SleepU");
  assert.equal("specific" in d, false);
  await d.disconnect();
});
test("native classic file list/download use the canonical transfer/END/cursor and preserve unedited stored words", async () => {
  const p = oxyModelPeer({ files: true }),
    c = model.createViatomOxyModel(p.options);
  await c.ready;
  const list = await c.listFiles();
  assert.equal(list.files[0].name, nativeName);
  const chunks = [],
    f = await c.readFile(nativeName, {
      onChunk: async (chunk) => {
        await tick();
        chunks.push(chunk);
      },
    });
  assert.deepEqual(f.bytes, recording("oxy"));
  assert.equal(p.fileState.ends, 1);
  assert.equal(f.chunks, chunks.length);
  assert.equal(chunks.at(-1).done, true);
  const stored = all.openViatomRecording(f.bytes, { family: "oxy" }),
    block = stored.readBlock(0, 2);
  assert.deepEqual([...block.pulseRate], [65, 65535]);
  assert.equal(stored.metadata().family, "oxy");
  const close = await c.close();
  assert.equal(close.fileReadClosed, true);
  assert.equal(close.forced, false);
});
test("strict stable pin schema and model/protocol/provider/budget choices reject before I/O", () => {
  const p = oxyModelPeer();
  for (const extra of [
    { model: "O2MP" },
    { model: "O2Ring SF" },
    { model: "o2m" },
    { model: "__proto__" },
    { profile: "oxy2" },
    { family: "oxy2" },
    { expectedSerial: "SYNTHETIC" },
    { hid: undefined },
    { fileAccess: undefined },
    { expectedInfo: undefined },
    { expectedInfo: Object.create(oxyModelPins()) },
    { expectedInfo: { ...oxyModelPins(), FileList: "[]" } },
    { expectedInfo: { ...oxyModelPins(), SoftwareVer: "" } },
    { expectedInfo: { ...oxyModelPins(), Model: Infinity } },
    { timeoutMs: 0 },
    { waveform: 1 },
  ])
    assert.throws(() => model.createViatomOxyModel({ ...p.options, ...extra }));
  assert.equal(p.calls.length, 0);
  const q = oxyModelPeer();
  assert.throws(() =>
    model.viatomOxyModelDevice(
      { ppg: true },
      { ...q.options, waveform: false },
    ),
  );
  assert.equal(q.calls.length, 0);
  assert.throws(() =>
    all.createViatom({
      ...q.options,
      family: "oxy2",
      expectedInfo: oxyModelPins(),
    }),
  );
  assert.equal(q.calls.length, 0);
});
test("canonical ownership,exclusive operations,deadlines and cancellation remain shared across old/new entries", async () => {
  const p = oxyModelPeer(),
    first = model.createViatomOxyModel(p.options);
  await first.ready;
  const other = all.createViatom({
    family: "oxy",
    source: p.options.source,
    expectedDeviceId: "selected",
    openLink: p.options.openLink,
  });
  await assert.rejects(other.ready, (e) => e.code === "ownership");
  await other.close();
  assert.equal(p.state.closeCalls, 0);
  await first.close();
  const q = oxyModelPeer({ hold: true }),
    a = new AbortController(),
    c = model.createViatomOxyModel({ ...q.options, signal: a.signal });
  await tick();
  a.abort();
  await assert.rejects(c.ready);
  await c.close();
  const r = oxyModelPeer({
      respond: ({ command }) =>
        command === 23 ? { noReply: true } : undefined,
    }),
    d = model.createViatomOxyModel({ ...r.options, timeoutMs: 20 });
  await d.ready;
  const pending = d.read();
  await tick();
  await assert.rejects(d.getBattery(), (e) => e.code === "busy");
  await assert.rejects(pending, (e) => e.code === "deadline");
  await d.close();
});
