import { checkDatexAuditState } from "./datex-audit-state.mjs";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/intellivue-step2-active-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json"),
  w = b.bedside_monitor_work,
  v = a.validation;
assert.equal(a.completedSteps, 2);
assert.equal(a.currentStep, 3);
assert.equal(a.liveTransportImplemented, true);
assert.equal(a.step2ActiveImplemented, true);
assert.equal(a.newCoreImports, 0);
assert.equal(a.newNodeImports, 1);
assert.equal(a.newRuntimeDependencies, 0);
assert.deepEqual(
  a.step2Parts.map((p) => p.status),
  ["implemented", "implemented", "implemented"],
);
assert.equal(v.newCoreTests, 22);
assert.equal(v.newNodeHttpTests, 6);
assert.equal(v.relatedCoreTests, 80);
assert.equal(v.relatedNodeTests, 11);
assert.equal(v.totalFocusedTests, 119);
assert.equal(v.actualIpv4AndIpv6, true);
assert.equal(v.long150SecondCadenceVirtualTime, true);
assert.equal(v.physicalHardware, false);
for (const key of [
  "actualModuleWorker",
  "acquisitionWorkerHttp",
  "activeUdp",
  "hostPinnedSource",
  "negotiatedProfile",
  "nativeNumeric",
  "rawTypedBytes",
  "wireOrder",
])
  assert.equal(v.actualBrowserWorker[key], true, key);
const installed = v.isolatedCoreNodeInstall;
assert.equal(installed.offlineTarballInstall, "passed");
assert.deepEqual(installed.installedPackages, [
  "health-codec",
  "health-codec-node",
]);
assert.equal(installed.optionalBackendsInstalled, false);
assert.equal(installed.workspaceLinks, false);
for (const key of [
  "actualUdp",
  "fixedSourcePort",
  "hostPinnedPeerAndOwner",
  "nativeTypedBytes",
  "confirmedMds",
  "confirmedRelease",
  "noImplicitPollOnSetup",
  "longOperationBudget",
])
  assert.equal(installed.proof[key], true, key);
assert.equal(w.completedSteps, w.selectedBaselineComplete ? 3 : 2);
assert.equal(w.currentStep, 3);
assert.equal(w.liveTransportImplemented, true);
assert.equal(w.commonDeviceImplemented, true);
if (!w.selectedBaselineComplete) assert.equal(w.scope, a.scope);
else
  assert.equal(
    w.activeAudit,
    "packages/health-codec/evidence/audits/intellivue-step2-active-audit.json",
  );
if (!w.selectedBaselineComplete) assert.deepEqual(w.validation, v);
assert.deepEqual(w.step2Parts, a.step2Parts);
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + name + ".json")).bedside_monitor_work,
    w,
  );
const t = b.priority_plan.priorities
  .find((p) => p.number === 9)
  .targets.find((t) => t.id === "bedside-monitors");
assert.ok(['in_progress','partial_gated'].includes(t.status));
assert.deepEqual(
  t.increments.map((p) => p.status),
  [
    "implemented",
    "implemented",
    w.selectedBaselineComplete ? "implemented" : "in_progress",
  ],
);
if (!w.selectedBaselineComplete) assert.deepEqual(t.remaining, a.remaining);
if (b.ge_bedside_work) await checkDatexAuditState(b, b.ge_bedside_work, read);
else assert.ok(t.other_model_audits.every((m) => m.status === "queued"));
for (const p of a.implementationRefs) await stat(new URL(p, root));
for (const f of ["docs/clinical/INTELLIVUE-ACTIVE.md", "evidence/audits/intellivue-step2-active-audit.json"])
  assert.ok((await read("package.json", core)).files.includes(f));
const node = await read("packages/health-codec-node/package.json");
assert.ok(node.exports["./intellivue"]);
assert.deepEqual(node.dependencies ?? {}, {});
console.log(
  JSON.stringify({
    priority: 9,
    selectedIntellivue: "historical step2 proof",
    fixedPeerUdp: true,
    focusedChecks: 119,
    newChecks: 28,
    otherModelAuditsQueued: t.other_model_audits.filter(
      (m) => m.status === "queued",
    ).length,
    mirrors: 4,
    optionalBackends: 0,
    physicalHardware: false,
  }),
);
