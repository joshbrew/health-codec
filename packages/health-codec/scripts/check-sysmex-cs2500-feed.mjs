import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const workspace = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = core) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/sysmex-cs2500-feed-audit.json"),
  b = await read("docs/health-codec-integration-backlog.json", workspace),
  w = b.sysmex_cs2500_work,
  m = await read("src/integrations/sysmex-cs2500/integration.json"),
  pkg = await read("package.json"),
  v = a.validation,
  c = a.contract;
assert.equal(a.completedSteps, 2);
assert.equal(a.currentStep, 3);
assert.equal(a.commonDeviceImplemented, true);
assert.equal(a.liveTransportImplemented, true);
assert.deepEqual(
  a.increments.map((i) => i.status),
  ["implemented", "implemented", "queued"],
);
assert.equal(c.tcpIpuRole, "client");
assert.equal(c.tcpHostRole, "server");
assert.equal(c.listenerOwner, "caller");
assert.deepEqual(c.commonMetrics, ["events"]);
assert.equal(c.nativeAcquisitionStopped, false);
assert.equal(c.defaultMaxFrameTextBytes, 63993);
assert.equal(c.automaticAckPolicy, false);
assert.equal(c.awaitedHostAcceptanceBeforeAck, true);
assert.equal(c.typedConcreteNativePort, true);
assert.equal(c.startupReceiptWhenAvailable, true);
assert.equal(c.immutableForcedReceipt, true);
assert.equal(c.backgroundReads, false);
assert.equal(v.coreTests, 97);
assert.equal(v.nodeTests, 20);
assert.equal(v.totalFocusedTests, 117);
assert.equal(v.skipped, 0);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.actualBrowserWorker.common.confirmedCleanup, true);
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
assert.equal(v.workerAuthenticatedHttp, true);
assert.equal(v.authorizedWebSerialAdapter, true);
assert.equal(v.selectedBrowserBundle.otherDeviceProfiles, false);
for (const [key, names] of [
  ["isolatedCoreInstall", ["health-codec"]],
  ["isolatedCoreNodeInstall", ["health-codec", "health-codec-node"]],
]) {
  const r = v[key];
  assert.equal(r.offlineTarballInstall, "passed");
  assert.deepEqual(r.installedPackages, names);
  assert.equal(r.optionalBackendsInstalled, false);
  assert.equal(r.workspaceLinks, false);
  assert.equal(r.proof.common.nativePortRetained, true);
  assert.equal(r.proof.common.confirmedCleanup, true);
}
assert.equal(v.isolatedCoreNodeInstall.proof.actualAcceptedTcp, true);
assert.equal(v.isolatedCoreNodeInstall.proof.correctIpuClientTopology, true);
assert.deepEqual(
  m.commonHandles.map((h) => h.name),
  ["sysmexCs2500Device"],
);
assert.deepEqual(
  m.routes.map((r) => r.kind),
  ["codec", "serial", "native"],
);
assert.equal(m.access, undefined);
assert.ok(pkg.files.includes("evidence/audits/sysmex-cs2500-feed-audit.json"));
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
const astm = await readFile(new URL("dist/clinical/astm.d.ts", core), "utf8");
assert.ok(astm.includes("integrations/astm"));
const compiled = await readFile(
  new URL("dist/clinical/sysmex-cs2500.js", core),
  "utf8",
);
assert.ok(compiled.includes('from "./astm.js"'));
assert.ok(compiled.includes('from "../api/local.js"'));
assert.ok(!compiled.includes("class AstmError"));
assert.ok(!compiled.includes("function connectAstmMessages"));
for (const ref of a.implementationRefs) await stat(new URL(ref, workspace));
assert.equal(w.sourceAudit, a.sourceAudit);
if (w.completedSteps === 2) {
  assert.equal(w.scope, a.scope);
  assert.deepEqual(w.validation, a.validation);
  assert.deepEqual(w.increments, a.increments);
} else {
  assert.equal(
    w.feedAudit,
    "packages/health-codec/evidence/audits/sysmex-cs2500-feed-audit.json",
  );
  assert.deepEqual(w.increments.slice(0, 2), a.increments.slice(0, 2));
}
for (const n of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + n + ".json", workspace)).sysmex_cs2500_work,
    w,
  );
const target = b.priority_plan.priorities
  .find((p) => p.number === 9)
  .targets.find((t) => t.id === "analyzers");
assert.ok(
  target.model_groups
    .find((m) => m.id === "sysmex-cs2500-us301")
    .implementation_refs.includes(
      "packages/health-codec/evidence/audits/sysmex-cs2500-feed-audit.json",
    ),
);
console.log(
  JSON.stringify({
    profile: a.selectedProfile,
    steps: "2/3",
    focusedChecks: 117,
    sharedCanonicalAstm: true,
    commonFactory: m.commonHandles[0].name,
    acceptedTcp: true,
    actualBrowserWorker: true,
    offlineInstalls: true,
    physicalAcceptance: false,
    optionalBackends: 0,
  }),
);
