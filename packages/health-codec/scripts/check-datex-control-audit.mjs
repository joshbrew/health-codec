import { checkDatexAuditState } from "./datex-audit-state.mjs";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/datex-step3-control-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json"),
  w = b.ge_bedside_work,
  v = a.validation;
assert.equal(a.completedSteps, 2);
assert.equal(a.currentStep, 3);
assert.equal(a.step3CompletedParts, 1);
assert.equal(a.step3TotalParts, 3);
assert.equal(a.controlWireImplemented, true);
assert.equal(a.activeStartupImplemented, false);
assert.equal(a.liveTransportImplemented, false);
assert.equal(a.newRuntimeDependencies, 0);
assert.deepEqual(
  a.step3Parts.map((p) => p.status),
  ["implemented", "in_progress", "queued"],
);
const c = a.contract;
assert.equal(c.nativePhysiologyRecordBytes, 49);
assert.equal(c.nativeWaveformRecordBytes, 72);
assert.equal(c.physiologyBodyBytes, 9);
assert.equal(c.waveformBodyBytes, 32);
assert.equal(c.maxEncodedAllocationBytes, 2984);
assert.equal(c.checksumEscaped, true);
assert.equal(c.codecOpensTransport, false);
assert.equal(c.codecAutomaticWrites, false);
assert.equal(c.stopAcknowledgmentImplemented, false);
assert.equal(c.intervalOrStopPolicyInferred, false);
assert.deepEqual(c.serialSettings, {
  baudRate: 19200,
  dataBits: 8,
  stopBits: 1,
  parity: "even",
  flowControl: "hardware",
});
assert.equal(v.newCoreTests, 14);
assert.equal(v.totalFocusedTests, 79);
assert.equal(v.coreTests, 75);
assert.equal(v.nodeTests, 4);
assert.equal(v.strictPublicCoreAndNodeHints, true);
assert.equal(v.simulatedWebSerialUartAndExplicitWrite, true);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
const r = v.independentEncoding;
assert.equal(r.physiologyRequests, 65536);
assert.equal(r.waveformRequests, 6912);
assert.equal(r.distinctChecksums, 256);
assert.equal(r.recordAndWireBytes, 7639112);
assert.equal(
  r.sha256,
  "63ac78f77b36e5ecbd0aba1e91d863a11aee3bfb9e0eb752caecce4a17ae9457",
);
assert.equal(r.referenceRuntimeExecuted, false);
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
assert.equal(v.actualBrowserWorker.signedInterval, true);
const i = v.isolatedCoreInstall;
assert.equal(i.offlineTarballInstall, "passed");
assert.deepEqual(i.installedPackages, ["health-codec"]);
assert.equal(i.optionalBackendsInstalled, false);
assert.equal(i.workspaceLinks, false);
for (const k of [
  "nativeRequestCodecs",
  "canonicalSerialFraming",
  "signedInterval",
  "nativeWaveStopWord",
  "immutableUartSettings",
])
  assert.equal(i.proof[k], true, k);
if (w.activeStartupImplemented)
  assert.equal(
    w.controlAudit,
    "packages/health-codec/evidence/audits/datex-step3-control-audit.json",
  );
else {
  assert.equal(w.scope, a.scope);
  assert.deepEqual(w.validation, v);
}
await checkDatexAuditState(b, w, read);
for (const p of a.implementationRefs) await stat(new URL(p, root));
const pkg = await read("package.json", core);
for (const f of ["docs/clinical/DATEX-CONTROL.md", "evidence/audits/datex-step3-control-audit.json"])
  assert.ok(pkg.files.includes(f));
assert.deepEqual(pkg.dependencies ?? {}, {});
console.log(
  JSON.stringify({
    priority: 9,
    activeFamily: "GE / Datex",
    historicalIncrement: "2/3",
    step3Parts: "1/3",
    requestWire: "implemented",
    next: "active request/stop coordinator",
    focusedChecks: 79,
    independentRequests: 72448,
    mirrors: 4,
    activeStartup: false,
    physicalHardware: false,
    optionalBackends: 0,
  }),
);
