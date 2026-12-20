import test from "node:test";
import assert from "node:assert/strict";
import {
  openSnirf,
  scopeSnirfRecording,
  validateSnirfSelection,
} from "../dist/files/snirf.js";
import { nirsitSnirfDevice } from "../dist/files/obelab.js";
import { createHealthApi } from "../dist/api/index.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
import { fixture } from "./fixtures/snirf.mjs";
function multi() {
  const f = fixture(),
    entries = [...f.map.entries()];
  f.map.clear();
  for (const [path, d] of entries) {
    if (path === "/formatVersion") {
      f.add(path, d.value, d.shape, d.dtype);
      continue;
    }
    for (const n of [1, 2])
      f.add(
        path.replace("/nirs", "/nirs" + n),
        path.endsWith("/SubjectID") ? "owner-" + n : d.value,
        d.shape,
        d.dtype,
      );
  }
  return f;
}
const selection = () => ({
  subject: "/nirs1",
  expected: {
    subjectId: "owner-1",
    metaDataTags: { LengthUnit: "mm", TimeUnit: "ms" },
  },
});
test("subject/tag pins are bounded exact data-only snapshots with one canonical SubjectID selector", () => {
  const input = selection(),
    s = validateSnirfSelection(input);
  input.expected.subjectId = "changed";
  input.expected.metaDataTags.TimeUnit = "s";
  assert.equal(s.expected.subjectId, "owner-1");
  assert.equal(s.expected.metaDataTags.TimeUnit, "ms");
  assert.ok(Object.isFrozen(s.expected.metaDataTags));
  for (const bad of [
    { expected: { subjectId: "" } },
    { subject: "/nirs1/../nirs2", expected: { subjectId: "x" } },
    { expected: { subjectId: "x", metaDataTags: { SubjectID: "other" } } },
    { expected: { subjectId: "x", metaDataTags: { Count: 1 } } },
    { expected: { subjectId: "x", metaDataTags: { "a/b": "x" } } },
  ])
    assert.throws(() => validateSnirfSelection(bad));
  assert.throws(() =>
    validateSnirfSelection({
      expected: {
        subjectId: "x",
        metaDataTags: Object.fromEntries(
          Array.from({ length: 33 }, (_, i) => ["k" + i, "v"]),
        ),
      },
    }),
  );
  let reads = 0;
  const e = { subjectId: "x" };
  Object.defineProperty(e, "metaDataTags", {
    enumerable: true,
    get() {
      reads++;
      return {};
    },
  });
  assert.throws(() => validateSnirfSelection({ expected: e }));
  assert.equal(reads, 0);
});
test("scoped manifest exposes only the approved subject and does not read any waveform at readiness", async () => {
  const f = multi(),
    r = await scopeSnirfRecording(await openSnirf(f.backend), selection());
  assert.deepEqual(
    r.manifest.subjects.map((s) => s.path),
    ["/nirs1"],
  );
  assert.ok(Object.hasOwn(r.manifest.datasets, "/formatVersion"));
  assert.ok(Object.hasOwn(r.manifest.datasets, "/nirs1/vendor/custom"));
  assert.equal(
    Object.keys(r.manifest.datasets).some((p) => p.startsWith("/nirs2/")),
    false,
  );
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
test("native methods and arbitrary dataset reads cannot bypass the selected subject or prefix boundary", async () => {
  const f = multi(),
    r = await scopeSnirfRecording(await openSnirf(f.backend), selection());
  const before = f.calls.length;
  for (const call of [
    () => r.readData("/nirs2", "/nirs2/data1"),
    () => r.readData("/nirs1", "/nirs2/data1"),
    () => r.readAux("/nirs2", "/nirs2/aux1"),
    () => r.readStim("/nirs2", "/nirs2/stim1"),
    () => r.readDataset("/nirs2/vendor/custom"),
    () => r.readDataset("/nirs10/vendor/custom"),
    () => r.readDataset("/nirs1/../nirs2/vendor/custom"),
  ])
    await assert.rejects(call(), { code: "ownership" });
  assert.equal(f.calls.length, before);
  assert.equal(r.closed, false);
  assert.equal(await r.readDataset("/formatVersion"), "1.1");
  await r.close();
});
test("wrong native SubjectID/tag or ambiguous selection closes the owned recording before any sensor read", async () => {
  for (const s of [
    { ...selection(), expected: { subjectId: "wrong" } },
    {
      ...selection(),
      expected: { subjectId: "owner-1", metaDataTags: { TimeUnit: "s" } },
    },
    { expected: { subjectId: "owner-1" } },
  ]) {
    const f = multi();
    await assert.rejects(scopeSnirfRecording(await openSnirf(f.backend), s));
    assert.equal(f.closed, 1);
    assert.equal(
      f.calls.filter((c) => c[0] === "read" && c[1].endsWith("/dataTimeSeries"))
        .length,
      0,
    );
  }
});
test("raw and common file blocks preserve matrices,measurement/probe details and independent auxiliary/stimulus clocks", async () => {
  const f = multi(),
    d = createHealthApi({
      head: nirsitSnirfDevice({
        ...selection(),
        batchRows: 2,
        open: async () => openSnirf(f.backend),
      }),
    }).device("head");
  await d.start({});
  const a = await d.getNirs({ start: 1, count: 2 });
  assert.equal(a.status, "ok");
  assert.equal(a.data.nirs, a.raw);
  assert.ok(a.raw.samples.values instanceof Float32Array);
  assert.deepEqual([...a.raw.samples.values], [3, 4, NaN, 6]);
  assert.equal(a.raw.time.unit, "ms");
  assert.deepEqual([...a.raw.time.values], [10, 21]);
  assert.equal(a.raw.measurements[0].raw.moduleIndex, 7);
  assert.deepEqual([...a.raw.probe.wavelengths], [760, 850]);
  const c = d.api.connection(),
    aux = await c.readAux("/nirs1", "/nirs1/aux1", { count: 2 }),
    stim = await c.readStim("/nirs1", "/nirs1/stim1");
  assert.equal(aux.timeOffset, 12345);
  assert.deepEqual([...aux.time.values], [1, 5]);
  assert.equal(stim.timeUnit, "s");
  assert.deepEqual(stim.data.shape, [2, 4]);
  assert.equal(stim.dataLabels[3], "trial");
  assert.deepEqual(
    [...(await c.readDataset("/nirs1/vendor/custom"))],
    [2, 4, 6],
  );
  await d.disconnect();
  assert.equal(f.closed, 1);
});
test("finite range streaming stops at EOF and performs no prefetch or post-EOF sensor polling", async () => {
  const f = multi(),
    d = createHealthApi({
      head: nirsitSnirfDevice({
        ...selection(),
        batchRows: 2,
        open: async () => openSnirf(f.backend),
      }),
    }).device("head");
  await d.start({});
  const sizes = [];
  for await (const r of d.stream("nirs"))
    sizes.push(r.data.nirs.samples.shape[0]);
  assert.deepEqual(sizes, [2, 2, 1]);
  const count = f.calls.length;
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(f.calls.length, count);
  await d.disconnect();
});
test("returned manifest cannot mutate the subject identity or widen the captured native allowlist", async () => {
  const f = multi(),
    r = await scopeSnirfRecording(await openSnirf(f.backend), selection());
  assert.throws(
    () => (r.manifest.subjects[0].metaDataTags.SubjectID = "other"),
  );
  assert.throws(() => r.manifest.subjects[0].data.push("/nirs2/data1"));
  assert.throws(
    () => (r.manifest.datasets["/nirs2/data1/dataTimeSeries"] = {}),
  );
  await assert.rejects(r.readData("/nirs2", "/nirs2/data1"), {
    code: "ownership",
  });
  const b = await r.readData("/nirs1", "/nirs1/data1", { count: 1 });
  assert.equal(b.subject.metaDataTags.SubjectID, "owner-1");
  await r.close();
});
test("unchanged canonical wire retains scoped metadata,Unicode and native typed arrays", async () => {
  const f = multi(),
    r = await scopeSnirfRecording(await openSnirf(f.backend), selection()),
    block = await r.readData("/nirs1", "/nirs1/data1", { count: 3 }),
    copy = decodeHealthWire(
      encodeHealthWire({ data: { nirs: block }, raw: block }),
    );
  assert.ok(copy.raw.samples.values instanceof Float32Array);
  assert.ok(Number.isNaN(copy.raw.samples.values[4]));
  assert.equal(copy.raw.subject.metaDataTags.SubjectID, "owner-1");
  assert.equal((await r.readStim("/nirs1", "/nirs1/stim1")).name, "タスク");
  await r.close();
});
test("invalid owner selection fails construction before the host opener runs", () => {
  let opens = 0;
  assert.throws(() =>
    nirsitSnirfDevice({
      expected: { subjectId: "" },
      open: async () => {
        opens++;
      },
    }),
  );
  assert.equal(opens, 0);
  assert.throws(() =>
    nirsitSnirfDevice({ expected: { subjectId: "x" }, open: undefined }),
  );
});

test("failed ownership cleanup is reported as backend failure rather than silently claiming disposal", async () => {
  const f = multi(),
    r = await openSnirf(f.backend);
  let closes = 0;
  await assert.rejects(
    scopeSnirfRecording(
      {
        ...r,
        close: async () => {
          closes++;
          throw Error("private host details");
        },
      },
      { ...selection(), expected: { subjectId: "wrong" } },
    ),
    (e) => e.code === "backend" && !e.message.includes("private host details"),
  );
  assert.equal(closes, 1);
  await r.close();
});

test("three native landmark rows and reordered labels remain raw rather than becoming inferred fiducials", async () => {
  const f = multi(),
    positions = new Float64Array([1, 2, 3, 4, 5, 6, 7, 8, 9]),
    labels = ["RPA", "NASION", "LPA"];
  f.add("/nirs1/probe/landmarkPos3D", positions, [3, 3]);
  f.add("/nirs1/probe/landmarkLabels", labels);
  const r = await scopeSnirfRecording(await openSnirf(f.backend), selection()),
    b = await r.readData("/nirs1", "/nirs1/data1", { count: 1 });
  assert.deepEqual([...b.probe.landmarkPos3D], [...positions]);
  assert.deepEqual(b.probe.landmarkLabels, labels);
  assert.equal(b.probe.coordinateSystem, "host-origin");
  await r.close();
});

test("contradictory subject-series declarations from a custom opener cannot widen the native scope", async () => {
  const f = multi(),
    r = await openSnirf(f.backend),
    bad = {
      ...r,
      manifest: {
        ...r.manifest,
        subjects: r.manifest.subjects.map((s) => ({
          ...s,
          data: ["/nirs2/data1"],
        })),
      },
    };
  await assert.rejects(scopeSnirfRecording(bad, selection()), {
    code: "ownership",
  });
  assert.equal(f.closed, 1);
});
