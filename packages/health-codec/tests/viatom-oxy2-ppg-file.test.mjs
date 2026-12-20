import test from "node:test";
import assert from "node:assert/strict";
import * as ppg from "../dist/local/viatom/oxy2-models.js";
import * as all from "../dist/local/viatom.js";
import * as bp from "../dist/local/viatom/bp3.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  ppgFile,
  ppgFilePolicy as policy,
} from "./fixtures/viatom-oxy2-ppg-file.mjs";
import { oxy2ModelPeer } from "./fixtures/viatom-oxy2-models.mjs";
import { nativeName } from "./fixtures/viatom-files.mjs";
const source = {
    connectionId: "synthetic-file",
    deviceId: "synthetic-file",
    targetUserId: "fixture-owner",
    transport: "file",
  },
  handle = (o = {}, mapping = { ppg: true, profile: true }) =>
    createHealthApi({
      ring: ppg.viatomOxy2PpgRecordingDevice(mapping, {
        ...policy,
        source,
        open: () => ppgFile(),
        batchWords: 2,
        ...o,
      }),
    }).device("ring");
test("stored PPG exports have one aggregate identity and shared BP3 scalar interpretation", () => {
  assert.strictEqual(
    ppg.openViatomOxy2PpgRecording,
    all.openViatomOxy2PpgRecording,
  );
  assert.strictEqual(
    ppg.viatomOxy2PpgRecordingDevice,
    all.viatomOxy2PpgRecordingDevice,
  );
  for (const width of [1, 2, 3, 4]) {
    const bytes = ppgFile({ width }),
      r = ppg.openViatomOxy2PpgRecording(bytes, policy),
      b = bp.openViatomBp3Recording(bytes, {
        profile: "bp3-sdk139-stored",
        kind: "pressure",
        expectedVersion: 3,
        expectedType: 7,
        context: { uid: 1, timeRawSeconds: 0xfedcba98 },
      });
    assert.deepEqual(r.metadata().config, b.metadata().config);
    assert.deepEqual(r.readBlock().ppg, b.readBlock().data);
  }
});
test("v3 all four widths retain flat native words,raw full header and Java signed32 view", () => {
  for (const width of [1, 2, 3, 4]) {
    const bytes = ppgFile({ width }),
      r = ppg.openViatomOxy2PpgRecording(bytes, policy),
      m = r.metadata();
    assert.equal(m.config.wordBytes, width);
    assert.equal(m.words, 3);
    assert.equal(m.config.sampleSizeRaw, 0xffffffff);
    assert.equal(m.config.sampleRateRaw, 150);
    assert.equal(m.config.configSizeRaw, 128);
    assert.equal(m.header.length, 138);
    assert.equal(m.config.sampleOrganization, "flat-native-words");
    assert.deepEqual(m.config.leadConfig, [2, 5, 9, 255]);
    assert.deepEqual(m.config.waveConfig, [1, 32768, 65535, 4660]);
    assert.equal(m.config.deviceTypeRaw, 254);
    assert.equal(m.config.serial, "SYNTHETIC-PPG");
    assert.equal(m.config.maxValueRaw, 0xf1234567);
    assert.equal(m.config.baselineRaw, 0x80000000);
    assert.equal(m.timeRawSeconds, 0xfedcba98);
    assert.equal(m.sampleRateHz, null);
    assert.equal(m.durationSeconds, null);
    assert.equal(m.integrity, "unverified");
    assert.equal(m.clockBasis, "native-seconds-unresolved");
    const a = r.readBlock(2),
      b = r.readBlock(2);
    assert.deepEqual(
      [...a.ppg.values, ...b.ppg.values],
      [0, 2 ** (width * 8 - 1), 2 ** (width * 8) - 1],
    );
    assert.deepEqual(a.ppg.raw, bytes.slice(138, 138 + 2 * width));
    assert.equal(b.start, 2);
    assert.equal(b.ppg.startWord, 2);
    assert.equal(b.done, true);
    assert.equal(r.readBlock().count, 0);
    if (width === 4) {
      assert.strictEqual(a.ppg.values.buffer, a.ppg.sdkSignedValues.buffer);
      assert.deepEqual([...a.ppg.sdkSignedValues], [0, -2147483648]);
    } else assert.equal(a.ppg.sdkSignedValues, null);
    r.close();
    assert.equal(r.closed, true);
    r.close();
    for (const f of [() => r.metadata(), () => r.bytes(), () => r.readBlock()])
      assert.throws(f, (e) => e.code === "closed");
  }
});
test("explicit non-v3 editions use u16 offsets and body width even when declared sample size/mask disagree", () => {
  for (const version of [0, 1, 2, 4, 255]) {
    const r = ppg.openViatomOxy2PpgRecording(
        ppgFile({ version, width: 2, mask: 1 }),
        { ...policy, expectedVersion: version },
      ),
      m = r.metadata();
    assert.equal(m.config.layout, "sdk139-u16");
    assert.equal(m.config.wordBytes, 2);
    assert.equal(m.config.accuracyRaw, 1);
    assert.equal(m.config.maxValueRaw, 0xf123);
    assert.equal(m.config.baselineRaw, 0x8000);
    assert.equal(m.config.deviceTypeRaw, 253);
    assert.equal(m.config.serial, "SYNTHETIC-PPG");
    assert.deepEqual([...r.readBlock().ppg.values], [0, 32768, 65535]);
  }
});
test("nonstandard v3 masks use native one-byte branch,not declared sampleSize or mask bit count", () => {
  for (const mask of [0, 1, 0xff, 0x12345678, 0xfffffffe]) {
    const r = ppg.openViatomOxy2PpgRecording(
      ppgFile({ width: 1, mask }),
      policy,
    );
    assert.equal(r.metadata().config.wordBytes, 1);
    assert.deepEqual([...r.readBlock().ppg.values], [0, 128, 255]);
  }
});
test("all65536 unsigned source words survive each multibyte layout without clipping or sign extension", () => {
  for (const width of [2, 3, 4]) {
    const words = Array.from({ length: 65536 }, (_, i) => i),
      r = ppg.openViatomOxy2PpgRecording(ppgFile({ width, words }), policy);
    let offset = 0;
    while (offset < words.length) {
      const b = r.readBlock(4096);
      assert.deepEqual(
        [...b.ppg.values],
        words.slice(offset, offset + b.count),
      );
      offset += b.count;
    }
    assert.equal(offset, 65536);
  }
});
test("source views,header snapshots and returned data are isolated;invalid UTF8 stays raw", () => {
  const bytes = ppgFile(),
    container = new Uint8Array(bytes.length + 7);
  container.set(bytes, 3);
  const r = ppg.openViatomOxy2PpgRecording(
    container.subarray(3, 3 + bytes.length),
    policy,
  );
  container.fill(0);
  const m = r.metadata();
  m.header.fill(0);
  m.config.leadConfig[0] = 0;
  const b = r.bytes();
  b.fill(0);
  const block = r.readBlock();
  block.ppg.raw.fill(0);
  assert.equal(r.metadata().header[0], 3);
  assert.equal(r.metadata().config.leadConfig[0], 2);
  assert.deepEqual(r.bytes(), bytes);
  bytes[48] = 0xff;
  assert.equal(
    ppg.openViatomOxy2PpgRecording(bytes, policy).metadata().config.serial,
    null,
  );
});
test("exact pins,bounds,shared memory,incomplete words and invalid cursor requests fail explicitly", () => {
  const b = ppgFile();
  for (const o of [
    { profile: "oxy" },
    { expectedVersion: 2 },
    { expectedType: 3 },
    { maxBytes: 137 },
    { maxBytes: b.length - 1 },
    { maxWords: 2 },
    { expectedType: 256 },
    { expectedVersion: NaN },
    { maxWords: -1 },
  ])
    assert.throws(() => ppg.openViatomOxy2PpgRecording(b, { ...policy, ...o }));
  for (const bytes of [
    null,
    [],
    b.slice(0, 137),
    b.slice(0, -1),
    Uint8Array.of(...b, 0),
  ])
    assert.throws(() => ppg.openViatomOxy2PpgRecording(bytes, policy));
  const shared = new Uint8Array(new SharedArrayBuffer(b.length));
  shared.set(b);
  assert.throws(
    () => ppg.openViatomOxy2PpgRecording(shared, policy),
    (e) => e.code === "input",
  );
  const r = ppg.openViatomOxy2PpgRecording(b, policy);
  for (const n of [0, -1, NaN, 1.5, 4097]) assert.throws(() => r.readBlock(n));
});
test("empty declared file is a finite zero-word recording", async () => {
  const bytes = ppgFile({ words: [] }),
    r = ppg.openViatomOxy2PpgRecording(bytes, { ...policy, maxWords: 0 });
  assert.equal(r.metadata().words, 0);
  assert.equal(r.readBlock().done, true);
  const d = handle({ open: () => bytes });
  await d.start({});
  let count = 0;
  for await (const _ of d.stream("ppg")) count++;
  assert.equal(count, 0);
  await d.disconnect();
});
test("common profile and finite PPG streams retain raw metadata,source ownership and native cursor", async () => {
  const d = handle();
  await d.start({});
  const c = d.api.connection(),
    m = (await d.getProfile()).data.profile;
  assert.equal(m.profile, policy.profile);
  assert.equal(m.words, 3);
  const first = await d.getPpg();
  assert.deepEqual([...first.data.ppg.values], [0, 0x80000000]);
  assert.equal(first.raw.source.targetUserId, "fixture-owner");
  assert.equal(first.raw.metadata.header.length, 138);
  const rest = [];
  for await (const r of d.stream("ppg")) rest.push(...r.data.ppg.values);
  assert.deepEqual(rest, [0xffffffff]);
  assert.equal(d.api.stats().emptyPulls, 0);
  await d.disconnect();
  assert.equal(c.closed, true);
});
test("native known-name F2/F3/F4 download composes with stored PPG only after complete transfer/clean close", async () => {
  const p = oxy2ModelPeer({ files: true, bytes: ppgFile(), chunkBytes: 19 });
  const d = handle({
    open: async (signal) => {
      const c = ppg.createViatomOxy2Model({ ...p.options, signal });
      try {
        await c.ready;
        const f = await c.readFile(nativeName, { signal });
        return f.bytes;
      } finally {
        const result = await c.close();
        assert.equal(result.forced, false);
        assert.equal(result.fileReadClosed, true);
      }
    },
  });
  await d.start({});
  assert.equal(p.fileState.ends, 1);
  assert.equal(p.state.closeCalls, 1);
  assert.equal((await d.getPpg()).data.ppg.values[1], 0x80000000);
  await d.disconnect();
});
test("configuration is captured before acquisition;unsupported metrics fail without opening", async () => {
  let calls = 0;
  const options = {
    ...policy,
    source,
    open: () => {
      calls++;
      return ppgFile();
    },
    batchWords: 2,
  };
  const definition = ppg.viatomOxy2PpgRecordingDevice({ ppg: true }, options);
  options.expectedType = 0;
  options.open = () => {
    throw Error("mutated");
  };
  const d = createHealthApi({ d: definition }).device("d");
  await d.start({});
  assert.equal(calls, 1);
  await d.disconnect();
  for (const mapping of [
    {},
    { ppg: false },
    { sleep: true },
    { ppg: "raw-optical" },
  ])
    assert.throws(() =>
      ppg.viatomOxy2PpgRecordingDevice(mapping, { ...options, ...policy }),
    );
  assert.throws(() =>
    ppg.viatomOxy2PpgRecordingDevice(
      { ppg: true },
      { ...options, ...policy, open: null },
    ),
  );
});
test("aborted late acquisition never exposes a reader and failed acquisition does not silently retry", async () => {
  let release,
    signal,
    calls = 0;
  const d = handle({
      open: (s) => {
        signal = s;
        calls++;
        return new Promise((r) => (release = r));
      },
    }),
    starting = d.start({});
  await new Promise((r) => setTimeout(r, 0));
  const closing = d.disconnect();
  release(ppgFile());
  await assert.rejects(starting);
  await closing;
  assert.equal(signal.aborted, true);
  assert.equal(calls, 1);
  const e = handle({
    open: () => {
      throw Error("source unavailable");
    },
  });
  await assert.rejects(e.start({}));
  await e.disconnect();
});
