import { assertPriorityReached } from './assert-priority-reached.mjs';
import { checkDatexAuditState } from "./datex-audit-state.mjs";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/intellivue-final-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json"),
  w = b.bedside_monitor_work,
  v = a.validation;
assert.equal(a.status, "implemented");
assert.equal(a.selectedBaselineComplete, true);
assert.equal(a.wholeBedsideGroupComplete, false);
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
assert.equal(a.newCoreImports, 0);
assert.equal(a.newNodeImports, 0);
assert.equal(a.newRuntimeDependencies, 0);
assert.equal(v.newCoreTests + v.relatedCoreTests, v.coreTests);
assert.equal(v.newNodeServerTests + v.relatedNodeServerTests, v.nodeTests);
assert.equal(v.coreTests + v.nodeTests, 150);
assert.equal(v.totalFocusedTests, 150);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.sustainedVirtualTime.observationFrames, 131076);
assert.equal(v.sustainedVirtualTime.distinctAvailableInvokeIds, 65535);
assert.equal(v.sustainedVirtualTime.periodicSequenceWrap, true);
assert.equal(v.sustainedVirtualTime.oneReader, true);
for (const key of [
  "lateReplyWindow",
  "negotiatedErrorEnvelope",
  "minimum10000msAssociationTimeout",
  "nondefault3100msRelease",
  "cleanupBudgetAndForcedReceipts",
  "failedDisconnectQuarantine",
  "strictCoreAndNodeHints",
  "actualIpv4AndIpv6",
])
  assert.equal(v[key], true, key);
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
assert.equal(v.actualBrowserWorker.activeUdp, true);
const i = v.isolatedCoreNodeInstall;
assert.equal(i.offlineTarballInstall, "passed");
assert.deepEqual(i.installedPackages, ["health-codec", "health-codec-node"]);
assert.equal(i.optionalBackendsInstalled, false);
assert.equal(i.workspaceLinks, false);
for (const key of [
  "actualUdp",
  "fixedSourcePort",
  "hostPinnedPeerAndOwner",
  "nativeTypedBytes",
  "confirmedMds",
  "confirmedRelease",
  "noImplicitPollOnSetup",
  "longOperationBudget",
  "delayedRelease3100ms",
  "hostCleanupBudget7000ms",
  "forcedCleanupPropagated",
])
  assert.equal(i.proof[key], true, key);
assert.equal(a.contract.nativeAcquisitionStopped, false);
assert.equal(a.contract.backgroundPolling, false);
assert.deepEqual(a.contract.cleanupTimeoutMs, {
  default: 3000,
  min: 100,
  max: 60000,
});
assert.equal(a.contract.persistentResourceLock, false);
assert.equal(w.completedSteps, 3);
assert.equal(w.selectedBaselineComplete, true);
assert.equal(w.currentStep, 3);
assert.equal(w.scope, a.scope);
assert.deepEqual(w.validation, v);
assert.equal(w.audit, "packages/health-codec/evidence/audits/intellivue-final-audit.json");
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + name + ".json")).bedside_monitor_work,
    w,
  );
assertPriorityReached(b.priority_plan, 9);
const t = b.priority_plan.priorities
  .find((p) => p.number === 9)
  .targets.find((t) => t.id === "bedside-monitors");
assert.ok(['in_progress','partial_gated'].includes(t.status));
assert.equal(t.selected_baseline_complete, true);
assert.deepEqual(
  t.increments.map((i) => i.status),
  ["implemented", "implemented", "implemented"],
);
if (!b.ge_bedside_work) assert.deepEqual(t.remaining, a.remaining);

assert.equal(t.other_model_audits.length, 3);
if (b.ge_bedside_work) await checkDatexAuditState(b, b.ge_bedside_work, read);
else assert.ok(t.other_model_audits.every((m) => m.status === "queued"));
for (const p of a.implementationRefs) await stat(new URL(p, root));
for (const f of ["docs/clinical/INTELLIVUE-AUDIT.md", "evidence/audits/intellivue-final-audit.json"])
  assert.ok((await read("package.json", core)).files.includes(f));
console.log(
  JSON.stringify({
    priority: 9,
    selectedIntellivue: "3/3 complete",
    wholeBedsideGroup: t.status,
    focusedTests: 150,
    finalNewTests: 11,
    next:
      t.remaining[0] ??
      b.ge_bedside_work?.next ??
      "GE exact bedside model/source audit",
    physicalHardware: false,
    optionalBackends: 0,
  }),
);
