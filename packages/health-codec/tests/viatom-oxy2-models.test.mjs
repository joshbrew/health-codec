import test from "node:test";
import assert from "node:assert/strict";
import * as modern from "../dist/local/viatom/oxy2-models.js";
import * as all from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import { info, gattFixture, recording } from "./fixtures/viatom.mjs";
import { nativeName } from "./fixtures/viatom-files.mjs";
import { rawPpgPayload } from "./fixtures/viatom-raw-ppg.mjs";
import { oxy2ModelPeer } from "./fixtures/viatom-oxy2-models.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0));

test("nine exact modern labels share canonical public factory/error identity and immutable E8FB policies", () => {
  assert.strictEqual(modern.createViatomOxy2Model, all.createViatomOxy2Model);
  assert.strictEqual(modern.ViatomError, all.ViatomError);
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(modern.viatomOxy2ModelProfiles).map(([k, v]) => [
        k,
        v.sdkModelId,
      ]),
    ),
    {
      "O2Ring SF": 219,
      O2MP: 220,
      "O2Ring SP": 221,
      "O2Ring SC": 226,
      "O2Ring S": 124,
      "S8-AW": 144,
      "Band-WU": 175,
      SHQO2Pro: 180,
      "O2RMed S": 227,
    },
  );
  for (const p of Object.values(modern.viatomOxy2ModelProfiles)) {
    assert.ok(Object.isFrozen(p));
    assert.strictEqual(p.gatt, all.viatomGatt.oxy2);
  }
  assert.equal("snapshotOxy2Model" in all, false);
});
test("each exact model opens E8FB only and sends INFO before data,without automatic auth/clock/control writes", async () => {
  for (const [model, policy] of Object.entries(
    modern.viatomOxy2ModelProfiles,
  )) {
    const peer = oxy2ModelPeer({ model }),
      g = gattFixture("oxy2", policy.gatt, { peer }),
      c = modern.createViatomOxy2Model(g.options);
    peer.options.expectedInfoPayload.fill(0);
    try {
      await c.ready;
      const m = c.metadata();
      assert.equal(m.model, model);
      assert.equal(m.sdkModelId, policy.sdkModelId);
      assert.equal(m.radio, "e8fb");
      assert.equal(m.info.serial, "SYNTHETIC");
      assert.deepEqual(
        peer.calls.map((p) => p[1]),
        [225],
      );
      assert.deepEqual(g.requested, [
        policy.gatt.service,
        policy.gatt.command,
        policy.gatt.response,
      ]);
    } finally {
      await c.close();
    }
  }
});
test("modern05 parser retains all source bits and signed views;zero rows are data and every incomplete count/body rejects", () => {
  const b = rawPpgPayload(),
    p = modern.decodeViatomOxy2Ppg(b);
  b.fill(0);
  assert.equal(p.profile, "oxy2-raw-ppg-sdk139");
  assert.equal(p.command, 5);
  assert.equal(p.nominalSampleRateHz, null);
  assert.deepEqual([...p.infrared], [4294967295, 156]);
  assert.deepEqual([...p.redSdkSigned], [-2147483648, 246]);
  assert.strictEqual(p.red.buffer, p.redSdkSigned.buffer);
  assert.equal(p.raw[2], 255);
  const z = modern.decodeViatomOxy2Ppg(Uint8Array.of(0, 0));
  assert.equal(z.kind, "samples");
  assert.equal(z.count, 0);
  for (const v of [
    new Uint8Array(),
    Uint8Array.of(0),
    new Uint8Array(3),
    rawPpgPayload().slice(0, -1),
    Uint8Array.of(...rawPpgPayload(), 0),
    new Uint8Array(new SharedArrayBuffer(2)),
  ])
    assert.throws(() => modern.decodeViatomOxy2Ppg(v));
  const max = modern.decodeViatomOxy2Ppg(
    rawPpgPayload(
      Array.from({ length: 7281 }, () => [4294967295, 2147483648, 255]),
    ),
  );
  assert.equal(max.count, 7281);
});
test("raw demand05/payload0701 preserves frame/source/host clocks and counts only delivered optical rows", async () => {
  let n = 0;
  const p = oxy2ModelPeer({
      respond: ({ command }) =>
        command === 5 ? rawPpgPayload(n++ === 1 ? [] : undefined) : undefined,
    }),
    c = modern.createViatomOxy2Model(p.options);
  try {
    await c.ready;
    const a = await c.getRawPpg(),
      b = await c.getRawPpg(),
      d = await c.getRawPpg();
    assert.deepEqual([a.startIndex, b.startIndex, d.startIndex], [0, 2, 2]);
    assert.deepEqual([a.index, b.index, d.index], [0, 1, 2]);
    assert.equal(b.data.count, 0);
    assert.equal(a.frame.family, "oxy2");
    assert.deepEqual(a.frame.payload, rawPpgPayload());
    assert.equal(a.source.targetUserId, "fixture-owner");
    assert.equal(a.clock.timeMs, a.receivedTimeMs);
    assert.equal(a.clockBasis, "host-receipt");
    assert.deepEqual(p.calls[1].slice(0, -1), [165, 5, 250, 0, 1, 2, 0, 7, 1]);
    assert.deepEqual(
      p.calls.map((p) => p[1]),
      [225, 5, 5, 5],
    );
  } finally {
    await c.close();
  }
});
test("common model/raw optical getters and cached profile stay distinct from combined04 display observations", async () => {
  const p = oxy2ModelPeer({
      model: "O2Ring SP",
      respond: ({ command }) => (command === 5 ? rawPpgPayload() : undefined),
    }),
    d = createHealthApi({
      ox: modern.viatomOxy2ModelDevice(
        { ppg: "raw-optical", heartRate: true, profile: true },
        p.options,
      ),
    }).device("ox");
  assert.equal(p.calls.length, 0);
  try {
    await d.start({});
    assert.equal((await d.getProfile()).data.profile.sdkModelId, 221);
    const r = await d.getPpg();
    assert.equal(r.data.ppg.command, 5);
    assert.deepEqual([...r.data.ppg.red], [2147483648, 246]);
    assert.equal(r.raw.kind, "raw-ppg");
    const h = await d.getHeartRate();
    assert.deepEqual([...h.data.heartRate.values], [65]);
    assert.equal(h.raw.readings[0].motion, 23);
    assert.deepEqual(
      p.calls.map((p) => p[1]),
      [225, 5, 4],
    );
    assert.equal("specific" in d, false);
    assert.equal(d.api.connection().metadata().model, "O2Ring SP");
  } finally {
    await d.disconnect();
  }
  const q = oxy2ModelPeer(),
    w = createHealthApi({
      ox: modern.viatomOxy2ModelDevice({ ppg: true }, q.options),
    }).device("ox");
  try {
    await w.start({});
    assert.deepEqual(
      [...(await w.getPpg()).data.ppg[0].values],
      [10, 156, 246, 20],
    );
    assert.deepEqual(
      q.calls.map((p) => p[1]),
      [225, 4],
    );
  } finally {
    await w.disconnect();
  }
});
test("all stable INFO fields recheck at setup/refresh/list while calendar/MTU/reserved/extension words may change", async () => {
  for (const at of [0, 1, 5, 9, 17, 20, 22, 37, 38]) {
    for (const op of ["setup", "info", "list"]) {
      let n = 0;
      const p = oxy2ModelPeer({
          respond: ({ command, body }) => {
            if (command !== 225) return;
            const b = body.slice();
            if (op === "setup" || n++ > 0) b[at] ^= 1;
            return b;
          },
        }),
        c = modern.createViatomOxy2Model({
          ...p.options,
          ...(op === "list"
            ? {
                fileAccess: {
                  mode: "host-prepared-plaintext",
                  maxChunkBytes: 64,
                },
              }
            : {}),
        });
      try {
        if (op === "setup") await assert.rejects(c.ready);
        else {
          await c.ready;
          await assert.rejects(
            op === "info" ? c.getInfo() : c.listFiles(),
            (e) => e.code === "ownership",
          );
        }
      } finally {
        await c.close();
      }
    }
  }
  let n = 0;
  const p = oxy2ModelPeer({
      respond: ({ command, body }) => {
        if (command !== 225) return;
        const b = body.slice();
        for (const i of [18, 19, 24, 26, 31, 33, 47]) b[i] = n++;
        return b;
      },
    }),
    c = modern.createViatomOxy2Model(p.options);
  try {
    await c.ready;
    await c.getInfo();
    assert.equal(c.metadata().info.serial, "SYNTHETIC");
  } finally {
    await c.close();
  }
});
test("native config/battery retain all fields;files require explicit preparation and preserve F1/F2/F3/F4 bytes/END", async () => {
  const p = oxy2ModelPeer({ files: true }),
    c = modern.createViatomOxy2Model({
      ...p.options,
      fileAccess: { mode: "host-prepared-plaintext", maxChunkBytes: 64 },
    });
  try {
    await c.ready;
    assert.equal((await c.getBattery()).percent, 85);
    assert.ok((await c.getConfig()).raw instanceof Uint8Array);
    assert.equal((await c.listFiles()).files[0].name, nativeName);
    const f = await c.readFile(nativeName);
    assert.deepEqual(f.bytes, recording("oxy2"));
    assert.equal(p.fileState.ends, 1);
    const r = all.openViatomRecording(f.bytes, { family: "oxy2" });
    assert.equal(r.readBlock(0, 1).count, 1);
  } finally {
    await c.close();
  }
  const q = oxy2ModelPeer(),
    d = modern.createViatomOxy2Model(q.options);
  try {
    await d.ready;
    await assert.rejects(d.listFiles(), (e) => e.code === "access-required");
    assert.deepEqual(
      q.calls.map((p) => p[1]),
      [225],
    );
  } finally {
    await d.close();
  }
});
test("wrong service and identity fail without probing another service or sending data", async () => {
  const p = oxy2ModelPeer(),
    g = gattFixture("oxy2", all.viatomGatt.oxy, { peer: p }),
    c = modern.createViatomOxy2Model(g.options);
  try {
    await assert.rejects(c.ready);
    assert.deepEqual(g.requested, [all.viatomGatt.oxy2.service]);
    assert.equal(p.calls.length, 0);
  } finally {
    await c.close();
  }
});
test("model/profile/provider/pin/budget errors reject before I/O,including missing/invalid snapshots and classic aliases", () => {
  const p = oxy2ModelPeer();
  for (const x of [
    { model: "OxyU SE" },
    { model: "O2M" },
    { model: "__proto__" },
    { profile: "oxy-classic-fe60-sdk139" },
    { family: "oxy2" },
    { expectedInfo: {} },
    { expectedSerial: "SYNTHETIC" },
    { hid: undefined },
    { waveform: false },
    { device: {} },
    { openLink: undefined },
    { expectedInfoPayload: undefined },
    { expectedInfoPayload: new Uint8Array(38) },
    { expectedInfoPayload: new Uint8Array(9000) },
    { maxPayloadBytes: 37 },
    { timeoutMs: 0 },
  ])
    assert.throws(() => modern.createViatomOxy2Model({ ...p.options, ...x }));
  assert.equal(p.calls.length, 0);
});
test("shared ownership/exclusive reads/deadlines/abort close only the owned link", async () => {
  const p = oxy2ModelPeer({
      respond: ({ command }) => (command === 5 ? { noReply: true } : undefined),
    }),
    c = modern.createViatomOxy2Model({ ...p.options, timeoutMs: 20 });
  await c.ready;
  const other = all.createViatom({
    family: "oxy2",
    source: p.options.source,
    expectedDeviceId: "selected",
    openLink: p.options.openLink,
  });
  await assert.rejects(other.ready, (e) => e.code === "ownership");
  await other.close();
  assert.equal(p.state.closeCalls, 0);
  try {
    const r = c.getRawPpg();
    await tick();
    await assert.rejects(c.read(), (e) => e.code === "busy");
    await assert.rejects(r, (e) => e.code === "deadline");
  } finally {
    await c.close();
  }
  const q = oxy2ModelPeer({ hold: true }),
    a = new AbortController(),
    d = modern.createViatomOxy2Model({ ...q.options, signal: a.signal });
  await tick();
  a.abort();
  await assert.rejects(d.ready);
  await d.close();
  assert.equal(q.state.closeCalls, 1);
});

test("every reply fragmentation width preserves modern optical data;bad counts/status/CRC never return samples", async () => {
  for (let fragment = 1; fragment <= 28; fragment++) {
    const p = oxy2ModelPeer({
        fragment,
        respond: ({ command }) => (command === 5 ? rawPpgPayload() : undefined),
      }),
      c = modern.createViatomOxy2Model(p.options);
    try {
      await c.ready;
      assert.deepEqual([...(await c.getRawPpg()).data.motion], [255, 0]);
    } finally {
      await c.close();
    }
  }
  for (const extra of [
    {
      respond: ({ command }) =>
        command === 5 ? Uint8Array.of(1, 0) : undefined,
    },
    {
      respond: ({ command }) =>
        command === 5 ? { payload: rawPpgPayload(), status: 0 } : undefined,
    },
  ]) {
    const p = oxy2ModelPeer(extra),
      c = modern.createViatomOxy2Model(p.options);
    try {
      await c.ready;
      await assert.rejects(c.getRawPpg());
    } finally {
      await c.close();
    }
  }
  const p = oxy2ModelPeer({ badCrc: true }),
    c = modern.createViatomOxy2Model(p.options);
  await assert.rejects(c.ready);
  await c.close();
});
