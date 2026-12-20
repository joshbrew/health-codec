import test from "node:test";
import assert from "node:assert/strict";
import * as s2 from "../dist/local/viatom/oxy-s2.js";
import * as si from "../dist/local/viatom/oxy-si.js";
import * as s3 from "../dist/local/viatom/oxy-s3.js";
import * as all from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  s2FilePeer,
  siFilePeer,
  s2ClassicPolicy,
  s2SleepPolicy,
  siClassicPolicy,
} from "./fixtures/viatom-s2-si-files.mjs";
import { s3StoredFile } from "./fixtures/viatom-s3-recording.mjs";
import { nativeName } from "./fixtures/viatom-files.mjs";
import { recording, gattFixture, source } from "./fixtures/viatom.mjs";
const handle = (def) => createHealthApi({ d: def }).device("d");
test("product factories have one public identity and keep shared implementation tools private", () => {
  for (const [entry, name] of [
    [s2, "createViatomS2File"],
    [si, "createViatomSiFile"],
    [s2, "viatomS2SleepRecordingDevice"],
    [si, "viatomSiRecordingDevice"],
  ])
    assert.strictEqual(entry[name], all[name]);
  for (const name of [
    "createOxyFile",
    "snapshotOxyFile",
    "oxySleepRecordingDevice",
    "oxyClassicRecordingDevice",
    "openOxySleepRecording",
  ])
    assert.equal(name in all, false);
});
test("S2 classic/modern file sessions select only their declared GATT and body profile with INFO-only startup", async () => {
  for (const family of ["oxy", "oxy2"]) {
    const p = s2FilePeer(family),
      g = gattFixture(family, all.viatomGatt[family], { peer: p }),
      c = s2.createViatomS2File(g.options);
    try {
      await c.ready;
      const m = c.metadata();
      assert.equal(m.model, "BBSM S2");
      assert.equal(m.sdkModelId, 65);
      assert.equal(m.family, family);
      assert.equal(
        m.recordingProfile,
        family === "oxy" ? s2ClassicPolicy.profile : s2SleepPolicy().profile,
      );
      assert.deepEqual(g.requested, [
        all.viatomGatt[family].service,
        all.viatomGatt[family].command,
        all.viatomGatt[family].response,
      ]);
      assert.deepEqual(
        p.calls.map((b) => b[1]),
        [family === "oxy" ? 20 : 225],
      );
      assert.equal("read" in c, false);
      assert.equal("setStreaming" in c, false);
    } finally {
      await c.close();
    }
  }
});
test("all three Si models use normal JSON INFO14 and classic file channel,not dual box INFO1D/A5 setup", async () => {
  for (const [model, id] of Object.entries(si.viatomSiProfiles)) {
    const p = siFilePeer(model),
      g = gattFixture("oxy", all.viatomGatt.oxy, { peer: p }),
      c = si.createViatomSiFile(g.options);
    try {
      await c.ready;
      assert.equal(c.metadata().sdkModelId, id);
      assert.equal(c.metadata().model, model);
      assert.equal(c.metadata().family, "oxy");
      assert.equal((await c.getInfo()).SN, "SYNTHETIC");
      assert.deepEqual(
        p.calls.map((b) => b[1]),
        [20, 20],
      );
      assert.equal(g.requested.includes(all.viatomGatt.oxy2.service), false);
    } finally {
      await c.close();
    }
  }
});
test("Si directory convenience derives normal INFO.FileList and never emits unsupported native F1", async () => {
  const p = siFilePeer(),
    c = si.createViatomSiFile(p.options);
  try {
    await c.ready;
    const list = await c.listFiles();
    assert.equal(list.files[0].name, nativeName);
    assert.equal(list.raw.command, undefined);
    assert.deepEqual(
      p.calls.map((b) => b[1]),
      [20, 20],
    );
    const f = await c.readFile(nativeName);
    assert.deepEqual(f.bytes, recording("oxy"));
    assert.equal(p.fileState.ends, 1);
    assert.equal(
      p.calls.some((b) => b[1] === 241 || b[1] === 29),
      false,
    );
  } finally {
    await c.close();
  }
});
test("S2 sleep parser shares exact native format without emitting S3 model/profile identity", () => {
  for (const layout of ["header80", "trailer88"]) {
    const bytes = s3StoredFile(layout),
      a = s2.openViatomS2SleepRecording(bytes, s2SleepPolicy(layout)),
      b = s3.openViatomS3Recording(bytes, {
        ...s2SleepPolicy(layout),
        profile: "oxy-s3-stored-sdk139",
      });
    assert.equal(a.metadata().model, "BBSM S2");
    assert.equal(a.metadata().sdkModelId, 65);
    assert.equal(a.metadata().profile, s2SleepPolicy().profile);
    assert.deepEqual(a.readBlock(), b.readBlock());
    assert.equal(
      a.metadata().deviceModelRaw,
      layout === "trailer88" ? 199 : null,
    );
    a.close();
    assert.equal(a.closed, true);
    assert.throws(() => a.readBlock());
  }
});
test("compact modern S2 acquisition preserves both sleep layouts,02-free startup and END/clean-close receipts", async () => {
  for (const layout of ["header80", "trailer88"]) {
    const p = s2FilePeer("oxy2", layout),
      { source, ...native } = p.options,
      d = handle(
        s2.viatomS2SleepRecordingDevice(
          { sleep: true, profile: true },
          {
            ...s2SleepPolicy(layout),
            source,
            native: { ...native, fileName: nativeName },
            batchSamples: 2,
          },
        ),
      );
    await d.start({});
    assert.equal(p.fileState.ends, 1);
    assert.equal(p.state.closeCalls, 1);
    const m = (await d.getProfile()).data.profile;
    assert.equal(m.sdkModelId, 65);
    assert.equal(m.model, "BBSM S2");
    const receipt = d.api.connection().acquisition();
    assert.equal(receipt.metadata.model, "BBSM S2");
    assert.equal(receipt.close.fileReadClosed, true);
    const values = [];
    for await (const r of d.stream("sleep")) {
      assert.equal(r.raw.kind, "oxy-sleep-data");
      values.push(...r.data.sleep.samples.sleepFlagsRaw);
    }
    assert.deepEqual(values, [0x21, 0xfe, 0x0f]);
    assert.equal(
      p.calls.some((b) => [2, 16, 255].includes(b[1])),
      false,
    );
    await d.disconnect();
  }
});
test("classic S2 and all three Si finite getters retain Oxy40 source clocks,16-bit pulse,flags and model hints", async () => {
  for (const model of ["BBSM S2", ...Object.keys(si.viatomSiProfiles)]) {
    const p = model === "BBSM S2" ? s2FilePeer("oxy") : siFilePeer(model),
      { source, ...native } = p.options,
      definition =
        model === "BBSM S2"
          ? s2.viatomS2RecordingDevice(
              { heartRate: true, activity: true, profile: true },
              {
                ...s2ClassicPolicy,
                source,
                native: { ...native, fileName: nativeName },
                batchSamples: 1,
              },
            )
          : si.viatomSiRecordingDevice(
              { heartRate: true, activity: true, profile: true },
              {
                ...siClassicPolicy(model),
                source,
                native: { ...native, fileName: nativeName },
                batchSamples: 1,
              },
            ),
      d = handle(definition);
    await d.start({});
    const m = (await d.getProfile()).data.profile;
    assert.equal(m.model, model);
    assert.equal(m.recording.family, "oxy");
    assert.equal(m.recording.stride, 5);
    assert.equal(d.api.connection().acquisition().close.forced, false);
    assert.equal(p.state.closeCalls, 1);
    const h = await d.getHeartRate();
    assert.deepEqual([...h.data.heartRate.values], [65]);
    const a = await d.getActivity();
    assert.deepEqual([...a.data.activity.pulseRate], [65535]);
    assert.ok(a.data.activity.raw instanceof Uint8Array);
    await d.disconnect();
  }
});
test("pure-file paths snapshot supplied bytes;one cursor,isolated raw metadata and finite EOF do not replay blocks", async () => {
  const bytes = recording("oxy"),
    d = handle(
      si.viatomSiRecordingDevice(
        { oxygenSaturation: true, profile: true },
        { ...siClassicPolicy("Si PO4"), source, bytes, batchSamples: 1 },
      ),
    );
  bytes.fill(0);
  await d.start({});
  const c = d.api.connection(),
    m = (await d.getProfile()).data.profile;
  m.recording.header.fill(0);
  assert.equal(c.metadata().recording.header[0], 3);
  assert.equal(c.acquisition(), null);
  const vals = [];
  for await (const r of d.stream("oxygenSaturation"))
    vals.push(...r.data.oxygenSaturation.values);
  assert.deepEqual(vals, [97, 0]);
  assert.equal(c.readBlock().count, 0);
  await d.disconnect();
  assert.equal(c.closed, true);
  assert.throws(() => c.bytes());
});
test("S2 classic and modern factories reject crossed native wire/body/policy selections before I/O", () => {
  for (const modern of [true, false]) {
    const p = s2FilePeer(modern ? "oxy" : "oxy2"),
      { source, ...native } = p.options;
    assert.throws(() =>
      modern
        ? s2.viatomS2SleepRecordingDevice(
            { sleep: true },
            {
              ...s2SleepPolicy(),
              source,
              native: { ...native, fileName: nativeName },
            },
          )
        : s2.viatomS2RecordingDevice(
            { heartRate: true },
            {
              ...s2ClassicPolicy,
              source,
              native: { ...native, fileName: nativeName },
            },
          ),
    );
    assert.equal(p.calls.length, 0);
  }
  assert.throws(() =>
    s2.openViatomS2SleepRecording(s3StoredFile(), {
      ...s2SleepPolicy("header80"),
      profile: "oxy-s3-stored-sdk139",
    }),
  );
  assert.throws(() =>
    s2.viatomS2RecordingDevice(
      { sleep: true },
      { ...s2ClassicPolicy, source, bytes: recording("oxy") },
    ),
  );
  assert.throws(() =>
    s2.viatomS2RecordingDevice(
      { heartRate: true },
      {
        ...s2ClassicPolicy,
        expectedVersion: 7,
        source,
        bytes: recording("oxy"),
      },
    ),
  );
});
test("Si exact product selection,classic JSON identity,auth and source ambiguity reject before opening", () => {
  const p = siFilePeer();
  for (const bad of [
    { model: "BBSM S2" },
    { profile: "oxy-s2-files-sdk139-plaintext" },
    { wireFamily: "oxy2" },
    { expectedInfoPayload: undefined },
    { expectedInfo: undefined },
    { streams: {} },
    { hid: {} },
    { fileAccess: { mode: "host-prepared-plaintext", maxChunkBytes: 32 } },
  ])
    assert.throws(() => si.createViatomSiFile({ ...p.options, ...bad }));
  const { source, ...native } = p.options;
  assert.throws(() =>
    si.viatomSiRecordingDevice(
      { heartRate: true },
      {
        ...siClassicPolicy("Si PO2"),
        source,
        native: { ...native, fileName: nativeName },
      },
    ),
  );
  assert.throws(() =>
    si.viatomSiRecordingDevice(
      { heartRate: true },
      {
        ...siClassicPolicy("Si PO6"),
        source,
        bytes: recording("oxy"),
        native: { ...native, fileName: nativeName },
      },
    ),
  );
  assert.equal(p.calls.length, 0);
});
test("failed END,forced close and source/body pin failures withhold parsed results for each finite path", async () => {
  for (const mode of ["end", "close", "version"]) {
    for (const modern of [true, false]) {
      const p = modern
        ? s2FilePeer("oxy2", "trailer88", { endStatus: mode === "end" ? 2 : 1 })
        : siFilePeer("Si PO6", { endStatus: mode === "end" ? 2 : 0 });
      if (mode === "close") p.link.close = async () => ({ forced: true });
      const { source, ...native } = p.options,
        d = handle(
          modern
            ? s2.viatomS2SleepRecordingDevice(
                { sleep: true },
                {
                  ...s2SleepPolicy(),
                  expectedVersion: mode === "version" ? 8 : 7,
                  source,
                  native: { ...native, fileName: nativeName },
                },
              )
            : si.viatomSiRecordingDevice(
                { heartRate: true },
                {
                  ...siClassicPolicy("Si PO6"),
                  expectedVersion: mode === "version" ? 5 : 3,
                  source,
                  native: { ...native, fileName: nativeName },
                },
              ),
        );
      await assert.rejects(d.start({}));
      await d.disconnect();
    }
  }
});
test("shared file owner cannot be stolen across S2/Si/common entries and setup mismatches close only fresh owned links", async () => {
  const p = siFilePeer(),
    c = si.createViatomSiFile(p.options);
  await c.ready;
  const other = s2.createViatomS2File({
    ...p.options,
    profile: "oxy-s2-files-sdk139-plaintext",
    model: "BBSM S2",
  });
  await assert.rejects(other.ready, (e) => e.code === "ownership");
  await other.close();
  assert.equal(p.state.closeCalls, 0);
  await c.close();
  const q = siFilePeer(),
    bad = { ...q.options.expectedInfo, SN: "OTHER" },
    d = si.createViatomSiFile({ ...q.options, expectedInfo: bad });
  await assert.rejects(d.ready);
  await d.close();
  assert.equal(q.state.closeCalls, 1);
});
test("compact policy snapshots and cancellation preserve data ownership without extra poll/control requests", async () => {
  const p = s2FilePeer(),
    { source, ...native } = p.options,
    options = {
      ...s2SleepPolicy(),
      source,
      native: { ...native, fileName: nativeName },
    },
    d = handle(s2.viatomS2SleepRecordingDevice({ sleep: true }, options));
  options.native.expectedInfoPayload.fill(0);
  options.native.fileAccess.maxChunkBytes = 0;
  options.native.fileName = "bad/name";
  await d.start({});
  assert.equal(
    (await d.getSleep()).data.sleep.summary.startTimestampRaw,
    0x80000000,
  );
  await d.disconnect();
  const q = siFilePeer("Si PO2", { holdChunk: true }),
    { source: src, ...n } = q.options,
    e = handle(
      si.viatomSiRecordingDevice(
        { heartRate: true },
        {
          ...siClassicPolicy("Si PO2"),
          source: src,
          native: { ...n, fileName: nativeName },
        },
      ),
    ),
    starting = e.start({});
  await new Promise((r) => setTimeout(r, 10));
  const closing = e.disconnect();
  await assert.rejects(starting);
  await closing;
  assert.equal(q.state.closeCalls, 1);
});
