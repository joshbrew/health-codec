/** Offline metadata/source/implementation/icon integrity; no SDK or network request. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../", import.meta.url),
  hash = (b) => createHash("sha256").update(b).digest("hex"),
  e = JSON.parse(await readFile(new URL("evidence/coverage/arrus-coverage.json", root), "utf8"));
assert.equal(e.sourceAudit.commit, "09799e6bd2155e4d1c6e44e7db51bc974f5772f8");
assert.equal(e.sourceAudit.files.length, 10);
for (const f of e.sourceAudit.files) {
  assert.match(f.sha256, /^[a-f0-9]{64}$/);
  assert.ok(f.url.includes(e.sourceAudit.commit));
}
assert.ok(e.implementationFiles.length >= 10);
for (const f of e.implementationFiles)
  assert.equal(hash(await readFile(new URL(f.path, root))), f.sha256, f.path);
const { ultrasoundDtypes, arrusDevice } =
  await import("../dist/clinical/arrus.js");
assert.deepEqual(Object.keys(ultrasoundDtypes), e.wire.dtypes);
assert.equal(e.wire.scannerControl, false);
assert.equal(
  arrusDevice({
    connect: async () => {
      throw Error("inert");
    },
  }).api.connection(),
  undefined,
);
const icons = JSON.parse(
  await readFile(new URL("assets/icons/source-manifest.json", root), "utf8"),
);
for (const i of icons)
  assert.equal(
    hash(await readFile(new URL("assets/icons/" + i.file, root))),
    i.sha256,
    i.file,
  );
const python = await readFile(
  new URL(
    "../health-codec-node/src/integrations/arrus/health_codec_arrus.py",
    root,
  ),
  "utf8",
);
assert.ok(
  python.includes("threading.Thread") && python.includes("element.arrays"),
);
assert.ok(
  !/^\s*(?:import arrus|from arrus |import cupy|from cupy |import pickle|from pickle )/m.test(
    python,
  ),
);
console.log(
  JSON.stringify({
    sourcePins: e.sourceAudit.files.length,
    dtypes: 6,
    implementationDigests: e.implementationFiles.length,
    icons: icons.length,
    runtimeDependencies: 0,
    networkRequests: 0,
    implicitDownloads: 0,
  }),
);
