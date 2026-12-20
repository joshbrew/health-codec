import test from "node:test";
import assert from "node:assert/strict";
import { openSnirf, snirfDevice } from "../dist/files/snirf.js";
import { createHealthApi } from "../dist/api/index.js";
import { fixture } from './fixtures/snirf.mjs';

test("SNIRF manifest lists all datasets without preloading optical,auxiliary or stimulus waveforms", async () => {
  const f = fixture(),
    r = await openSnirf(f.backend);
  assert.equal(r.manifest.subjects[0].metaDataTags.SubjectID, "one");
  assert.ok(r.manifest.datasets["/nirs/vendor/custom"]);
  assert.equal(
    f.calls.filter(
      (c) =>
        c[0] === "read" &&
        /dataTimeSeries|stim1\/data$|data1\/time$/.test(c[1]),
    ).length,
    0,
  );
  await r.close();
  assert.equal(f.closed, 1);
});
test("selected original row-major float32 samples,NaN,irregular times and nm/geometry remain distinct", async () => {
  const f = fixture(),
    r = await openSnirf(f.backend);
  const b = await r.readData("/nirs", "/nirs/data1", { start: 1, count: 3 });
  assert.ok(b.samples.values instanceof Float32Array);
  assert.deepEqual([...b.samples.values], [3, 4, NaN, 6, 7, 8]);
  assert.deepEqual([...b.time.values], [10, 21, 33]);
  assert.strictEqual(b.time.values, b.time.raw);
  assert.equal(b.time.unit, "ms");
  assert.equal(b.measurements[0].wavelengthNm, 760);
  assert.equal(b.measurements[1].raw.moduleIndex, 7);
  assert.equal(b.probe.sourceLabels[0], "S1");
  assert.equal(b.subject.metaDataTags.LengthUnit, "mm");
  await r.close();
});
test("standard start/spacing times expand only the selected range and preserve native pair/units", async () => {
  const f = fixture();
  f.add("/nirs/data1/time", new Float64Array([100, 2]));
  const r = await openSnirf(f.backend),
    b = await r.readData("/nirs", "/nirs/data1", { start: 2, count: 2 });
  assert.deepEqual([...b.time.values], [104, 106]);
  assert.deepEqual([...b.time.raw], [100, 2]);
  assert.equal(b.time.encoding, "start-step");
  await r.close();
});
test("two-point time ambiguity requires explicit host choice rather than guessing a sample rate", async () => {
  const f = fixture();
  f.add("/nirs/data1/dataTimeSeries", new Float32Array([1, 2, 3, 4]), [2, 2]);
  f.add("/nirs/data1/time", new Float64Array([5, 10]));
  const r = await openSnirf(f.backend);
  await assert.rejects(r.readData("/nirs", "/nirs/data1"), {
    code: "ambiguous-time",
  });
  assert.deepEqual(
    [
      ...(
        await r.readData("/nirs", "/nirs/data1", { timeEncoding: "explicit" })
      ).time.values,
    ],
    [5, 10],
  );
  assert.deepEqual(
    [
      ...(
        await r.readData("/nirs", "/nirs/data1", { timeEncoding: "start-step" })
      ).time.values,
    ],
    [5, 15],
  );
  await r.close();
});
test("processed Hb concentration and unknown FD/TD/DCS codes retain original labels/indices without physiological conversion", async () => {
  const f = fixture();
  f.add("/nirs/data1/measurementList1/dataType", 99999);
  f.add("/nirs/data1/measurementList1/dataTypeLabel", "HRF HbO");
  f.add("/nirs/data1/measurementList1/wavelengthIndex", 0);
  f.add("/nirs/data1/measurementList2/dataType", 401);
  f.add("/nirs/data1/measurementList2/dataTypeIndex", new Int32Array([1, 2]));
  const r = await openSnirf(f.backend),
    b = await r.readData("/nirs", "/nirs/data1", { count: 1 });
  assert.equal(b.measurements[0].dataTypeLabel, "HRF HbO");
  assert.equal(b.measurements[0].wavelengthNm, undefined);
  assert.deepEqual(b.measurements[1].dataTypeIndex, [1, 2]);
  assert.deepEqual([...b.samples.values], [1, 2]);
  await r.close();
});
test("auxiliary sensors keep their independent matrix,time units and native absolute-offset field", async () => {
  const f = fixture(),
    r = await openSnirf(f.backend),
    b = await r.readAux("/nirs", "/nirs/aux1", { start: 1, count: 1 });
  assert.deepEqual([...b.samples.values], [3, 4]);
  assert.deepEqual([...b.time.values], [5]);
  assert.equal(b.timeOffset, 12345);
  assert.equal(b.dataUnit, "g");
  await r.close();
});
test("stimulus rows preserve extra columns/labels and seconds independently of optical TimeUnit", async () => {
  const f = fixture(),
    r = await openSnirf(f.backend),
    b = await r.readStim("/nirs", "/nirs/stim1", { count: 1 });
  assert.equal(b.name, "タスク");
  assert.deepEqual(b.data.shape, [1, 4]);
  assert.deepEqual([...b.data.values], [0.1, 0.2, 1, 44]);
  assert.equal(b.timeUnit, "s");
  assert.equal(b.dataLabels[3], "trial");
  await r.close();
});
test("extensions expose original dtype,shape and bounded hyperslab values", async () => {
  const f = fixture(),
    r = await openSnirf(f.backend);
  assert.equal(r.manifest.datasets["/nirs/vendor/custom"].dtype, "<i");
  assert.deepEqual(
    [...(await r.readDataset("/nirs/vendor/custom", { start: 1, count: 1 }))],
    [4],
  );
  await assert.rejects(r.readDataset("/not-in-file"), { code: "input" });
  await r.close();
});
test("version opt-in and malformed indexed subject groups close ownership at initialization", async () => {
  for (const change of [
    (f) => f.add("/formatVersion", "99"),
    (f) => f.add("/nirs3/metaDataTags/SubjectID", "three"),
  ]) {
    const f = fixture();
    change(f);
    await assert.rejects(openSnirf(f.backend));
    assert.equal(f.closed, 1);
  }
  const f = fixture();
  f.add("/formatVersion", "1.2-dev");
  const r = await openSnirf(f.backend, { allowUnknownVersion: true });
  assert.equal(r.manifest.formatVersion, "1.2-dev");
  await r.close();
});
test("measurement column/source/detector/wavelength/processed-label errors fail without relabelling samples", async () => {
  for (const change of [
    (f) => f.map.delete("/nirs/data1/measurementList2/dataType"),
    (f) => f.add("/nirs/data1/measurementList1/sourceIndex", 2),
    (f) => f.add("/nirs/data1/measurementList1/wavelengthIndex", 3),
    (f) => f.add("/nirs/data1/measurementList1/dataType", 99999),
    (f) => f.add("/nirs/data1/dataTimeSeries", new Int32Array(10), [5, 2]),
  ]) {
    const f = fixture();
    change(f);
    const r = await openSnirf(f.backend);
    await assert.rejects(r.readData("/nirs", "/nirs/data1"));
    await r.close();
  }
});
test("slicing and point budgets reject before large waveform reads and count full retained backing buffers", async () => {
  const f = fixture(),
    r = await openSnirf(f.backend, { maxPoints: 4 });
  await assert.rejects(r.readData("/nirs", "/nirs/data1"), { code: "bounds" });
  assert.equal(
    f.calls.some((c) => c[0] === "read" && c[1].endsWith("/dataTimeSeries")),
    false,
  );
  await assert.rejects(r.readDataset("/nirs/vendor/custom", { start: -1 }), {
    code: "input",
  });
  await r.close();
  const g = fixture(),
    read = g.backend.read.bind(g.backend);
  g.backend.read = async (p, q) =>
    p.endsWith("/dataTimeSeries")
      ? new Float32Array(new ArrayBuffer(1024), 0, 2)
      : read(p, q);
  const s = await openSnirf(g.backend, { maxBytes: 512 });
  await assert.rejects(s.readData("/nirs", "/nirs/data1", { count: 1 }), {
    code: "bounds",
  });
  await s.close();
});
test("aggregate metadata,entry/depth and nonfinite time limits fail visibly and clean initialization", async () => {
  for (const options of [{ maxEntries: 3 }, { maxMetadataBytes: 20 }]) {
    const f = fixture();
    await assert.rejects(openSnirf(f.backend, options), { code: "bounds" });
    assert.equal(f.closed, 1);
  }
  const f = fixture();
  f.add("/nirs/data1/time", new Float64Array([0, 1, NaN, 3, 4]));
  const r = await openSnirf(f.backend);
  await assert.rejects(r.readData("/nirs", "/nirs/data1"), { code: "schema" });
  await r.close();
});
test("metadata caches avoid repeated probe/list reads;one source rejects overlapping operations", async () => {
  const f = fixture(),
    r = await openSnirf(f.backend),
    a = await r.readData("/nirs", "/nirs/data1", { count: 1 }),
    b = await r.readData("/nirs", "/nirs/data1", { start: 1, count: 1 });
  assert.strictEqual(a.probe, b.probe);
  assert.strictEqual(a.measurements, b.measurements);
  assert.equal(
    f.calls.filter((c) => c[0] === "read" && c[1].endsWith("/wavelengths"))
      .length,
    1,
  );
  const read = f.backend.read.bind(f.backend);
  let release;
  f.backend.read = async (...args) => {
    await new Promise((resolve) => (release = resolve));
    return read(...args);
  };
  const pending = r.readDataset("/nirs/vendor/custom");
  await new Promise((resolve) => setTimeout(resolve, 0));
  await assert.rejects(r.readDataset("/nirs/vendor/custom"), { code: "busy" });
  release();
  await pending;
  await r.close();
});
test("abort closes owned backend and subsequent reads cannot use a closed recording", async () => {
  const f = fixture(),
    life = new AbortController(),
    r = await openSnirf(f.backend, { signal: life.signal });
  life.abort();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(r.closed, true);
  assert.equal(f.closed, 1);
  await assert.rejects(r.readDataset("/formatVersion"), { code: "aborted" });
  await r.close();
});
test("invalid bounds dispose the owned backend and repeated close waits for the same physical cleanup", async () => {
  const f = fixture();
  await assert.rejects(openSnirf(f.backend, { maxPoints: 0 }), {
    code: "input",
  });
  assert.equal(f.closed, 1);
  const g = fixture();
  let release,
    closed = 0;
  g.backend.close = async () => {
    closed++;
    await new Promise((resolve) => (release = resolve));
  };
  const r = await openSnirf(g.backend),
    a = r.close(),
    b = r.close();
  assert.strictEqual(a, b);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(closed, 1);
  release();
  await Promise.all([a, b]);
});
test("finite common file handles are inert,bounded,replayable and end at EOF without polling", async () => {
  let opened = 0;
  const f = fixture(),
    definition = snirfDevice({
      open: async () => {
        opened++;
        return openSnirf(f.backend);
      },
      batchRows: 2,
    }),
    device = createHealthApi({ optical: definition }).device("optical");
  assert.equal(opened, 0);
  assert.equal((await device.setup({})).status, "ready");
  const first = await device.getNirs();
  assert.equal(first.status, "ok");
  assert.strictEqual(first.raw, first.data.nirs);
  assert.deepEqual(first.data.nirs.samples.shape, [2, 2]);
  const blocks = [];
  for await (const item of device.stream("nirs"))
    blocks.push(item.data.nirs.samples.shape[0]);
  assert.deepEqual(blocks, [2, 2, 1]);
  assert.equal(device.api.connection().closed, false);
  assert.equal(
    (await device.getNirs({ start: 4, count: 1 })).data.nirs.start,
    4,
  );
  await device.disconnect();
  assert.equal(f.closed, 1);
});
test("ambiguous multi-subject common setup requires explicit selection and closes rejected file", async () => {
  const f = fixture();
  for (const [p, d] of [...f.map])
    if (p.startsWith("/nirs/")) {
      f.map.delete(p);
      f.map.set(p.replace("/nirs/", "/nirs1/"), d);
      f.map.set(p.replace("/nirs/", "/nirs2/"), d);
    }
  const device = createHealthApi({
    optical: snirfDevice({ open: () => openSnirf(f.backend) }),
  }).device("optical");
  assert.notEqual((await device.setup({})).status, "ready");
  assert.equal(f.closed, 1);
});
