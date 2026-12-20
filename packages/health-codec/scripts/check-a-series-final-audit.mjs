import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const a = await read("packages/health-codec/evidence/audits/mindray-a-series-final-audit.json"),
  b = await read("docs/health-codec-integration-backlog.json"),
  w = b.ventilator_work,
  v = a.validation,
  c = a.contract;
assert.equal(a.status, "implemented");
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
assert.equal(a.selectedBaselineComplete, true);
assert.equal(a.finalAuditImplemented, true);
assert.deepEqual(
  a.increments.map((s) => s.status),
  ["implemented", "implemented", "implemented"],
);
assert.equal(c.profile, "a-series-dsp-03.03.00");
assert.equal(c.sourceDocument, "046-012418-00(3.0)");
assert.equal(c.bodySoftware, "03.03.00");
for (const key of [
  "modelDetection",
  "allModelAcceptance",
  "defaultUnitClockOrQualityConversion",
  "physicalAcceptance",
])
  assert.equal(c[key], false);
assert.equal(c.routes.serial.payload, "opaque optimized bytes");
assert.deepEqual(c.routes.serial.commonMetrics, ["events"]);
assert.equal(c.routes.serial.writes, 0);
assert.equal(c.routes.ethernet.ownedMessageReused, true);
assert.equal(c.routes.ethernet.automaticAck, false);
assert.equal(c.routes.ethernet.machineTlsClaim, false);
assert.equal(c.cleanup.nodeWholeCloseBounded, true);
assert.equal(c.cleanup.nativeReceiptRetained, true);
assert.equal(c.cleanup.lateResultCanReviseSnapshot, false);
assert.equal(c.cleanup.nativeAcquisitionStopped, false);
assert.equal(v.coreTests, 258);
assert.equal(v.nodeTests, 49);
assert.equal(v.totalFocusedTests, 307);
assert.equal(v.skipped, 0);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.longWindow.records, 65537);
assert.equal(v.longWindow.sourceReads, 2115);
assert.equal(v.longWindow.maxDecoderCapacityBytes, 132);
assert.equal(v.longWindow.retainedHistoryCache, false);
for (const key of [
  "strictPublicCoreAndNodeHints",
  "wholeEthernetCleanupBounded",
  "idleSignalsCombined",
  "lateCleanupImmutable",
  "receiptAccessorsNotInvoked",
  "serialWorkerHttp",
  "ethernetWorkerHttp",
])
  assert.equal(v[key], true);
for (const route of ["serial", "observations"]) {
  const p = v.protocolBundles[route];
  assert.equal(p.otherDevices, false);
  assert.equal(p.optionalBackends, 0);
  assert.equal(p.unusedProtocolRemoved, true);
  assert.ok(p.bytes > 0 && p.bytes < 100000);
}
assert.equal(v.independentCatalog.functionalTerms, 286);
assert.equal(v.independentCatalog.sourceRows, 342);
assert.equal(
  v.independentCatalog.sourceSha256,
  "8b62be1e9707df50c950212a05898e053fe9eb9e5142212879a0c68bebb64990",
);
assert.equal(v.independentCrc.twoByteInputs, 65536);
assert.equal(v.independentCrc.wireVectors, 256);
assert.equal(v.independentCrc.vendorRuntimeExecuted, false);
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
assert.equal(v.actualBrowserWorker.serialFeed.coalescedSingleRead, true);
assert.equal(v.actualBrowserWorker.common.closeReceipt, true);
for (const [name, packages] of [
  ["isolatedCoreInstall", ["health-codec"]],
  ["isolatedNodeInstall", ["health-codec", "health-codec-node"]],
]) {
  const p = v[name];
  assert.equal(p.offlineTarballInstall, "passed");
  assert.deepEqual(p.installedPackages, packages);
  assert.equal(p.optionalBackendsInstalled, false);
  assert.equal(p.workspaceLinks, false);
}
for (const key of [
  "nativeTcp",
  "rawIdentity",
  "explicitEof",
  "confirmedClose",
  "nativeReceiptRetained",
  "cursorAndReadSettled",
  "pendingCursorBounded",
])
  assert.equal(v.isolatedNodeInstall.proof[key], true);
assert.equal(v.isolatedCoreInstall.proof.serialFeed.zeroWrites, true);
assert.equal(
  w.audit,
  "packages/health-codec/evidence/audits/mindray-a-series-final-audit.json",
);
for (const key of [
  "status",
  "completedSteps",
  "selectedBaselineComplete",
  "finalAuditImplemented",
  "scope",
  "increments",
  "validation",
  "remaining",
  "next",
  "serialFeedAudit",
])
  assert.deepEqual(w[key], a[key]);
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual((await read("docs/" + name + ".json")).ventilator_work, w);
const p = b.priority_plan.priorities.find((p) => p.number === 9),
  target = p.targets.find((t) => t.id === "ventilators");
assert.equal(target.status, "implemented");
assert.equal(target.selected_baseline_complete, true);
assert.deepEqual(target.increments, a.increments);
assert.equal(
  p.targets.find((t) => t.id === "bedside-monitors").status,
  "partial_gated",
);
assert.notEqual(b.priority_plan.active_target, "ventilators");
for (const f of a.implementationRefs) await stat(new URL(f, root));
const pkg = await read("packages/health-codec/package.json");
// This completed profile remains auditable as unrelated integrations are added.
// Validate current totals against their owners, not this audit's historical size.
const catalog = await read("packages/health-codec/integration-catalog.json");
assert.equal(b.current_coverage.integrationFolders, catalog.integrations.length);
assert.equal(
  b.current_coverage.publicImports,
  Object.values(pkg.exports).filter(
    (e) => e.import?.endsWith(".js") && !e.import.startsWith("./dist/workers/"),
  ).length,
);
assert.ok(pkg.files.includes("evidence/audits/mindray-a-series-final-audit.json"));
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
console.log(
  JSON.stringify({
    priority: 9,
    selectedBaseline: "A-Series03.03.00",
    steps: "3/3",
    focusedChecks: 307,
    longWindowRecords: 65537,
    next: b.priority_plan.active_target,
    physicalHardware: false,
    optionalBackends: 0,
  }),
);
