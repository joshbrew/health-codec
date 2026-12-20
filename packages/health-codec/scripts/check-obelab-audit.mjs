/** Reference/profile evidence only;source documents and external examples are never executed or packaged. */
import assert from "node:assert/strict";
import { assertPriorityReached } from "./assert-priority-reached.mjs";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { nirsitLiteChannel, nirsitConfig } from "../dist/local/obelab.js";
const core = new URL("../", import.meta.url),
  workspace = new URL("../../", core),
  read = async (base, p) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const audit = await read(core, "evidence/audits/obelab-step1-audit.json"),
  pkg = await read(core, "package.json"),
  manifest = await read(core, "src/integrations/obelab/integration.json"),
  catalog = await read(core, "integration-catalog.json"),
  np = await read(new URL("../health-codec-node/", core), "package.json");
assert.equal(audit.completedSteps, 1);
assert.equal(audit.totalSteps, 3);
assert.equal(audit.validation.newCoreChecks, 11);
assert.equal(audit.validation.sharedNirsRegressionChecks, 16);
assert.equal(audit.validation.actualLslChecks, 2);
assert.equal(audit.validation.actualLslSkipped, 0);
assert.equal(audit.validation.totalFocusedChecks, 30);
assert.equal(audit.validation.actualBrowserEngine, false);
assert.equal(audit.validation.vendorRuntimeLoaded, false);
assert.equal(audit.sources.length, 4);
assert.ok(
  pkg.exports["./local/obelab"].types && pkg.exports["./local/obelab"].import,
);
assert.ok(np.exports["./obelab"].types && np.exports["./obelab"].import);
assert.equal(Object.keys(pkg.dependencies ?? {}).length, 0);
assert.deepEqual(manifest.routes[0].entrypoints, audit.publicEntries);
assert.deepEqual(
  catalog.integrations.find((i) => i.id === "obelab").routes[0].entrypoints,
  audit.publicEntries,
);
const pairs = [
  [1, 1],
  [1, 2],
  [2, 2],
  [1, 5],
  [2, 5],
  [2, 7],
  [3, 5],
  [3, 7],
  [4, 7],
  [3, 9],
  [4, 9],
  [4, 12],
  [5, 9],
  [5, 12],
  [5, 13],
  [1, 3],
  [1, 4],
  [1, 6],
  [5, 11],
  [5, 10],
  [5, 8],
];
for (let i = 0; i < 21; i++)
  for (const model of audit.channelReference.models) {
    const r = nirsitLiteChannel(model, i + 1);
    assert.deepEqual([r.sourceIndex, r.detectorIndex], pairs[i]);
    assert.ok(Object.isFrozen(r));
    if (i < 15) assert.equal(r.separationMm, model.endsWith("kids") ? 25 : 30);
  }
for (const c of [17, 18, 20, 21])
  assert.equal(nirsitLiteChannel("nirsit-lite-kids", c).separationMm, null);
for (const c of [18, 21])
  assert.throws(() =>
    nirsitConfig({
      uid: "observed",
      model: "nirsit-lite-adult",
      channels: [
        {
          key: "channel:0",
          unit: "counts",
          quantity: "intensity",
          physicalChannel: c,
        },
      ],
    }),
  );
const installed = audit.installedPackageProof;
assert.equal(installed.offlineTarballInstall, "passed");
assert.deepEqual(installed.installedPackages, [
  "health-codec",
  "health-codec-node",
]);
assert.equal(installed.optionalBackendsInstalled, false);
assert.equal(installed.workspaceLinks, false);
assert.equal(installed.proof.nodeImportAndConstructionWithoutPeers, true);
assert.equal(installed.proof.nativeBackendLoaded, false);
assert.equal(installed.proof.cleanClose, true);
for (const p of audit.implementationRefs)
  assert.ok((await stat(new URL(p, workspace))).isFile(), p);
for (const p of ["docs/optical/OBELAB.md", "evidence/audits/obelab-step1-audit.json"])
  assert.ok(pkg.files.includes(p));
let hashed = 0;
if (process.argv.includes("--sources")) {
  const folder = process.argv[process.argv.indexOf("--sources") + 1];
  assert.ok(folder);
  for (const s of audit.sources) {
    assert.ok(!s.file.includes(".."));
    const bytes = await readFile(resolve(folder, s.file));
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
    work = docs[0].obelab_direct_work;
  assert.ok(work.completedSteps >= 1);
  assert.equal(work.totalSteps, 3);
  assert.equal(
    work.status,
    work.completedSteps === 3 ? "partial_gated" : "in_progress",
  );
  const current =
    work.completedSteps === 1
      ? audit
      : await read(
          core,
          work.completedSteps === 3
            ? "evidence/audits/obelab-final-audit.json"
            : "evidence/audits/obelab-step2-audit.json",
        );
  assert.deepEqual(work.validation, current.validation);
  assert.deepEqual(work.installedPackageProof, current.installedPackageProof);
  for (const d of docs) assert.deepEqual(d.obelab_direct_work, work);
  const plan = docs[0].priority_plan;
  assertPriorityReached(plan, 7);
  if (work.completedSteps < 3) assert.equal(plan.active_target, "obelab");
  assert.equal(
    plan.priorities
      .find((p) => p.number === 7)
      .targets.find((t) => t.id === "obelab").increments[0].status,
    "implemented",
  );
  mirrors = docs.length;
}
console.log(
  JSON.stringify({
    selectedStep: "1/3",
    referenceRows: 21,
    referenceModels: 2,
    hashedSources: hashed,
    workStateMirrors: mirrors,
    focusedChecks: 30,
    actualNativeLsl: true,
    actualBrowserEngine: false,
    physicalHardware: false,
    vendorCodeExecuted: false,
  }),
);
