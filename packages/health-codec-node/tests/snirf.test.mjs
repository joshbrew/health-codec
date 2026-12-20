import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { openSnirfFile, snirfDevice } from "../src/snirf.mjs";
import { createHealthApi } from "health-codec/api";
import {encodeHealthWire,decodeHealthWire} from 'health-codec/rpc/wire';
const path = (name) =>
  fileURLToPath(new URL("./fixtures/snirf/" + name, import.meta.url));
test("actual HDF5 worker reads independent compressed float32 hyperslabs and preserves raw metadata/time", async () => {
  const r = await openSnirfFile({ path: path("independent.snirf") });
  try {
    assert.deepEqual(
      r.manifest.subjects.map((s) => s.path),
      ["/nirs1", "/nirs2"],
    );
    const a = await r.readData("/nirs1", "/nirs1/data1", {
        start: 1,
        count: 3,
      }),
      b = await r.readData("/nirs1", "/nirs1/data1", { start: 4, count: 2 });
    assert.ok(a.samples.values instanceof Float32Array);
    assert.deepEqual([...a.samples.values], [2, 3, NaN, 5, 6, 7]);
    assert.deepEqual([...a.time.values], [102, 104, 106]);
    assert.deepEqual([...a.time.raw], [100, 2]);
    assert.equal(a.time.unit, "ms");
    assert.strictEqual(a.probe, b.probe);
    assert.strictEqual(a.measurements, b.measurements);
    assert.equal(a.probe.wavelengths[0], 760);
    assert.equal(a.measurements[0].raw.moduleIndex, 6);
    assert.equal(a.subject.metaDataTags.SubjectID, "synthetic-nirs1");
    assert.deepEqual([...b.time.raw], [100, 2]);
  } finally {
    await r.close();
  }
  assert.equal(r.closed, true);
});
test("worker preserves processed labels,auxiliary clocks,extra stimulus columns and exact int64 extensions", async () => {
  const r = await openSnirfFile({ path: path("independent.snirf") });
  try {
    const b = await r.readData("/nirs2", "/nirs2/data1", { count: 1 });
    assert.equal(b.measurements[0].dataType, 99999);
    assert.equal(b.measurements[0].dataTypeLabel, "HbO");
    assert.equal(b.measurements[0].wavelengthNm, undefined);
    const a = await r.readAux("/nirs1", "/nirs1/aux1", { count: 2 });
    assert.equal(a.timeOffset, 12345);
    assert.deepEqual([...a.time.values], [1, 3]);
    const s = await r.readStim("/nirs1", "/nirs1/stim1");
    assert.equal(s.name, "Synthetic task α");
    assert.deepEqual(s.data.shape, [2, 4]);
    assert.equal(s.dataLabels[3], "trial");
    assert.equal(s.timeUnit, "s");
    const c = await r.readDataset("/nirs1/vendor/exactCounter");
    assert.ok(c instanceof BigInt64Array);
    assert.equal(c[0], 2n ** 60n + 7n);
  } finally {
    await r.close();
  }
});
test("official public Simple_Probe recording yields its actual optical/aux/stimulus content", async () => {
  const r = await openSnirfFile({ path: path("Simple_Probe.snirf") });
  try {
    assert.equal(r.manifest.formatVersion, "1.0");
    const b = await r.readData("/nirs", "/nirs/data1", { count: 4 });
    assert.deepEqual(b.samples.shape, [4, 8]);
    assert.equal(b.totalSamples, 1200);
    assert.deepEqual([...b.probe.wavelengths], [690, 830]);
    assert.equal(b.subject.metaDataTags.LengthUnit, "cm");
    assert.equal(b.measurements[7].index, 8);
    const s = await r.readStim("/nirs", "/nirs/stim1");
    assert.deepEqual([...s.data.values], [30.7, 5, 1, 65.2, 5, 1]);
    const a = await r.readAux("/nirs", "/nirs/aux1", { count: 3 });
    assert.deepEqual(a.samples.shape, [3, 1]);
    assert.ok(a.timeOffset instanceof Float64Array);
  } finally {
    await r.close();
  }
});
test("official empty example remains discoverable and cannot manufacture a waveform", async () => {
  const r = await openSnirfFile({ path: path("minimum_example.snirf") });
  try {
    assert.equal(r.manifest.subjects[0].path, "/nirs");
    await assert.rejects(r.readData("/nirs", "/nirs/data1"));
  } finally {
    await r.close();
  }
});
test("actual HDF5 symbolic/external links and hard cycles reject without following an alternate recording", async () => {
  for (const name of ["soft.snirf", "external.snirf", "cycle.snirf"])
    await assert.rejects(openSnirfFile({ path: path(name) }));
});
test("host file/read limits reject oversized requests and worker rejects concurrent native reads", async () => {
  await assert.rejects(
    openSnirfFile({ path: path("independent.snirf"), maxFileBytes: 5 }),
    { code: "bounds" },
  );
  const r = await openSnirfFile({
    path: path("independent.snirf"),
    maxPoints: 10,
  });
  try {
    await assert.rejects(r.readData("/nirs1", "/nirs1/data1"), {
      code: "bounds",
    });
    const first = r.readDataset("/formatVersion");
    await assert.rejects(r.readDataset("/formatVersion"), { code: "busy" });
    assert.equal(await first, "1.1");
  } finally {
    await r.close();
  }
});
test("worker initialization cancellation/deadline and close during read release owned execution", async () => {
  const life = new AbortController(),
    pending = openSnirfFile({
      path: path("independent.snirf"),
      signal: life.signal,
    });
  life.abort();
  await assert.rejects(pending, { code: "aborted" });
  await assert.rejects(
    openSnirfFile({ path: path("independent.snirf"), timeoutMs: 1 }),
    { code: "bounds" },
  );
  const r = await openSnirfFile({ path: path("independent.snirf") });
  const read = assert.rejects(r.readDataset("/formatVersion"), {
    code: "closed",
  });
  await r.close();
  await read;
  await r.close();
  await assert.rejects(r.readDataset("/formatVersion"), { code: "closed" });
});
test("Node common getNirs and finite streaming use explicit subject selection and one owned file worker", async () => {
  const health = createHealthApi({
      head: snirfDevice({
        subject: "/nirs1",
        series: "/nirs1/data1",
        batchRows: 3,
      }),
    }),
    head = health.device("head");
  try {
    assert.equal(
      (await head.setup({ path: path("independent.snirf") })).status,
      "ready",
    );
    const r = await head.getNirs({ start: 2, count: 1 });
    assert.equal(r.status, "ok");
    assert.strictEqual(r.raw, r.data.nirs);
    assert.equal(r.data.nirs.start, 2);
    const counts = [];
    for await (const item of head.stream("nirs"))
      counts.push(item.data.nirs.samples.shape[0]);
    assert.deepEqual(counts, [3, 3, 1]);
    assert.equal(head.api.connection().closed, false);
  } finally {
    await head.disconnect();
  }
  assert.equal(head.api.connection().closed, true);
});
test("invalid paths never initialize a file worker and malformed HDF5 errors omit host filenames", async () => {
  await assert.rejects(openSnirfFile({ path: "relative.snirf" }), {
    code: "input",
  });
  await assert.rejects(
    openSnirfFile({ path: path("missing.snirf") }),
    (e) => e.code === "backend" && !e.message.includes("missing.snirf"),
  );
});
test('existing HTTP/socket wire preserves native optical matrices,NaN,clock units and exact extension integers',async()=>{
  const r=await openSnirfFile({path:path('independent.snirf')});
  try {
    const block=await r.readData('/nirs1','/nirs1/data1',{count:3}),counter=await r.readDataset('/nirs1/vendor/exactCounter');
    const decoded=decodeHealthWire(encodeHealthWire({data:{nirs:block},raw:block,counter}));
    assert.ok(decoded.data.nirs.samples.values instanceof Float32Array);
    assert.equal(Number.isNaN(decoded.data.nirs.samples.values[4]),true);
    assert.equal(decoded.data.nirs.time.unit,'ms');
    assert.deepEqual([...decoded.data.nirs.time.raw],[100,2]);
    assert.equal(decoded.counter[0],2n**60n+7n);
    assert.equal(decoded.data.nirs.probe.coordinateSystem,'synthetic');
  } finally {await r.close();}
});
