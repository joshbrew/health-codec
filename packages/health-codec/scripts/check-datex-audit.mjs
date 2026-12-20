import { checkDatexAuditState } from "./datex-audit-state.mjs";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/datex-step1-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json"),
  w = b.ge_bedside_work,
  v = a.validation;
assert.equal(a.selectedProfile, "ge-datex");
assert.equal(a.completedSteps, 1);
assert.equal(a.currentStep, 2);
assert.equal(a.totalSteps, 3);
assert.equal(a.contract.transportStartup, false);
assert.equal(a.contract.automaticWrites, false);
assert.equal(a.contract.manufacturerRecordSpecificationRead, false);
assert.equal(a.contract.waveIdentifiers, 26);
assert.equal(a.newRuntimeDependencies, 0);
assert.equal(v.focusedTests, 15);
assert.equal(v.reference.independentRecords, 256);
assert.equal(v.reference.signedWords, 65536);
assert.equal(v.reference.checksumOctets, 256);
assert.equal(
  v.reference.sha256,
  "7040f9de0eca95f0702f43d8e4f85336044ed42ced9c92fe39c74aed53fd2ba8",
);
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
assert.equal(v.actualBrowserWorker.splitEscapes, true);
assert.equal(v.strictPublicTypes, true);
assert.equal(v.physicalHardware, false);
assert.equal(v.isolatedCoreInstall.offlineTarballInstall, "passed");
assert.deepEqual(v.isolatedCoreInstall.installedPackages, ["health-codec"]);
assert.equal(v.isolatedCoreInstall.optionalBackendsInstalled, false);
assert.equal(v.isolatedCoreInstall.workspaceLinks, false);
assert.equal(v.isolatedCoreInstall.proof.serialFraming, true);
assert.equal(a.sourceFindings.geBedMessageParameterFieldBytes, 68);
assert.equal(a.sourceFindings.geBedMessageReferenceGuardBytes, 67);
assert.equal(a.sourceFindings.datexReferenceWriterChecksumConflict, true);
assert.ok(
  a.sources
    .filter((s) => s.commit)
    .every(
      (s) =>
        /^[a-f0-9]{40}$/.test(s.commit) &&
        /^[a-f0-9]{64}$/.test(s.reviewedTextSha256),
    ),
);
if (w.step2Implemented)
  assert.equal(w.step1Audit, "packages/health-codec/evidence/audits/datex-step1-audit.json");
else {
  assert.equal(w.scope, a.scope);
  assert.deepEqual(w.validation, v);
}
await checkDatexAuditState(b, w, read);
for (const p of a.implementationRefs) await stat(new URL(p, root));
const pkg = await read("package.json", core);
assert.ok(pkg.exports["./clinical/datex"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
for (const f of ["docs/clinical/DATEX.md", "evidence/audits/datex-step1-audit.json"])
  assert.ok(pkg.files.includes(f));
console.log(
  JSON.stringify({
    priority: 9,
    activeFamily: "GE / Datex",
    historicalFoundation: "1/3",
    focusedChecks: 15,
    independentSignedWords: 65536,
    otherFamilyAuditsQueued: 2,
    mirrors: 4,
    liveTransport: false,
    physicalHardware: false,
    optionalBackends: 0,
  }),
);
