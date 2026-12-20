import assert from "node:assert/strict";
import { assertPriorityReached } from "./assert-priority-reached.mjs";
import { readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
const core = new URL("../", import.meta.url),
  workspace = new URL("../../", core),
  read = async (base, p) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read(core, "evidence/audits/obelab-step2-audit.json"),
  first = await read(core, "evidence/audits/obelab-step1-audit.json"),
  pkg = await read(core, "package.json"),
  np = await read(new URL("../health-codec-node/", core), "package.json"),
  m = await read(core, "src/integrations/obelab/integration.json"),
  catalog = await read(core, "integration-catalog.json");
assert.equal(a.completedSteps, 2);
assert.equal(a.totalSteps, 3);
assert.equal(a.sources.length, 5);
assert.deepEqual(a.sources.slice(0, 4), first.sources);
assert.equal(a.validation.newCoreChecks, 12);
assert.equal(a.validation.sharedCoreSnirfChecks, 17);
assert.equal(a.validation.newNodeChecks, 7);
assert.equal(a.validation.sharedNodeSnirfChecks, 10);
assert.equal(a.validation.offlineTarballChecks, 1);
assert.equal(a.validation.totalFocusedChecksThisIncrement, 47);
assert.equal(a.validation.scopedNativeApi, true);
assert.equal(a.validation.physicalHardware, false);
assert.equal(a.validation.vendorRecording, false);
assert.deepEqual(
  a.historicalEvidence.installedPackageProof,
  first.installedPackageProof,
);
const entries = [
  [pkg, "./files/obelab", core],
  [np, "./obelab/snirf", "packages/health-codec-node/"],
];
for (const [p, key, base] of entries) {
  assert.ok(p.exports[key]?.types && p.exports[key]?.import);
  for (const file of Object.values(p.exports[key]))
    await stat(new URL(base + file.replace(/^\.\//, ""), workspace));
}
assert.ok(
  m.routes.some(
    (r) =>
      r.kind === "file" &&
      JSON.stringify(r.entrypoints) === JSON.stringify(a.publicEntries),
  ),
);
assert.ok(
  catalog.integrations
    .find((i) => i.id === "obelab")
    .routes.some(
      (r) =>
        r.kind === "file" &&
        JSON.stringify(r.entrypoints) === JSON.stringify(a.publicEntries),
    ),
);
assert.equal(Object.keys(pkg.dependencies ?? {}).length, 0);
for (const f of a.implementationRefs)
  assert.ok((await stat(new URL(f, workspace))).isFile(), f);
for (const f of ["docs/optical/OBELAB-SNIRF.md", "evidence/audits/obelab-step2-audit.json"])
  assert.ok(pkg.files.includes(f));
const proof = a.installedPackageProof;
assert.equal(proof.offlineTarballInstall, "passed");
assert.deepEqual(proof.installedPackages, [
  "health-codec",
  "health-codec-node",
]);
assert.equal(proof.optionalBackendsInstalled, false);
assert.equal(proof.workspaceLinks, false);
assert.equal(proof.proof.nodeImportAndConstructionWithoutHdf5Peer, true);
assert.equal(proof.proof.actualHdf5BackendLoaded, false);
assert.equal(proof.proof.otherSubjectDenied, true);
assert.equal(proof.proof.cleanClose, true);
let hashed = 0;
if (process.argv.includes("--sources")) {
  const path = process.argv[process.argv.indexOf("--sources") + 1];
  assert.ok(path);
  for (const s of a.sources) {
    assert.ok(!s.file.includes(".."));
    const bytes = await readFile(resolve(path, s.file));
    assert.equal(bytes.length, s.bytes);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), s.sha256);
    assert.equal(s.executed, false);
    assert.equal(s.packaged, false);
    hashed++;
  }
}
let mirrors = 0;
if (process.argv.includes("--work-state")) {
  const paths = [
      "docs/health-codec-integration-backlog.json",
      "docs/device-coverage-inventory.json",
      "docs/device-api-progress.json",
      "docs/health-codec-typed-unified-progress.json",
    ],
    docs = await Promise.all(paths.map((p) => read(workspace, p))),
    w = docs[0].obelab_direct_work;
  assert.ok(w.completedSteps >= 2);
  assert.equal(w.totalSteps, 3);
  assert.equal(
    w.status,
    w.completedSteps === 3 ? "partial_gated" : "in_progress",
  );
  const current =
    w.completedSteps === 3 ? await read(core, "evidence/audits/obelab-final-audit.json") : a;
  assert.deepEqual(w.validation, current.validation);
  assert.deepEqual(w.installedPackageProof, current.installedPackageProof);
  for (const d of docs) assert.deepEqual(d.obelab_direct_work, w);
  const plan = docs[0].priority_plan;
  assertPriorityReached(plan, 7);
  if (w.completedSteps < 3) assert.equal(plan.active_target, "obelab");
  assert.equal(
    plan.priorities
      .find((p) => p.number === 7)
      .targets.find((t) => t.id === "obelab").increments[1].status,
    "implemented",
  );
  mirrors = docs.length;
}
console.log(
  JSON.stringify({
    selectedStep: "2/3",
    focusedChecks: 47,
    hashedSources: hashed,
    workStateMirrors: mirrors,
    canonicalSnirfOnly: true,
    scopedNativeApi: true,
    actualHdf5Workers: true,
    optionalBackendInstalledByOfflineProof: false,
    physicalHardware: false,
    vendorRecording: false,
  }),
);
