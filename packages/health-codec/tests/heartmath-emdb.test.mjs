import test from "node:test";
import assert from "node:assert/strict";
import {
  openEmWaveSession,
  emWaveSessionDevice,
  connectEmWaveSession,
  emWavePrimaryColumns,
  emWaveBlobFields,
} from "../dist/files/heartmath-emdb.js";
import { HealthImportError } from "../dist/files/binary.js";
import { createHealthApi } from "../dist/api/index.js";
import { fixture, words, source } from "./fixtures/heartmath-emdb.mjs";
const code = (c) => (e) => e instanceof HealthImportError && e.code === c;
const open = (f, options = {}) =>
  openEmWaveSession(f.input, {
    expected: f.expected,
    blockElements: 2,
    ...options,
  });
function board(f, options = {}) {
  let closes = 0;
  const d = createHealthApi({
    board: emWaveSessionDevice({
      source,
      parser: { expected: f.expected, blockElements: 2 },
      ibiUnit: null,
      sampledIbiRateHz: null,
      open: () => ({
        input: f.input,
        close: () => {
          closes++;
          return { forced: false };
        },
      }),
      ...options,
    }),
  }).device("board");
  return { d, closes: () => closes };
}
async function blocks(file) {
  const all = [];
  for (;;) {
    const b = await file.read();
    all.push(b);
    if (b.done) break;
  }
  return all;
}
test("both native byte orders retain signed extrema,zeroes,counts and raw unscaled EP/opaque data", async () => {
  for (const endian of [0, 1]) {
    const f = fixture({ endian }),
      file = open(f),
      all = await blocks(file);
    assert.deepEqual(
      all.flatMap((b) => [...b.tracks.LiveIBI.values]),
      [800, 0, -1, 2147483647, -2147483648],
    );
    assert.deepEqual(
      all.flatMap((b) => [...b.tracks.Pulse.values]),
      [0, 1, 65535, 42, 7],
    );
    assert.deepEqual(
      [...all[0].tracks.EntrainmentParameter.values],
      [12345, -2],
    );
    assert.equal(all[0].tracks.Free2.value, 0);
    assert.equal(all[0].tracks.Tags.value, "keep tags 🙂");
    assert.deepEqual([...all[0].tracks.Free3.bytes], [...f.input.row.Free3]);
    assert.equal(file.metadata.byteOrder, endian === 1 ? "little" : "big");
    assert.equal(file.metadata.native.TestRecID, 9007199254740993n);
    assert.equal(file.metadata.native.Title, "Zoë 東京");
    assert.equal(file.metadata.native.IBIIntervalTime, 2);
    assert.equal(all.length, 3);
    assert.equal(all[2].tracks.SampledIBI.firstIndex, 3);
    assert.equal(all[2].tracks.SampledIBI.values.length, 0);
  }
});
test("strict native receipt checks version,all35columns,session/client/endian and exact safe integers before any I/O", () => {
  const cases = [
    (f) => (f.input.databaseVersion = 10),
    (f) => (f.input.row.Endian = null),
    (f) => (f.input.row.Endian = 2),
    (f) => (f.input.row.TestRecID = 9007199254740992),
    (f) => delete f.input.row.Comment,
    (f) => (f.input.row.Password = "never-export-account"),
    (f) => (f.expected.clientRecId = 8),
    (f) => (f.expected.testRecId = 1),
    (f) => (f.expected.endian = 0),
    (f) => (f.input.row.PctHigh = NaN),
  ];
  for (const mutate of cases) {
    const f = fixture();
    let reads = 0;
    f.input.row.LiveIBI = {
      size: 4,
      read: async () => {
        reads++;
        return words([1]);
      },
    };
    mutate(f);
    assert.throws(
      () => open(f),
      (e) => e instanceof HealthImportError && !e.message.includes("account"),
    );
    assert.equal(reads, 0);
  }
  assert.equal(emWavePrimaryColumns.length, 35);
});
test("accessors and unexpected receipt keys are rejected without invoking getters", () => {
  const f = fixture();
  let getters = 0;
  Object.defineProperty(f.input.row, "Title", {
    enumerable: true,
    get() {
      getters++;
      return "secret";
    },
  });
  assert.throws(() => open(f), code("input"));
  assert.equal(getters, 0);
  const g = fixture();
  g.input.path = "untrusted";
  assert.throws(() => open(g), code("input"));
});
test("native SQL integer representations,NULL,empty BLOB and scalar placeholders stay distinct", async () => {
  const f = fixture();
  f.input.databaseVersion = 9n;
  f.input.row.Endian = 1n;
  f.input.row.LiveIBI = null;
  f.input.row.SampledIBI = new Uint8Array(0);
  f.input.row.Free3 = null;
  const file = open(f),
    b = await file.read();
  assert.equal(file.metadata.nativeVersion, 9n);
  assert.equal(file.metadata.native.Endian, 1n);
  assert.equal(b.tracks.LiveIBI, null);
  assert.equal(b.tracks.SampledIBI.values.length, 0);
  assert.equal(file.metadata.fields.SampledIBI.bytes, 0);
  assert.equal(b.tracks.Free3, null);
  assert.equal(b.tracks.Free2.value, 0);
});
test("memory snapshots and metadata remain independent of caller mutation and returned-byte edits", async () => {
  const f = fixture(),
    file = open(f);
  f.input.row.LiveIBI.fill(0);
  f.input.row.Title = "changed";
  const a = await file.read();
  assert.equal(a.tracks.LiveIBI.values[0], 800);
  assert.equal(file.metadata.native.Title, "Zoë 東京");
  a.tracks.LiveIBI.bytes.fill(0);
  assert.equal(
    new DataView((await file.readBytes("LiveIBI", 0, 4)).buffer).getInt32(
      0,
      true,
    ),
    800,
  );
});
test("word alignment,UTF8 text,session,backing-memory,block and metadata budgets fail before snapshot/publication", () => {
  const mutations = [
    (f) => (f.input.row.LiveIBI = new Uint8Array(3)),
    (f) => (f.input.row.Pulse = new Uint8Array(3)),
    (f) => (f.input.row.Title = "\ud800"),
  ];
  for (const mutate of mutations) {
    const f = fixture();
    mutate(f);
    assert.throws(() => open(f), code("format"));
  }
  for (const limits of [
    { maxSessionBytes: 8 },
    { maxMemoryBytes: 8 },
    { maxBlockBytes: 8 },
    { maxMetadataBytes: 1 },
  ])
    assert.throws(() => open(fixture(), limits), code("capacity"));
  const f = fixture();
  f.input.row.LiveIBI = new Uint8Array(new ArrayBuffer(4096), 0, 4);
  assert.throws(() => open(f, { maxMemoryBytes: 1024 }), code("capacity"));
});
test("large custom BLOBs stay lazy and each pull is bounded to the selected elements", async () => {
  const f = fixture();
  let bytes = 0,
    reads = 0;
  f.input.row.LiveIBI = {
    size: 4000000,
    async read(at, n) {
      bytes += n;
      reads++;
      return new Uint8Array(n);
    },
  };
  const file = open(f);
  assert.equal(reads, 0);
  const first = await file.read();
  assert.equal(reads, 1);
  assert.equal(bytes, 8);
  assert.equal(first.tracks.LiveIBI.totalCount, 1000000);
  assert.equal(first.done, false);
});
test("optional batch I/O makes one bounded host call across custom fields and honors owned memory snapshots", async () => {
  const f = fixture(),
    native = {};
  for (const field of ["LiveIBI", "SampledIBI", "Pulse"]) {
    native[field] = f.input.row[field];
    f.input.row[field] = {
      size: native[field].length,
      read: async () => {
        throw Error("individual path should not run");
      },
    };
  }
  let calls = 0,
    requests;
  f.input.readBatch = async (p) => {
    calls++;
    requests = p;
    return p.map((r) => native[r.field].slice(r.offset, r.offset + r.length));
  };
  const file = open(f);
  assert.equal(calls, 0);
  const b = await file.read();
  assert.equal(calls, 1);
  assert.equal(requests.length, 3);
  assert.equal(b.tracks.LiveIBI.values[0], 800);
  assert.equal(b.tracks.Pulse.values[1], 1);
  assert.equal(b.tracks.ArtifactFlag.values[1], -1);
});
test("bad batch results,short reads,oversized backing buffers and private source errors fail closed with sanitized diagnostics", async () => {
  for (const result of ["short", "large", "error", "wrong-batch"]) {
    const f = fixture();
    f.input.row.LiveIBI = {
      size: 8,
      async read() {
        if (result === "error") throw Error("private-db-path");
        return result === "large"
          ? new Uint8Array(new ArrayBuffer(4096), 0, 8)
          : new Uint8Array(1);
      },
    };
    if (result === "wrong-batch") f.input.readBatch = async () => [];
    const file = open(f, { maxBlockBytes: 1024 });
    await assert.rejects(
      file.read(),
      (e) => e instanceof HealthImportError && !e.message.includes("private"),
    );
    await assert.rejects(file.read());
  }
});
test("no partially decoded block escapes a later field failure and the failed cursor cannot replay", async () => {
  const f = fixture();
  f.input.row.ArtifactFlag = {
    size: 8,
    read: async () => {
      throw Error("private");
    },
  };
  const file = open(f);
  await assert.rejects(file.read(), code("format"));
  await assert.rejects(file.read(), code("format"));
});
test("IBI common getter keeps separate index clocks,unmodified flags/raw and explicit unknown units/rate", async () => {
  const f = fixture(),
    b = board(f);
  await b.d.start({});
  const r = await b.d.getHrv();
  assert.equal(r.status, "ok");
  assert.equal(r.data.hrv.liveIbi.unit, null);
  assert.equal(r.data.hrv.sampledIbi.sampleRateHz, null);
  assert.equal(r.data.hrv.liveIbi.provenance, "per-beat");
  assert.equal(r.data.hrv.sampledIbi.provenance, "uniformly-sampled");
  assert.notEqual(r.data.hrv.liveIbi.clockId, r.data.hrv.sampledIbi.clockId);
  assert.deepEqual([...r.raw.tracks.ArtifactFlag.values], [0, -1]);
  await b.d.disconnect();
  assert.equal(b.closes(), 1);
  assert.equal(b.d.api.lastCloseResult.forced, false);
  await b.d.start({});
  assert.equal((await b.d.getHrv()).raw.tracks.LiveIBI.firstIndex, 0);
  await b.d.disconnect();
});
test("explicit Pulse capability shares one cursor with HRV,requires nonnull Pulse and adds no guessed calibration", async () => {
  const f = fixture(),
    b = board(f, { ppg: true, ibiUnit: "ms", sampledIbiRateHz: 2 });
  await b.d.start({});
  await b.d.getHrv();
  const p = await b.d.getPpg();
  assert.equal(p.data.ppg.native.firstIndex, 2);
  assert.deepEqual([...p.data.ppg.native.values], [65535, 42]);
  assert.equal(p.data.ppg.unit, null);
  assert.equal(p.data.ppg.sampleRateHz, null);
  await b.d.disconnect();
  const absent = board(fixture({ pulse: false }), { ppg: true });
  await assert.rejects(absent.d.start({}));
  assert.equal(absent.closes(), 1);
});
test("all-track EOF,opaque tails and cursor/index identity are precise without forced row alignment", async () => {
  const f = fixture(),
    b = board(f);
  await b.d.start({});
  const all = [];
  for await (const r of b.d.stream("hrv")) all.push(r.raw);
  assert.equal(all.length, 3);
  assert.equal(all.at(-1).done, true);
  assert.equal(all.at(-1).tracks.PowerSpectrum.byteOffset, 5);
  await b.d.disconnect();
  const other = board(f, { source: { ...source, deviceId: "other" } });
  await other.d.start({});
  assert.notEqual((await other.d.getHrv()).raw.clockId, all[0].clockId);
  await other.d.disconnect();
});
test("configuration is snapshotted and invalid readiness/late-open cancellation close owned resources once", async () => {
  const f = fixture(),
    expected = { ...f.expected },
    b = board(f, { parser: { expected, blockElements: 2 } });
  expected.clientRecId = 99;
  await b.d.start({});
  assert.equal((await b.d.getHrv()).status, "ok");
  await b.d.disconnect();
  const bad = fixture();
  bad.input.row.Endian = 3;
  const a = board(bad);
  await assert.rejects(a.d.start({}));
  assert.equal(a.closes(), 1);
  let release,
    closes = 0;
  const life = new AbortController(),
    c = connectEmWaveSession(
      {},
      {
        source,
        parser: { expected: f.expected },
        ibiUnit: null,
        sampledIbiRateHz: null,
        open: () => new Promise((r) => (release = r)),
      },
      life.signal,
    );
  life.abort();
  await assert.rejects(c.ready);
  release({
    input: f.input,
    close: () => {
      closes++;
    },
  });
  await new Promise((r) => setTimeout(r, 10));
  await c.close();
  assert.equal(closes, 1);
});
test("common owner prevents concurrent reads and reports ignored read cancellation/forced cleanup separately", async () => {
  const f = fixture();
  let release,
    closes = 0;
  f.input.row.LiveIBI = {
    size: 8,
    read: () => new Promise((r) => (release = () => r(words([800, 0])))),
  };
  const b = board(f, {
    timeoutMs: 60,
    closeTimeoutMs: 5,
    open: () => ({
      input: f.input,
      close: () => {
        closes++;
      },
    }),
  });
  await b.d.start({});
  const c = b.d.api.connection(),
    p = c.read();
  await new Promise((r) => setTimeout(r, 5));
  await assert.rejects(c.read(), (e) => e.code === "busy");
  await assert.rejects(p, code("deadline"));
  assert.equal((await c.close()).forced, true);
  release();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(closes, 1);
});
test("custom range resources are single-use across concurrent handles without closing another owner's source", async () => {
  const f = fixture();
  f.input.row.LiveIBI = { size: 4, read: async () => words([800]) };
  const a = board(f),
    b = board(f);
  await a.d.start({});
  await assert.rejects(b.d.start({}));
  assert.equal(a.closes(), 0);
  assert.equal((await a.d.getHrv()).status, "ok");
  await a.d.disconnect();
  assert.equal(a.closes(), 1);
});
