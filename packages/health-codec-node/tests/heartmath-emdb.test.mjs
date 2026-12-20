import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createHealthApi } from "health-codec/api";
import { emWaveDatabaseDevice } from "health-codec-node/heartmath/emdb";
import { database, updateDatabase } from "./heartmath-emdb-fixture.mjs";
import { words } from "./heartmath-emdb-source.mjs";
import { proveEmWaveDatabaseHttp } from "./heartmath-emdb-http-proof.mjs";
test(
  "selected database passes authenticated worker HTTP with canonical native typed arrays and full original metadata",
  { timeout: 15000 },
  () => proveEmWaveDatabaseHttp(python),
);
if (process.env.HEALTH_CODEC_OLD_PYTHON_PATH)
  test("early Python narrowing of native row IDs is refused explicitly before reading the selected database", async (t) => {
    const f = await saved(t),
      d = board(f, {
        pythonExecutable: process.env.HEALTH_CODEC_OLD_PYTHON_PATH,
      });
    t.after(() => d.disconnect());
    await assert.rejects(d.start({}));
    assert.equal(d.api.database().lastFailure.code, "backend-version");
    assert.equal(d.api.database().closed, true);
    await d.disconnect();
  });
const python = process.env.HEALTH_CODEC_PYTHON_PATH;
if (!python)
  throw Error(
    "Set HEALTH_CODEC_PYTHON_PATH to a host Python with signed64 incremental SQLite support",
  );
const options = (f, extra = {}) => ({
  path: f.path,
  pythonExecutable: python,
  source: f.source,
  parser: { expected: f.f.expected, blockElements: 2 },
  ibiUnit: null,
  sampledIbiRateHz: null,
  ...extra,
});
const board = (f, extra) =>
  createHealthApi({ board: emWaveDatabaseDevice(options(f, extra)) }).device(
    "board",
  );
