import assert from "node:assert/strict";
import { resolve } from "node:path";
import { createHealthApi } from "health-codec/api";
import { openSnirf } from "health-codec/files/snirf";
import { nirsitSnirfDevice } from "health-codec/files/obelab";
import { nirsitSnirfDevice as nativeNirsit } from "health-codec-node/obelab/snirf";
import { fixture } from "./snirf-source.mjs";
const f = fixture(),
  inert = nativeNirsit({
    path: resolve("not-opened.snirf"),
    expected: { subjectId: "one" },
  });
assert.equal(inert.transport, "file");
const d = createHealthApi({
  head: nirsitSnirfDevice({
    expected: { subjectId: "one", metaDataTags: { TimeUnit: "ms" } },
    batchRows: 2,
    open: async () => openSnirf(f.backend),
  }),
}).device("head");
try {
  assert.equal(f.calls.length, 0);
  await d.start({});
  const r = await d.getNirs({ start: 1, count: 2 });
  assert.equal(r.status, "ok");
  assert.equal(r.raw, r.data.nirs);
  assert.deepEqual([...r.raw.samples.values], [3, 4, NaN, 6]);
  assert.equal(r.raw.time.unit, "ms");
  assert.deepEqual(r.raw.samples.shape, [2, 2]);
  await assert.rejects(
    d.api.connection().readDataset("/nirs2/data1/dataTimeSeries"),
    { code: "ownership" },
  );
  await d.disconnect();
  assert.equal(f.closed, 1);
  console.log(
    JSON.stringify({
      coreScopedRecording: true,
      nodeImportAndConstructionWithoutHdf5Peer: true,
      actualHdf5BackendLoaded: false,
      canonicalRawMatrices: true,
      exactNativeSubjectPin: true,
      otherSubjectDenied: true,
      originalNativeTimeUnits: true,
      cleanClose: true,
      optionalPackagesInstalled: 0,
      physicalHardware: false,
      vendorRecording: false,
    }),
  );
} finally {
  await d.disconnect();
}
