import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, appendFile, utimes, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, dirname, basename } from "node:path";
import { createHealthApi } from "health-codec/api";
import { bioGraphFileDevice } from "health-codec-node/procomp/biograph";
import { fixture, source } from "./procomp-biograph-source.mjs";
import { proveBioGraphHttp } from "./procomp-biograph-http-proof.mjs";
async function saved(t) {
  const directory = await mkdtemp(
      join(tmpdir(), "health-codec-biograph-file-"),
    ),
    path = join(directory, "original.txt"),
    f = fixture();
  t.after(async () => {
    assert.equal(dirname(resolve(directory)), resolve(tmpdir()));
    assert.ok(basename(directory).startsWith("health-codec-biograph-file-"));
    await rm(directory, { recursive: true, force: true });
  });
  await writeFile(path, f.bytes);
  return { directory, path, f };
}
const definition = (path, extra = {}) =>
  bioGraphFileDevice({
    path,
    source,
    metric: "ppg",
    unit: null,
    parser: { mode: "channel", chunkBytes: 1 },
    blockRows: 1,
    ...extra,
  });
const board = (path, extra) =>
  createHealthApi({ board: definition(path, extra) }).device("board");
test("construction is inert;path/source/metric/layout/header pins are host-owned snapshots", async (t) => {
  const { path, f } = await saved(t),
    options = {
      path,
      source: { ...source },
      metric: "ppg",
      unit: null,
      parser: { mode: "channel", expectedHeader: [...f.lines] },
      blockRows: 1,
    };
  const device = definition(path, options);
  options.path = path + ".other";
  options.source.targetUserId = "other";
  options.metric = "eeg";
  options.parser.mode = "interval";
  options.parser.expectedHeader[0] = "other";
  const d = createHealthApi({ board: device }).device("board");
  t.after(() => d.disconnect());
  await d.start({});
  const r = await d.getPpg();
  assert.equal(r.status, "ok");
  assert.equal(r.raw.source.targetUserId, source.targetUserId);
  assert.equal(r.raw.header.mode, "channel");
  assert.equal(r.raw.header.lines[0], f.lines[0]);
  assert.doesNotThrow(() => definition(path + ".missing"));
  for (const invalid of ["relative.txt", "", null, 42, path + "\0"])
    assert.throws(
      () => definition(invalid),
      (e) => e.code === "input",
    );
});
test("runtime setup accepts only an empty plain object,including null prototype;no file/options injection", async (t) => {
  const { path } = await saved(t),
    d = board(path);
  t.after(() => d.disconnect());
  for (const input of [
    null,
    undefined,
    [],
    new Date(),
    { path },
    { source: { targetUserId: "other" } },
    { parser: { mode: "interval" } },
    { [Symbol("hidden")]: 1 },
    Object.create({ inherited: true }),
  ])
    await assert.rejects(d.start(input));
  await d.start(Object.create(null));
  assert.equal((await d.getPpg()).status, "ok");
});
test("actual regular file returns original bytes/header/cells;clean disconnect permits fresh cursor and source clock identity", async (t) => {
  const { path, f } = await saved(t),
    d = board(path);
  t.after(() => d.disconnect());
  await d.start({});
  const c = d.api.connection();
  assert.deepEqual(await c.readBytes(0, 1), f.bytes.slice(0, 1));
  assert.deepEqual(c.metadata().lines, f.lines);
  const r = await d.getPpg();
  assert.deepEqual(r.raw.rows[0].cells, ["0.000", " +1.2500e+0 "]);
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.forced, false);
  assert.equal(c.closed, true);
  await assert.rejects(c.readBytes(0, 1), (e) => e.code === "closed");
  await d.start({});
  assert.equal((await d.getPpg()).raw.rows[0].index, 0);
  await d.disconnect();
  const other = board(path, { source: { ...source, deviceId: "other" } });
  t.after(() => other.disconnect());
  await other.start({});
  assert.notEqual((await other.getPpg()).raw.clockId, r.raw.clockId);
});
test("file growth and same-size modification fail on the next bounded disk read", async (t) => {
  const { path, f } = await saved(t);
  for (const change of [
    () => appendFile(path, new Uint8Array([10])),
    async () => {
      const b = f.bytes.slice();
      b[b.length - 1] = 49;
      await writeFile(path, b);
      await utimes(path, new Date(), new Date(Date.now() + 10000));
    },
  ]) {
    await writeFile(path, f.bytes);
    const d = board(path);
    t.after(() => d.disconnect());
    await d.start({});
    assert.equal((await d.getPpg()).status, "ok");
    await change();
    const r = await d.getPpg();
    assert.equal(r.status, "source-error");
    assert.ok(!JSON.stringify(r).includes(path));
    await d.disconnect();
    assert.equal(d.api.lastCloseResult.forced, false);
  }
});
test("missing/directory and wrong layout failures are sanitized and release ownership before restart", async (t) => {
  const { path, directory, f } = await saved(t);
  for (const selected of [path + ".missing", directory]) {
    const d = board(selected);
    t.after(() => d.disconnect());
    await assert.rejects(d.start({}), (e) => !e.message.includes(selected));
    await d.disconnect();
  }
  await writeFile(path, fixture({ mode: "interval" }).bytes);
  const d = board(path);
  t.after(() => d.disconnect());
  await assert.rejects(d.start({}));
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.forced, false);
  await writeFile(path, f.bytes);
  await d.start({});
  assert.equal((await d.getPpg()).status, "ok");
});
test(
  "channel and interval files preserve raw/timing/owner through authenticated workers and awaited app hook",
  { timeout: 15000 },
  proveBioGraphHttp,
);