async function saved(t, opts) {
  const f = await database(python, opts);
  t.after(() => f.close());
  return f;
}
test("actual BE/LE databases preserve exact signed64 IDs,raw tracks,unknown units and one bulk read per block", async (t) => {
  for (const endian of [0, 1]) {
    const f = await saved(t, { endian }),
      d = board(f, { ppg: true });
    t.after(() => d.disconnect());
    await d.start({});
    assert.equal(d.api.database().metadata().rowIdBits, 64);
    assert.equal(d.api.database().metadata().testRecId, 9007199254740993n);
    assert.equal((await d.api.database().stats()).blobBytesRead, 0);
    const r = await d.getHrv();
    assert.equal(r.status, "ok");
    assert.deepEqual([...r.raw.tracks.LiveIBI.values], [800, 0]);
    assert.deepEqual([...r.raw.tracks.ArtifactFlag.values], [0, -1]);
    assert.equal(r.raw.metadata.native.Title, "Zoë 東京");
    assert.equal(r.raw.tracks.Free2.value, 0n);
    assert.equal(r.data.hrv.liveIbi.unit, null);
    assert.equal(r.data.hrv.sampledIbi.sampleRateHz, null);
    const stats = await d.api.database().stats();
    assert.equal(stats.rangeCalls, 1);
    assert.equal(stats.blobBytesRead, 65);
    assert.equal(stats.clientReadAttempts, 0);
    assert.equal(stats.transport.pendingOperations, 0);
    const p = await d.getPpg();
    assert.deepEqual([...p.data.ppg.native.values], [65535, 42]);
    await d.disconnect();
    assert.equal(d.api.lastCloseResult.forced, false);
    assert.equal(d.api.database().lastCloseReceipt.databaseClosed, true);
    assert.equal(d.api.database().lastCloseReceipt.processExited, true);
    assert.equal(d.api.database().lastCloseReceipt.blobHandlesClosed, 9);
    assert.equal(d.api.database().closed, true);
  }
});
test("metadata/raw reads do not modify the selected database and clean restart opens a new cursor", async (t) => {
  const f = await saved(t),
    hash = async () =>
      createHash("sha256")
        .update(await readFile(f.path))
        .digest("hex"),
    before = await hash(),
    d = board(f);
  t.after(() => d.disconnect());
  await d.start({});
  assert.deepEqual(
    await d.api.connection().readBytes("LiveIBI", 0, 4),
    words([800]),
  );
  await d.disconnect();
  assert.equal(await hash(), before);
  assert.equal(d.api.lastCloseResult.forced, false);
  await d.start({});
  assert.equal((await d.getHrv()).raw.tracks.LiveIBI.firstIndex, 0);
  await d.disconnect();
  assert.equal(await hash(), before);
});
test("large BLOB remains incremental,with no sensor bytes fetched at readiness", async (t) => {
  const f = await saved(t, { bigBlob: 8 * 1024 ** 2 }),
    d = board(f);
  t.after(() => d.disconnect());
  await d.start({});
  assert.equal((await d.api.database().stats()).blobBytesRead, 0);
  const r = await d.getHrv();
  assert.equal(r.raw.tracks.LiveIBI.totalCount, 2097152);
  assert.deepEqual([...r.raw.tracks.LiveIBI.values], [0, 0]);
  const s = await d.api.database().stats();
  assert.equal(s.rangeCalls, 1);
  assert.ok(s.blobBytesRead < 100);
  await d.disconnect();
});
test("a WAL writer commit cannot mix old/new session metadata and BLOBs in an open read snapshot", async (t) => {
  const f = await saved(t, { wal: true }),
    d = board(f);
  t.after(() => d.disconnect());
  await d.start({});
  await updateDatabase(
    python,
    f.path,
    f.f.expected.testRecId,
    words([123, 456]),
    f.directory,
  );
  assert.equal(d.api.connection().metadata().native.Title, "Zoë 東京");
  assert.deepEqual([...(await d.getHrv()).raw.tracks.LiveIBI.values], [800, 0]);
  await d.disconnect();
  await d.start({});
  assert.equal(d.api.connection().metadata().native.Title, "changed by writer");
  assert.deepEqual(
    [...(await d.getHrv()).raw.tracks.LiveIBI.values],
    [123, 456],
  );
  await d.disconnect();
});
test("SQLite UTF16 source text is decoded without changing Unicode or BLOB byte order", async (t) => {
  for (const encoding of ["UTF-16le", "UTF-16be"]) {
    const f = await saved(t, { encoding }),
      d = board(f);
    t.after(() => d.disconnect());
    await d.start({});
    assert.equal(d.api.connection().metadata().native.Title, "Zoë 東京");
    assert.equal(
      d.api.connection().metadata().fields.Tags.value,
      "keep tags 🙂",
    );
    assert.deepEqual(
      [...(await d.getHrv()).raw.tracks.LiveIBI.values],
      [800, 0],
    );
    await d.disconnect();
  }
});
test("wrong/duplicate versions,extra schema and views fail closed before publishing records", async (t) => {
  for (const change of [
    { version: 10 },
    { duplicateVersion: true },
    { extraColumn: true },
    { view: true },
  ]) {
    const f = await saved(t, change),
      d = board(f);
    t.after(() => d.disconnect());
    await assert.rejects(d.start({}));
    assert.ok(
      ["metadata", "unsupported"].includes(d.api.database().lastFailure.code),
    );
    assert.equal(d.api.database().closed, true);
    await d.disconnect();
  }
});
test("host client/session/endian pins are checked and account fields are never part of a reading", async (t) => {
  const f = await saved(t);
  for (const expected of [
    { ...f.f.expected, clientRecId: 8 },
    { ...f.f.expected, testRecId: 3 },
    { ...f.f.expected, endian: 0 },
  ]) {
    const d = board(f, { parser: { expected, blockElements: 2 } });
    t.after(() => d.disconnect());
    await assert.rejects(d.start({}));
    await d.disconnect();
  }
  const d = board(f);
  t.after(() => d.disconnect());
  await d.start({});
  const r = await d.getHrv();
  assert.ok(!Object.hasOwn(r.raw.metadata.native, "Password"));
  assert.equal((await d.api.database().stats()).clientReadAttempts, 0);
  await d.disconnect();
});
test("construction snapshots configuration;runtime setup cannot inject paths,owner,SQL or executables", async (t) => {
  const f = await saved(t),
    o = options(f),
    definition = emWaveDatabaseDevice(o);
  o.path += "changed";
  o.parser.expected.clientRecId = 8;
  const d = createHealthApi({ board: definition }).device("board");
  t.after(() => d.disconnect());
  for (const input of [
    { path: "other" },
    { source: { targetUserId: "other" } },
    { sql: "select * from Client" },
    { pythonExecutable: "other" },
  ])
    await assert.rejects(d.start(input));
  await d.start({});
  assert.equal((await d.getHrv()).raw.metadata.native.ClientRecID, 7n);
  await d.disconnect();
  assert.throws(() =>
    emWaveDatabaseDevice(options(f, { path: "relative.emdb" })),
  );
  assert.throws(() =>
    emWaveDatabaseDevice(
      options(f, {
        parser: { expected: f.f.expected, maxBlockBytes: 8388608 },
      }),
    ),
  );
});
test("database,session and metadata capacities fail before unbounded reads;missing files are not created", async (t) => {
  const f = await saved(t);
  for (const extra of [
    { maxDatabaseBytes: 1 },
    { parser: { expected: f.f.expected, maxSessionBytes: 1 } },
    { parser: { expected: f.f.expected, maxMetadataBytes: 1 } },
    { path: f.path + ".missing" },
  ]) {
    const d = board(f, extra);
    t.after(() => d.disconnect());
    await assert.rejects(d.start({}), (e) => !e.message.includes(f.path));
    await d.disconnect();
  }
});
test("idle child lease releases handles and never reconnects or silently rewinds", async (t) => {
  const f = await saved(t),
    d = board(f, { leaseMs: 1000 });
  t.after(() => d.disconnect());
  await d.start({});
  await new Promise((r) => setTimeout(r, 1300));
  assert.equal(d.api.database().closed, true);
  assert.equal((await d.getHrv()).status, "source-error");
  await d.disconnect();
});

