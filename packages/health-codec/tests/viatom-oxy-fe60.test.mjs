import test from "node:test";
import assert from "node:assert/strict";
import * as fe60 from "../dist/local/viatom/oxy-fe60.js";
import * as all from "../dist/local/viatom.js";
import { viatomOxyModelProfiles } from "../dist/local/viatom/oxy-models.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture, recording } from "./fixtures/viatom.mjs";
import { nativeName } from "./fixtures/viatom-files.mjs";
import { classicInfo, oxyModelPins } from "./fixtures/viatom-oxy-models.mjs";
import { rawPpgPayload } from "./fixtures/viatom-raw-ppg.mjs";
import { fe60Peer } from "./fixtures/viatom-oxy-fe60.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0));

test("FE60 entry shares canonical errors/factory and immutable exact transport,without exporting internal engines", () => {
  assert.strictEqual(fe60.createViatomFe60, all.createViatomFe60);
  assert.strictEqual(fe60.ViatomError, all.ViatomError);
  assert.deepEqual(fe60.viatomFe60Gatt, {
    service: "0000fe60-0000-1000-8000-00805f9b34fb",
    command: "0000fe61-0000-1000-8000-00805f9b34fb",
    response: "0000fe62-0000-1000-8000-00805f9b34fb",
    maxWriteBytes: 20,
    maxNotifyBytes: 65536,
  });
  assert.ok(Object.isFrozen(fe60.viatomFe60Gatt));
  for (const key of [
    "snapshotViatomClassicBinding",
    "snapshotViatomFe60",
    "viatomLiveDevice",
  ])
    assert.equal(key in all, false);
});

test("all35 explicitly selected classic models open only FE60/61/62 and send only identity INFO during setup", async () => {
  assert.equal(Object.keys(viatomOxyModelProfiles).length, 35);
  for (const [model, policy] of Object.entries(viatomOxyModelProfiles)) {
    const peer = fe60Peer({ model }),
      g = gattFixture("oxy", fe60.viatomFe60Gatt, { peer }),
      c = fe60.createViatomFe60(g.options);
    peer.options.expectedInfo.SN = "mutated";
    try {
      await c.ready;
      const m = c.metadata();
      assert.equal(m.model, model);
      assert.equal(m.sdkModelId, policy.sdkModelId);
      assert.equal(m.radio, "fe60");
      assert.equal(m.sdkTransportType, 1);
      assert.equal(m.profile, "oxy-classic-fe60-sdk139");
      assert.equal(m.expectedInfo.SN, "SYNTHETIC");
      assert.deepEqual(
        peer.calls.map((r) => r[1]),
        [20],
      );
      assert.deepEqual(g.requested, [
        fe60.viatomFe60Gatt.service,
        fe60.viatomFe60Gatt.command,
        fe60.viatomFe60Gatt.response,
      ]);
    } finally {
      await c.close();
    }
  }
});

test("missing FE60 fails closed without probing the classic service or changing protocol", async () => {
  const peer = fe60Peer(),
    g = gattFixture("oxy", all.viatomGatt.oxy, { peer }),
    c = fe60.createViatomFe60(g.options);
  try {
    await assert.rejects(c.ready);
    assert.deepEqual(g.requested, [fe60.viatomFe60Gatt.service]);
    assert.equal(peer.calls.length, 0);
  } finally {
    await c.close();
  }
});

test("common raw optical/native profile and heart rate preserve full words,canonical cursor and source clocks", async () => {
  const p = fe60Peer({
    model: "OxyU SE",
    respond: ({ command }) => (command === 28 ? rawPpgPayload() : undefined),
  });
  const d = createHealthApi({
    ring: fe60.viatomFe60Device(
      { ppg: "raw-optical", heartRate: true, profile: true },
      p.options,
    ),
  }).device("ring");
  assert.equal(p.calls.length, 0);
  try {
    await d.start({});
    const profile = (await d.getProfile()).data.profile;
    assert.equal(profile.sdkModelId, 225);
    assert.equal(profile.radio, "fe60");
    const a = await d.getPpg();
    assert.deepEqual([...a.data.ppg.infrared], [4294967295, 156]);
    assert.deepEqual([...a.data.ppg.redSdkSigned], [-2147483648, 246]);
    assert.deepEqual(a.raw.frame.payload, rawPpgPayload());
    assert.equal(a.raw.source.targetUserId, "fixture-owner");
    assert.equal(a.raw.clockBasis, "host-receipt");
    const b = await d.api.connection().getRawPpg();
    assert.equal(b.startIndex, 2);
    const h = await d.getHeartRate();
    assert.ok(h.data.heartRate.values instanceof Uint16Array);
    assert.equal("specific" in d, false);
  } finally {
    await d.disconnect();
  }
});

