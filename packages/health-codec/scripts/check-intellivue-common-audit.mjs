import assert from "node:assert/strict";
import { assertPriorityReached } from "./assert-priority-reached.mjs";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/intellivue-step2-common-audit.json", core),
  v = a.validation;
assert.equal(a.completedSteps, 1);
assert.equal(a.currentStep, 2);
assert.equal(a.step2CommonImplemented, true);
assert.equal(a.commonDeviceImplemented, true);
assert.equal(a.liveTransportImplemented, false);
assert.equal(a.newImports, 0);
assert.equal(a.newRuntimeDependencies, 0);
assert.equal(a.implicitDownloads, 0);
assert.deepEqual(
  a.step2Parts.map((p) => p.status),
  ["implemented", "implemented", "in_progress"],
);
assert.equal(
  v.newCoreTests + v.newWorkerHttpTests + v.relatedCodecMetadataTests,
  46,
);
assert.equal(v.totalFocusedTests, 46);
assert.equal(v.strictCoreAndNodeHints, true);
assert.equal(v.canonicalDatagramLeaseCrossIntegration, true);
assert.equal(v.concreteNativeHints, true);
assert.equal(v.sourceContextProgressAndItemBudgetFenced, true);
assert.equal(v.liveMonitor, false);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
for (const k of [
  "actualModuleWorker",
  "acquisitionWorkerHttp",
  "profileNoPull",
  "sourcePinned",
  "typedNativeValues",
  "nativeUnits",
  "qualityPreserved",
  "rawBytes",
  "oneCursor",
  "exactAlarmText",
  "hostReceipt",
  "syntheticAuthorizedFeed",
])
  assert.equal(v.actualBrowserWorkerHttp[k], true, k);
assert.equal(v.isolatedCoreNodeInstall.offlineTarballInstall, "passed");
assert.equal(v.isolatedCoreNodeInstall.workspaceLinks, false);
assert.equal(v.isolatedCoreNodeInstall.optionalBackendsInstalled, false);
assert.deepEqual(v.isolatedCoreNodeInstall.installedPackages, [
  "health-codec",
  "health-codec-node",
]);
for (const k of [
  "authenticatedWorkerHttp",
  "hostConfiguredSource",
  "profileNoPull",
  "typedNativeNumeric",
  "nativeAlarmText",
  "exactRawBytes",
  "hostReceiptPreserved",
  "oneCursor",
  "ungrantedPollRejected",
  "reopen",
  "syntheticAuthorizedFeed",
])
  assert.equal(v.isolatedCoreNodeInstall.proof[k], true, k);
assert.equal(a.contract.mode, "passive-authorized-packets");
assert.equal(a.contract.nativeSurface, ".api");
assert.equal(a.contract.profileReadsPackets, false);
assert.equal(a.contract.calibrationApplied, false);
assert.equal(a.contract.commandsIssued, false);
assert.equal(a.contract.nativeAcquisitionStopped, false);
assert.equal(a.contract.canonicalDatagramOwner, true);
assert.equal(a.contract.prefetch, false);
const b = await read("docs/health-codec-integration-backlog.json"),
  w = b.bedside_monitor_work;
assert.equal(
  w.completedSteps,
  w.selectedBaselineComplete ? 3 : w.liveTransportImplemented ? 2 : 1,
);
assert.equal(w.currentStep, w.liveTransportImplemented ? 3 : 2);
assert.equal(w.commonDeviceImplemented, true);
assert.equal(w.liveTransportImplemented, Boolean(w.step2ActiveImplemented));
if (!w.liveControlImplemented) assert.equal(w.scope, a.scope);
else
  assert.equal(
    w.commonAudit,
    "packages/health-codec/evidence/audits/intellivue-step2-common-audit.json",
  );
if (!w.liveTransportImplemented) assert.deepEqual(w.step2Parts, a.step2Parts);
if (!w.liveControlImplemented) assert.deepEqual(w.validation, v);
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
assertPriorityReached(b.priority_plan, 9);
assert.ok(
  t.status === "in_progress" ||
    (w.selectedBaselineComplete && t.status === "partial_gated"),
);
assert.deepEqual(
  t.increments.map((p) => p.status),
  w.liveTransportImplemented
    ? [
        "implemented",
        "implemented",
        w.selectedBaselineComplete ? "implemented" : "in_progress",
      ]
    : ["implemented", "in_progress", "queued"],
);
assert.deepEqual(t.increments[1].substeps, w.step2Parts);
if (!w.liveControlImplemented) assert.deepEqual(t.remaining, a.remaining);
for (const p of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(p, root));
const p = await read("package.json", core);
assert.deepEqual(p.dependencies ?? {}, {});
for (const f of ["docs/clinical/INTELLIVUE-COMMON.md", "evidence/audits/intellivue-step2-common-audit.json"])
  assert.ok(p.files.includes(f));
const node = await read("packages/health-codec-node/package.json");
assert.ok(node.scripts["test:intellivue"]);
assert.deepEqual(node.dependencies ?? {}, {});
const guide = await readFile(new URL("docs/clinical/INTELLIVUE-COMMON.md", core), "utf8");
for (const s of [
  "13new",
  "1new",
  "32focused",
  "passive-authorized-packets",
  ".api",
  "Live",
  "priority1",
  "maxSkippedReadings",
])
  assert.ok(guide.includes(s), s);
const runtime = await readFile(
  new URL("dist/clinical/intellivue.js", core),
  "utf8",
);
assert.ok(runtime.includes('from "../local/datagrams.js"'));
assert.ok(!runtime.includes("const leases = new WeakSet"));
console.log(
  JSON.stringify({
    priority: 9,
    selected: "IntelliVue step2 in progress",
    completedStep2Parts: "2/3",
    commonDevice: true,
    newCoreTests: 13,
    newHttpTests: 1,
    relatedTests: 32,
    sharedOwner: true,
    mirrors: 4,
    liveMonitor: false,
    physicalHardware: false,
    optionalBackends: 0,
  }),
);