test("actual minimum/maximum signed64 session and owner IDs reach the native blob handles unchanged", async (t) => {
  for (const id of [-(1n << 63n), (1n << 63n) - 1n]) {
    const f = await saved(t, { row: { TestRecID: id, ClientRecID: id } }),
      d = board(f);
    t.after(() => d.disconnect());
    await d.start({});
    const r = await d.getHrv();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.metadata.native.TestRecID, id);
    assert.equal(r.raw.metadata.native.ClientRecID, id);
    assert.equal(d.api.database().metadata().testRecId, id);
    assert.deepEqual([...r.raw.tracks.LiveIBI.values], [800, 0]);
    await d.disconnect();
    assert.equal(d.api.database().lastCloseReceipt.processExited, true);
  }
});

test("actual SQL null,empty BLOB and opaque scalar storage stay distinct;explicit absent Pulse refuses PPG readiness", async (t) => {
  const f = await saved(t, {
      row: {
        Pulse: null,
        LiveIBI: null,
        SampledIBI: new Uint8Array(),
        Free2: -9223372036854775808n,
        Free3: 1.25,
        PowerSpectrum: null,
      },
    }),
    d = board(f);
  t.after(() => d.disconnect());
  await d.start({});
  const r = await d.getHrv();
  assert.equal(r.status, "ok");
  assert.equal(r.data.hrv.liveIbi.native, null);
  assert.equal(r.raw.metadata.fields.Pulse, null);
  assert.equal(r.raw.metadata.fields.SampledIBI.bytes, 0);
  assert.equal(r.raw.tracks.SampledIBI.values.length, 0);
  assert.equal(r.raw.tracks.Free2.value, -9223372036854775808n);
  assert.equal(r.raw.tracks.Free3.value, 1.25);
  assert.equal(r.raw.tracks.PowerSpectrum, null);
  await d.disconnect();
  const ppg = board(f, { ppg: true });
  t.after(() => ppg.disconnect());
  await assert.rejects(ppg.start({}));
  await ppg.disconnect();
  assert.equal(ppg.api.database().lastCloseReceipt.databaseClosed, true);
  assert.equal(ppg.api.database().lastCloseReceipt.processExited, true);
});

test("malformed native word widths and storage classes fail readiness without publishing a partial session", async (t) => {
  for (const row of [
    { LiveIBI: new Uint8Array(3) },
    { Pulse: new Uint8Array(1) },
    { LiveIBI: "not a BLOB" },
    { Endian: 2 },
  ]) {
    const f = await saved(t, { row }),
      d = board(f);
    t.after(() => d.disconnect());
    await assert.rejects(d.start({}));
    assert.equal(d.api.database().closed, true);
    await d.disconnect();
  }
});

test("independent readonly snapshots coexist and closing one cannot release or advance the other", async (t) => {
  const f = await saved(t),
    a = board(f),
    b = board(f);
  t.after(() => Promise.all([a.disconnect(), b.disconnect()]));
  await Promise.all([a.start({}), b.start({})]);
  assert.equal((await a.getHrv()).raw.tracks.LiveIBI.firstIndex, 0);
  await a.disconnect();
  assert.equal(a.api.database().lastCloseReceipt.processExited, true);
  assert.equal(b.api.database().closed, false);
  assert.equal((await b.getHrv()).raw.tracks.LiveIBI.firstIndex, 0);
  assert.equal((await b.getHrv()).raw.tracks.LiveIBI.firstIndex, 2);
  await b.disconnect();
  assert.equal(b.api.database().lastCloseReceipt.databaseClosed, true);
});

test("diagnostic request queue rejects its seventeenth pending call without poisoning the cursor", async (t) => {
  const f = await saved(t),
    d = board(f);
  t.after(() => d.disconnect());
  await d.start({});
  const replies = await Promise.allSettled(
    Array.from({ length: 17 }, () => d.api.database().stats()),
  );
  assert.equal(replies.filter((r) => r.status === "fulfilled").length, 16);
  assert.equal(replies[16].reason.code, "busy");
  assert.equal((await d.api.database().stats()).transport.pendingOperations, 0);
  assert.equal((await d.getHrv()).status, "ok");
  await d.disconnect();
  assert.equal(d.api.database().lastCloseReceipt.processExited, true);
});

test("missing host interpreter fails with sanitized backend diagnostics and no automatic install", async (t) => {
  const f = await saved(t),
    d = board(f, { pythonExecutable: f.path + ".missing-python.exe" });
  t.after(() => d.disconnect());
  await assert.rejects(d.start({}), (e) => !e.message.includes(f.path));
  assert.equal(d.api.database().lastFailure.code, "backend-missing");
  assert.equal(d.api.database().closed, true);
  await d.disconnect();
});