test("classic file directory/download use one canonical END and preserve finalized raw recording words", async () => {
  const p = fe60Peer({ files: true }),
    c = fe60.createViatomFe60(p.options);
  try {
    await c.ready;
    assert.equal((await c.listFiles()).files[0].name, nativeName);
    const chunks = [],
      f = await c.readFile(nativeName, {
        onChunk: async (chunk) => {
          await tick();
          chunks.push(chunk);
        },
      });
    assert.deepEqual(f.bytes, recording("oxy"));
    assert.equal(p.fileState.ends, 1);
    assert.equal(chunks.at(-1).done, true);
    assert.equal(f.chunks, chunks.length);
    const r = all.openViatomRecording(f.bytes, { family: "oxy" });
    assert.deepEqual([...r.readBlock(0, 2).pulseRate], [65, 65535]);
  } finally {
    const r = await c.close();
    assert.equal(r.fileReadClosed, true);
    assert.equal(r.forced, false);
  }
});

test("volatile INFO is allowed but stable pins revalidate on refresh and file listing", async () => {
  let n = 0;
  const p = fe60Peer({
      respond: ({ command }) =>
        command === 20
          ? classicInfo({
              CurBAT: `${n++}%`,
              SoftwareVer: n > 2 ? "different" : "test",
            })
          : undefined,
    }),
    c = fe60.createViatomFe60(p.options);
  try {
    await c.ready;
    assert.equal((await c.getInfo()).CurBAT, "1%");
    await assert.rejects(c.listFiles(), (e) => e.code === "ownership");
  } finally {
    await c.close();
  }
});

test("protocol/provider/stable pin/budget errors and A5-only model labels reject before I/O", () => {
  const p = fe60Peer();
  for (const x of [
    ...["O2Ring SF", "O2MP", "O2Ring SP", "O2Ring SC", "__proto__"].map(
      (model) => ({ model }),
    ),
    { profile: "oxy-classic-models-sdk139" },
    { family: "oxy" },
    { hid: undefined },
    { fileAccess: undefined },
    { device: {} },
    { openLink: undefined },
    { expectedInfo: undefined },
    { expectedInfo: Object.create(oxyModelPins()) },
    { expectedInfo: { ...oxyModelPins(), FileList: "[]" } },
    { timeoutMs: 0 },
    { maxPayloadBytes: 0 },
    { waveform: 1 },
  ])
    assert.throws(() => fe60.createViatomFe60({ ...p.options, ...x }));
  assert.equal(p.calls.length, 0);
});

test("shared link ownership rejects competing classic handles without closing the owner", async () => {
  const p = fe60Peer(),
    c = fe60.createViatomFe60(p.options);
  await c.ready;
  const other = all.createViatom({
    family: "oxy",
    source: p.options.source,
    expectedDeviceId: "selected",
    openLink: p.options.openLink,
  });
  try {
    await assert.rejects(other.ready, (e) => e.code === "ownership");
    await other.close();
    assert.equal(p.state.closeCalls, 0);
  } finally {
    await c.close();
  }
});

test("FE60 inherits exclusive reads,deadlines and cancellation with bounded cleanup", async () => {
  const p = fe60Peer({
      respond: ({ command }) =>
        command === 23 ? { noReply: true } : undefined,
    }),
    c = fe60.createViatomFe60({ ...p.options, timeoutMs: 20 });
  try {
    await c.ready;
    const pending = c.read();
    await tick();
    await assert.rejects(c.getBattery(), (e) => e.code === "busy");
    await assert.rejects(pending, (e) => e.code === "deadline");
  } finally {
    await c.close();
  }
  const q = fe60Peer({ hold: true }),
    a = new AbortController(),
    d = fe60.createViatomFe60({ ...q.options, signal: a.signal });
  await tick();
  a.abort();
  await assert.rejects(d.ready);
  await d.close();
  assert.equal(q.state.closeCalls, 1);
});
