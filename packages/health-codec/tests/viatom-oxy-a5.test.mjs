import test from "node:test";
import assert from "node:assert/strict";
import * as a5 from "../dist/local/viatom/oxy-models.js";
import * as all from "../dist/local/viatom.js";
import * as modern from "../dist/local/viatom/oxy2-models.js";
import { createHealthApi } from "../dist/api/index.js";
import { oxyA5Peer, a5Config } from "./fixtures/viatom-oxy-a5.mjs";
import { gattFixture, info, live, recording } from "./fixtures/viatom.mjs";
import { nativeName } from "./fixtures/viatom-files.mjs";
import { s3Parameters } from "./fixtures/viatom-oxy-s3.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0)),
  handle = (mapping, p) =>
    createHealthApi({ ring: a5.viatomOxyA5Device(mapping, p.options) }).device(
      "ring",
    );
test("common A5 uses one35-model table and canonical exports without leaking internal binding/session tools", () => {
  assert.equal(Object.keys(a5.viatomOxyModelProfiles).length, 35);
  assert.strictEqual(a5.createViatomOxyA5, all.createViatomOxyA5);
  assert.strictEqual(a5.ViatomError, all.ViatomError);
  for (const name of [
    "snapshotOxyA5",
    "snapshotViatomA5Binding",
    "createViatomDemandSession",
  ])
    assert.equal(name in all, false);
});
test("all35 explicit common models select E8FB,query INFO only and retain concrete product/envelope/body metadata", async () => {
  for (const [model, policy] of Object.entries(a5.viatomOxyModelProfiles)) {
    const p = oxyA5Peer({ model }),
      g = gattFixture("oxy2", all.viatomGatt.oxy2, { peer: p }),
      c = a5.createViatomOxyA5(g.options);
    try {
      await c.ready;
      const m = c.metadata();
      assert.equal(m.model, model);
      assert.equal(m.sdkModelId, policy.sdkModelId);
      assert.equal(m.family, "oxy2");
      assert.equal(m.productFamily, "common-oxy");
      assert.equal(m.storedOximetryFamily, "oxy");
      assert.equal(m.radio, "e8fb");
      assert.equal(m.info.serial, "SYNTHETIC");
      assert.deepEqual(g.requested, [
        all.viatomGatt.oxy2.service,
        all.viatomGatt.oxy2.command,
        all.viatomGatt.oxy2.response,
      ]);
      assert.deepEqual(
        p.calls.map((b) => b[1]),
        [225],
      );
      assert.equal("setStreaming" in c, false);
    } finally {
      await c.close();
    }
  }
});
test("SDK12 config preserves every source byte,unknown bits/extensions and all256 switch values", () => {
  for (let value = 0; value < 256; value++) {
    const b = a5Config();
    b[0] = value;
    const c = a5.decodeViatomOxyA5Config(b);
    b.fill(0);
    assert.equal(c.switches, value);
    assert.equal(c.spo2Switch.bit0, !!(value & 1));
    assert.equal(c.spo2Switch.bit1, !!(value & 2));
    assert.equal(c.heartRateSwitch.bit4, !!(value & 16));
    assert.equal(c.heartRateSwitch.bit5, !!(value & 32));
    assert.equal(c.unknownSwitchBits, value & 0xcc);
    assert.deepEqual([...c.extensions], [167]);
    assert.equal(c.storageIntervalRaw, 255);
    assert.equal(c.utcRaw, 128);
    assert.equal(c.autoSwitchRaw, 15);
    assert.equal(c.algorithmAveragingTimeRaw, 3);
  }
  for (let n = 0; n < 12; n++)
    assert.throws(() => a5.decodeViatomOxyA5Config(a5Config().slice(0, n)));
  assert.throws(() =>
    a5.decodeViatomOxyA5Config(new Uint8Array(new SharedArrayBuffer(12))),
  );
});
test("separate02 params preserve unsigned/signed duration,all256 interval flags and optional native80-byte sleep", () => {
  for (let flags = 0; flags < 256; flags++) {
    const b = s3Parameters();
    b[14] = flags;
    const d = a5.decodeViatomOxyA5Parameters(b);
    b.fill(0);
    assert.equal(d.durationRaw, 0xffffffff);
    assert.equal(d.durationSdkSigned, -1);
    assert.equal(d.invalidIvState, flags & 3);
    assert.equal(d.spo2IvState, (flags >> 2) & 3);
    assert.equal(d.hrIvState, (flags >> 4) & 3);
    assert.equal(d.vectorIvState, flags >> 6);
    assert.equal(d.sleep.startTimestampRaw, 0x80000000);
    assert.equal(d.sleep.wakeCountRaw, 255);
    assert.equal(d.sleep.sleepStateRaw, 253);
    assert.equal(d.raw[79], 249);
    assert.equal(d.pulseRate, 65535);
  }
  assert.equal(a5.decodeViatomOxyA5Parameters(s3Parameters(false)).sleep, null);
  for (let n = 0; n < 15; n++)
    assert.throws(() => a5.decodeViatomOxyA5Parameters(new Uint8Array(n)));
});
test("common04 requires complete20-byte params plus6-byte offset/count header;no SDK waveform marker mutation", () => {
  const b = live("oxy2"),
    r = a5.decodeViatomOxyA5Live(b);
  assert.deepEqual([...r.wave.values], [10, 156, 246, 20]);
  assert.equal(r.wave.sourceOffset, 0xffffffff);
  for (let n = 0; n < 26; n++)
    assert.throws(() => a5.decodeViatomOxyA5Live(b.slice(0, n)));
  const empty = b.slice(0, 26);
  empty[24] = 0;
  assert.equal(a5.decodeViatomOxyA5Live(empty).wave.values.length, 0);
  assert.throws(() => a5.decodeViatomOxyA5Live(b.slice(0, -1)));
});
test("native INFO/00/E4/02/04/05 return full source fields and frames with no auth/automatic clock or control writes", async () => {
  const p = oxyA5Peer(),
    c = a5.createViatomOxyA5(p.options);
  try {
    await c.ready;
    assert.equal((await c.getConfig()).raw.length, 13);
    assert.equal((await c.getBattery()).percent, 85);
    const params = await c.getParameters();
    assert.equal(params.frame.command, 2);
    assert.equal(params.frame.family, "oxy2");
    assert.deepEqual(params.frame.payload, params.data.raw);
    assert.equal(params.source.targetUserId, "fixture-owner");
    assert.equal((await c.read()).readings[0].pulseRate, 65);
    const raw = await c.getRawPpg();
    assert.equal(raw.data.command, 5);
    assert.equal(raw.data.nominalSampleRateHz, null);
    assert.deepEqual([...raw.data.infrared], [0xffffffff, 156]);
    assert.deepEqual([...raw.data.redSdkSigned], [-2147483648, 246]);
    assert.deepEqual(
      p.calls.map((b) => b[1]),
      [225, 0, 228, 2, 4, 5],
    );
    assert.deepEqual([...p.calls.at(-1).slice(7, -1)], [7, 1]);
  } finally {
    await c.close();
  }
});
test("familiar common/raw getters and typed model profile share native methods and host receipt data", async () => {
  const p = oxyA5Peer({ model: "O2R WAVE" }),
    d = handle(
      {
        ppg: "raw-optical",
        heartRate: true,
        oxygenSaturation: true,
        profile: true,
      },
      p,
    );
  try {
    assert.equal(p.calls.length, 0);
    await d.start({});
    const m = (await d.getProfile()).data.profile;
    assert.equal(m.sdkModelId, 222);
    assert.equal(m.storedOximetryFamily, "oxy");
    const r = await d.getPpg();
    assert.equal(r.raw.frame.command, 5);
    assert.equal(r.raw.clockBasis, "host-receipt");
    assert.deepEqual([...(await d.getHeartRate()).data.heartRate.values], [65]);
    assert.deepEqual(
      [...(await d.getOxygenSaturation()).data.oxygenSaturation.values],
      [97],
    );
    assert.equal((await d.api.connection().getConfig()).utcRaw, 128);
    assert.equal(
      (await d.api.connection().getParameters()).data.sleep.quietRaw,
      254,
    );
    assert.equal("specific" in d, false);
  } finally {
    await d.disconnect();
  }
  const q = oxyA5Peer(),
    w = handle({ ppg: true }, q);
  await w.start({});
  assert.deepEqual(
    [...(await w.getPpg()).data.ppg[0].values],
    [10, 156, 246, 20],
  );
  await w.disconnect();
});
test("every common model transfers A5 F1/F2/F3/F4 but finalized body remains classic Oxy40,not OxyII trailer", async () => {
  for (const model of Object.keys(a5.viatomOxyModelProfiles)) {
    const p = oxyA5Peer({ model, files: true }),
      c = a5.createViatomOxyA5(p.options);
    try {
      await c.ready;
      assert.equal((await c.listFiles()).files[0].name, nativeName);
      const f = await c.readFile(nativeName, {
        onChunk: async (chunk) => assert.equal(chunk.raw.family, "oxy2"),
      });
      assert.deepEqual(f.bytes, recording("oxy"));
      assert.equal(p.fileState.ends, 1);
      assert.equal(
        all
          .openViatomRecording(f.bytes, {
            family: c.metadata().storedOximetryFamily,
          })
          .metadata().family,
        "oxy",
      );
      assert.throws(() => all.openViatomRecording(f.bytes, { family: "oxy2" }));
    } finally {
      await c.close();
    }
  }
});
test("unprepared files stay gated and native END failure withholds complete transfer", async () => {
  const p = oxyA5Peer(),
    c = a5.createViatomOxyA5(p.options);
  await c.ready;
  await assert.rejects(c.listFiles(), (e) => e.code === "access-required");
  await assert.rejects(
    c.readFile(nativeName),
    (e) => e.code === "access-required",
  );
  assert.deepEqual(
    p.calls.map((b) => b[1]),
    [225],
  );
  await c.close();
  const q = oxyA5Peer({ files: true, endStatus: 2 }),
    d = a5.createViatomOxyA5(q.options);
  try {
    await d.ready;
    await assert.rejects(d.readFile(nativeName));
  } finally {
    await d.close();
  }
});
test("stable binary identity is rechecked on INFO/list;volatile fields never become model/clock pins", async () => {
  for (const at of [0, 1, 5, 9, 17, 20, 22, 37, 38])
    for (const operation of ["setup", "info", "list"]) {
      let count = 0;
      const p = oxyA5Peer({
          files: true,
          respond: ({ command, body }) => {
            if (command !== 225) return;
            const b = body.slice();
            if (operation === "setup" || count++ > 0) b[at] ^= 1;
            return b;
          },
        }),
        c = a5.createViatomOxyA5(p.options);
      try {
        if (operation === "setup") await assert.rejects(c.ready);
        else {
          await c.ready;
          await assert.rejects(
            operation === "info" ? c.getInfo() : c.listFiles(),
            (e) => e.code === "ownership",
          );
        }
      } finally {
        await c.close();
      }
    }
  const p = oxyA5Peer({
      respond: ({ command, body }) => {
        if (command !== 225) return;
        const b = body.slice();
        for (const i of [18, 19, 24, 26, 31, 33, 47]) b[i] ^= 1;
        return b;
      },
    }),
    c = a5.createViatomOxyA5(p.options);
  await c.ready;
  assert.equal((await c.getInfo()).serial, "SYNTHETIC");
  await c.close();
});
test("wrong service rejects without classic/FE60 fallback;wrong profiles/models/auth/setup inputs reject before I/O", async () => {
  const p = oxyA5Peer(),
    g = gattFixture("oxy2", all.viatomGatt.oxy, { peer: p }),
    c = a5.createViatomOxyA5(g.options);
  await assert.rejects(c.ready);
  await c.close();
  assert.deepEqual(g.requested, [all.viatomGatt.oxy2.service]);
  assert.equal(p.calls.length, 0);
  for (const bad of [
    { profile: "oxy-classic-models-sdk139" },
    { model: "O2MP" },
    { model: "__proto__" },
    { family: "oxy2" },
    { expectedSerial: "x" },
    { expectedInfo: {} },
    { hid: undefined },
    { waveform: false },
    { streams: {} },
    { responseCounter: "echo-request" },
    { authentication: {} },
    { expectedInfoPayload: undefined },
    { expectedInfoPayload: new Uint8Array(38) },
    { maxPayloadBytes: 37 },
    { fileAccess: null },
    { fileAccess: { mode: "t8520-no-reply" } },
    { fileAccess: { mode: "host-prepared-plaintext", maxChunkBytes: 513 } },
    { fileAccess: { mode: "oxy2-ble-key-reply" } },
    { openLink: undefined },
  ]) {
    assert.throws(() => a5.createViatomOxyA5({ ...p.options, ...bad }));
    assert.throws(() =>
      a5.viatomOxyA5Device({ heartRate: true }, { ...p.options, ...bad }),
    );
  }
  assert.equal(p.calls.length, 0);
});
test("profile/INFO/host preparation and common mapping are captured before startup", async () => {
  const p = oxyA5Peer({ files: true }),
    options = { ...p.options },
    mapping = { profile: true, ppg: "raw-optical" },
    definition = a5.viatomOxyA5Device(mapping, options);
  options.expectedInfoPayload.fill(0);
  options.fileAccess.maxChunkBytes = 0;
  options.model = "O2MP";
  mapping.ppg = true;
  const d = createHealthApi({ d: definition }).device("d");
  try {
    await d.start({});
    assert.equal((await d.getProfile()).data.profile.model, "O2NCI");
    assert.equal((await d.getPpg()).data.ppg.command, 5);
    assert.equal(
      (await d.api.connection().readFile(nativeName)).complete,
      true,
    );
  } finally {
    await d.disconnect();
  }
});
test("common A5 shares cross-bundle ownership and exclusive02/04/00 controls;deadline/abort closes only owned link", async () => {
  const p = oxyA5Peer({
      respond: ({ command }) => (command === 2 ? { noReply: true } : undefined),
    }),
    c = a5.createViatomOxyA5({ ...p.options, timeoutMs: 20 });
  await c.ready;
  const other = modern.createViatomOxy2Model({
    ...p.options,
    model: "O2MP",
    profile: "oxy2-models-sdk139",
  });
  await assert.rejects(other.ready, (e) => e.code === "ownership");
  await other.close();
  assert.equal(p.state.closeCalls, 0);
  const pending = c.getParameters();
  await tick();
  await assert.rejects(c.read(), (e) => e.code === "busy");
  await assert.rejects(c.getConfig(), (e) => e.code === "busy");
  await assert.rejects(pending, (e) => e.code === "deadline");
  await c.close();
  assert.equal(p.state.closeCalls, 1);
  const q = oxyA5Peer({ hold: true }),
    controller = new AbortController(),
    d = a5.createViatomOxyA5({ ...q.options, signal: controller.signal });
  await tick();
  controller.abort();
  await assert.rejects(d.ready);
  await d.close();
  assert.equal(q.state.closeCalls, 1);
});
test("invalid config/parameter/combined/optical payloads and CRC/status never yield partially parsed data", async () => {
  for (const [command, payload] of [
    [0, new Uint8Array(11)],
    [2, new Uint8Array(14)],
    [4, new Uint8Array(20)],
    [5, Uint8Array.of(1, 0)],
  ]) {
    const p = oxyA5Peer({
        respond: (q) => (q.command === command ? payload : undefined),
      }),
      c = a5.createViatomOxyA5(p.options);
    try {
      await c.ready;
      await assert.rejects(
        command === 0
          ? c.getConfig()
          : command === 2
            ? c.getParameters()
            : command === 4
              ? c.read()
              : c.getRawPpg(),
      );
    } finally {
      await c.close();
    }
  }
  for (const bad of [{ badCrc: true }, { status: 2 }]) {
    const p = oxyA5Peer(bad),
      c = a5.createViatomOxyA5(p.options);
    await assert.rejects(c.ready);
    await c.close();
  }
});
