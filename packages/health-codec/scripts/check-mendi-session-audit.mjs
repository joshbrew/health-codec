import assert from "node:assert/strict";
import { assertPriorityReached } from "./assert-priority-reached.mjs";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import {
  mendiDevice,
  encodeMendiCommand,
  decodeMendiMessage,
} from "../dist/local/mendi.js";
const core = new URL("../", import.meta.url),
  workspace = new URL("../../", core),
  read = async (base, p) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read(core, "evidence/audits/mendi-step2-audit.json"),
  first = await read(core, "evidence/audits/mendi-step1-audit.json"),
  pkg = await read(core, "package.json"),
  m = await read(core, "src/integrations/mendi/integration.json"),
  catalog = await read(core, "integration-catalog.json");
assert.equal(a.completedSteps, 2);
assert.equal(a.totalSteps, 3);
assert.equal(a.adapterImplemented, true);
assert.deepEqual(a.sources, first.sources);
assert.deepEqual(
  a.historicalEvidence.step1InstalledPackageProof,
  first.installedPackageProof,
);
assert.deepEqual(
  a.historicalEvidence.step1ReferenceProof,
  first.referenceProof,
);
assert.equal(a.validation.coreCodecChecks, 24);
assert.equal(a.validation.newSessionChecks, 23);
assert.equal(a.validation.sharedGattRegressionChecks, 18);
assert.equal(
  a.validation.coreCodecChecks +
    a.validation.newSessionChecks +
    a.validation.sharedGattRegressionChecks +
    a.validation.actualBrowserWorkerProofs +
    a.validation.authenticatedWorkerHttpProofs +
    a.validation.offlineTarballChecks,
  68,
);
assert.equal(a.validation.totalFocusedChecksThisIncrement, 68);
assert.equal(a.validation.strictCoreAndNodeHints, true);
assert.equal(a.validation.physicalHardware, false);
assert.equal(a.validation.optionalBackendsInstalled, 0);
assert.equal(a.browserProof.actualModuleWorker, true);
assert.equal(a.browserProof.syntheticSelectedGatt, true);
assert.equal(a.browserProof.deviceStateConfirmed, false);
assert.equal(a.browserProof.linkClosed, true);
assert.deepEqual(a.browserProof.opticalWords, [true, false, true, false]);
assert.equal(a.httpProof.authenticatedWorkerHttp, true);
assert.equal(a.httpProof.unregisteredControlForbidden, true);
assert.equal(a.httpProof.hostSetupAndOwnerPinned, true);
assert.equal(a.httpProof.cleanHostClose, true);
const proof = a.installedPackageProof;
assert.equal(proof.offlineTarballInstall, "passed");
assert.deepEqual(proof.installedPackages, [
  "health-codec",
  "health-codec-node",
]);
assert.equal(proof.optionalBackendsInstalled, false);
assert.equal(proof.workspaceLinks, false);
assert.equal(proof.proof.installedCommonAndNativeSession, true);
assert.equal(proof.proof.authenticatedWorkerHttp, true);
assert.equal(proof.proof.physicalHardware, false);
assert.equal(a.contract.physicalAcquisitionStopAcknowledged, false);
assert.equal(a.contract.defaultOutstandingReadings, 4);
assert.equal(a.contract.defaultMaxWriteBytes, 20);
assert.equal(
  decodeMendiMessage(
    "sensor",
    encodeMendiCommand("sensor", { read: false, address: 0, data: 0 }),
  ).value.read,
  false,
);
assert.equal(typeof mendiDevice, "function");
assert.ok(
  m.routes.some(
    (r) =>
      r.kind === "bluetooth" &&
      r.entrypoints.includes("health-codec/local/mendi"),
  ),
);
assert.ok(m.commonHandles.some((h) => h.name === "mendiDevice"));
assert.deepEqual(
  catalog.integrations.find((i) => i.id === "mendi").routes,
  m.routes.map(({ kind, status, entrypoints }) => ({
    kind,
    status,
    entrypoints,
  })),
);
for (const p of ["docs/optical/MENDI-BLE.md", "evidence/audits/mendi-step2-audit.json"])
  assert.ok(pkg.files.includes(p));
for (const p of a.implementationRefs)
  assert.ok((await stat(new URL(p, workspace))).isFile(), p);
let hashed = 0;
if (process.argv.includes("--sources")) {
  const folder = process.argv[process.argv.indexOf("--sources") + 1];
  assert.ok(folder);
  for (const s of a.sources) {
    assert.ok(!s.file.includes(".."));
    const b = await readFile(resolve(folder, s.file));
    assert.equal(b.length, s.bytes);
    assert.equal(createHash("sha256").update(b).digest("hex"), s.sha256);
    assert.equal(s.executed, false);
    assert.equal(s.packaged, false);
    hashed++;
  }
}
let mirrors = 0;
if (process.argv.includes("--work-state")) {
  const docs = await Promise.all(
      [
        "health-codec-integration-backlog",
        "device-coverage-inventory",
        "device-api-progress",
        "health-codec-typed-unified-progress",
      ].map((p) => read(workspace, "docs/" + p + ".json")),
    ),
    w = docs[0].mendi_direct_work;
  assert.ok(w.completedSteps >= 2);
  assert.equal(w.totalSteps, 3);
  const current = await read(workspace, w.audit);
  assert.deepEqual(w.validation, current.validation);
  assert.deepEqual(w.installedPackageProof, current.installedPackageProof);
  for (const d of docs) assert.deepEqual(d.mendi_direct_work, w);
  const plan = docs[0].priority_plan;
  assertPriorityReached(plan, 7);
  assert.equal(
    plan.priorities
      .find((p) => p.number === 7)
      .targets.find((t) => t.id === "mendi").increments[1].status,
    "implemented",
  );
  mirrors = docs.length;
}
console.log(
  JSON.stringify({
    selectedSteps: "2/3",
    focusedChecks: 68,
    hashedSources: hashed,
    workStateMirrors: mirrors,
    physicalHardware: false,
    backendsInstalled: 0,
  }),
);
