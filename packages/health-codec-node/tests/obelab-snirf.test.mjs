import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createHealthApi } from "health-codec/api";
import { nirsitSnirfDevice } from "health-codec-node/obelab/snirf";
import { proveNirsitSnirfHttp } from "./obelab-snirf-http-proof.mjs";
const path = fileURLToPath(
  new URL("./fixtures/snirf/independent.snirf", import.meta.url),
);
const options = (extra = {}) => ({
  path,
  subject: "/nirs1",
  series: "/nirs1/data1",
  expected: { subjectId: "synthetic-nirs1", metaDataTags: { TimeUnit: "ms" } },
  batchRows: 3,
  ...extra,
});
const board = (extra) =>
  createHealthApi({ head: nirsitSnirfDevice(options(extra)) }).device("head");
test("actual read-only HDF5 worker preserves canonical optical data and exposes all selected native auxiliary/events/extensions", async (t) => {
  const d = board(),
    hash = async () =>
      createHash("sha256")
        .update(await readFile(path))
        .digest("hex"),
    before = await hash();
  t.after(() => d.disconnect());
  await d.start({});
  const r = await d.getNirs({ start: 1, count: 3 });
  assert.equal(r.status, "ok");
  assert.equal(r.raw, r.data.nirs);
  assert.deepEqual([...r.raw.samples.values], [2, 3, NaN, 5, 6, 7]);
  assert.equal(r.raw.time.unit, "ms");
  const c = d.api.connection();
  assert.deepEqual(
    c.manifest.subjects.map((s) => s.path),
    ["/nirs1"],
  );
  const aux = await c.readAux("/nirs1", "/nirs1/aux1", { count: 2 }),
    stim = await c.readStim("/nirs1", "/nirs1/stim1");
  assert.equal(aux.timeOffset, 12345);
  assert.deepEqual([...aux.time.values], [1, 3]);
  assert.deepEqual(stim.data.shape, [2, 4]);
  assert.equal(stim.dataLabels[3], "trial");
  assert.equal(
    (await c.readDataset("/nirs1/vendor/exactCounter"))[0],
    2n ** 60n + 7n,
  );
  await d.disconnect();
  assert.equal(c.closed, true);
  assert.equal(await hash(), before);
});
test("selected native API cannot read another participant or expose their dataset descriptors", async (t) => {
  const d = board();
  t.after(() => d.disconnect());
  await d.start({});
  const c = d.api.connection();
  assert.equal(
    Object.keys(c.manifest.datasets).some((p) => p.startsWith("/nirs2/")),
    false,
  );
  for (const read of [
    () => c.readData("/nirs2", "/nirs2/data1"),
    () => c.readAux("/nirs2", "/nirs2/aux1"),
    () => c.readStim("/nirs2", "/nirs2/stim1"),
    () => c.readDataset("/nirs2/vendor/exactCounter"),
  ])
    await assert.rejects(read(), { code: "ownership" });
  assert.equal((await d.getNirs()).status, "ok");
  await d.disconnect();
});
test("wrong native subject or metadata pins fail readiness without publishing a common reading", async (t) => {
  for (const expected of [
    { subjectId: "other" },
    { subjectId: "synthetic-nirs1", metaDataTags: { TimeUnit: "s" } },
  ]) {
    const d = board({ expected });
    t.after(() => d.disconnect());
    await assert.rejects(d.start({}));
    assert.equal(d.api.connection(), undefined);
    await d.disconnect();
  }
});
test("construction snapshots owner/path and runtime setup cannot replace file/subject/native limits", async (t) => {
  const o = options(),
    definition = nirsitSnirfDevice(o);
  o.path = "changed";
  o.expected.subjectId = "other";
  o.expected.metaDataTags.TimeUnit = "s";
  const d = createHealthApi({ head: definition }).device("head");
  t.after(() => d.disconnect());
  for (const setup of [
    { path: "other" },
    { subject: "/nirs2" },
    { expected: { subjectId: "other" } },
    { maxBytes: 1 },
  ])
    await assert.rejects(d.start(setup));
  await d.start({});
  assert.equal(
    (await d.getNirs()).raw.subject.metaDataTags.SubjectID,
    "synthetic-nirs1",
  );
  await d.disconnect();
  assert.throws(() => nirsitSnirfDevice(options({ path: "relative.snirf" })));
  assert.throws(() => nirsitSnirfDevice(options({ maxFileBytes: 0 })));
});
test("finite worker streams end at EOF and fresh getters retain explicit replay semantics", async (t) => {
  const d = board();
  t.after(() => d.disconnect());
  await d.start({});
  const rows = [];
  for await (const r of d.stream("nirs"))
    rows.push(r.data.nirs.samples.shape[0]);
  assert.deepEqual(rows, [3, 3, 1]);
  assert.equal((await d.getNirs({ start: 0, count: 1 })).raw.start, 0);
  await d.disconnect();
});
test("processed recordings retain their native labels and do not borrow raw-intensity wavelengths", async (t) => {
  const d = board({
    subject: "/nirs2",
    series: "/nirs2/data1",
    expected: { subjectId: "synthetic-nirs2" },
  });
  t.after(() => d.disconnect());
  await d.start({});
  const r = await d.getNirs({ count: 1 });
  assert.equal(r.raw.measurements[0].dataType, 99999);
  assert.equal(r.raw.measurements[0].dataTypeLabel, "HbO");
  assert.equal(r.raw.measurements[1].dataTypeLabel, "HbR");
  assert.equal(r.raw.measurements[0].wavelengthNm, undefined);
  assert.equal(r.raw.measurements[0].dataUnit, "M");
  await d.disconnect();
});
test(
  "host-fixed worker HTTP route retains exact raw shapes and ignores client replacements",
  { timeout: 15000 },
  () => proveNirsitSnirfHttp(path),
);
