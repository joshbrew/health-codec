import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const core = new URL("../", import.meta.url),
  root = new URL("../../../", import.meta.url),
  read = async (p, base = core) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/sysmex-cn-feed-audit.json"),
  facts = await read("src/integrations/sysmex-cn/references.json"),
  b = await read("docs/health-codec-integration-backlog.json", root),
  w = b.sysmex_cn_work;
assert.equal(a.completedSteps, 2);
assert.equal(a.totalSteps, 3);
assert.equal(a.currentStep, 3);
assert.equal(a.selectedBaselineComplete, false);
assert.equal(a.commonDeviceImplemented, true);
assert.equal(a.liveTransportImplemented, true);
assert.equal(a.sourceAudit, "packages/health-codec/evidence/audits/sysmex-cn-audit.json");
assert.ok(a.increments.slice(0, 2).every((s) => s.status === "implemented"));
assert.equal(
  a.referenceInventorySha256,
  createHash("sha256")
    .update(
      await readFile(
        new URL("src/integrations/sysmex-cn/references.json", core),
      ),
    )
    .digest("hex"),
);
assert.equal(
  a.sourceFieldInventorySha256,
  createHash("sha256")
    .update(
      await readFile(new URL("src/integrations/sysmex-cn/fields.json", core)),
    )
    .digest("hex"),
);
assert.equal(facts.evaluations.length, 20);
assert.equal(facts.assays.length, 146);
assert.equal(facts.assays.filter((a) => a.family === "immuno").length, 12);
assert.equal(facts.mda.length, 3);
assert.equal(facts.imageParameters.length, 7);
assert.equal(facts.mixingReferences.length, 4);
for (const key of [
  "oneCursor",
  "typedConcretePort",
  "typedConcreteModel",
  "modelSpecificImmunoHints",
  "callbackBackpressure",
  "sourceSnapshot",
  "startupCancellation",
  "awaitedHostAcceptanceBeforeAck",
])
  assert.equal(a.contract[key], true, key);
for (const key of [
  "setupRetargeting",
  "backgroundReads",
  "automaticReconnect",
  "automaticAckPolicy",
  "nativeAcquisitionStopped",
  "hostOrders",
])
  assert.equal(a.contract[key], false, key);
assert.equal(a.contract.tcpIpuRole, "client");
assert.equal(a.contract.tcpHostRole, "server");
assert.equal(a.contract.defaultMaxFrameTextBytes, 63993);
const v = a.validation;
assert.equal(v.newCoreTests, 14);
assert.equal(v.newNodeTests, 2);
assert.equal(v.coreTests, 147);
assert.equal(v.nodeTests, 26);
assert.equal(v.totalFocusedTests, 173);
assert.equal(v.skipped, 0);
assert.equal(v.strictPublicCoreAndNodeHints, true);
assert.equal(v.workerAuthenticatedHttp, true);
assert.equal(v.sourceTableProof.coordinateMatchedAssays, 90);
assert.equal(v.sourceTableProof.visuallyTranscribedAssays, 56);
assert.equal(v.sourceTableProof.coordinateMatchedEvaluationUnits, 20);
assert.equal(v.sourceTableProof.sourceSha256, facts.sourceSha256);
for (const p of [
  v.actualBrowserWorker,
  v.isolatedCoreInstall.proof,
  v.isolatedCoreNodeInstall.proof,
]) {
  assert.equal(p.resultViews, true);
  assert.equal(p.common.singleCursor, true);
  assert.equal(p.common.noPrefetch, true);
  assert.equal(p.common.nativePortRetained, true);
  assert.equal(p.common.zeroWrites, true);
  assert.equal(p.common.confirmedCleanup, true);
  assert.equal(p.deviceOpened, false);
}
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
assert.equal(v.isolatedCoreNodeInstall.proof.actualAcceptedTcp, true);
assert.deepEqual(v.isolatedCoreInstall.installedPackages, ["health-codec"]);
assert.deepEqual(v.isolatedCoreNodeInstall.installedPackages, [
  "health-codec",
  "health-codec-node",
]);
for (const p of [v.isolatedCoreInstall, v.isolatedCoreNodeInstall]) {
  assert.equal(p.offlineTarballInstall, "passed");
  assert.equal(p.workspaceLinks, false);
  assert.equal(p.optionalBackendsInstalled, false);
}
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.physicalHardware, false);
assert.equal(v.newRuntimeDependencies, 0);
assert.equal(v.selectedBrowserBundle.unusedTransportsRemoved, true);
if (w.completedSteps === 2) assert.deepEqual(w, a);
else
  assert.equal(w.feedAudit, "packages/health-codec/evidence/audits/sysmex-cn-feed-audit.json");
for (const n of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual((await read("docs/" + n + ".json", root)).sysmex_cn_work, w);
const m = await read("src/integrations/sysmex-cn/integration.json");
assert.equal(m.commonHandles[0].name, "sysmexCnDevice");
assert.ok(m.routes.some((r) => r.kind === "serial"));
assert.ok(m.routes.some((r) => r.kind === "native"));
const code = await readFile(
  new URL("dist/clinical/sysmex-cn.js", core),
  "utf8",
);
assert.ok(code.includes('from "./astm.js"'));
assert.ok(code.includes('from "../api/local.js"'));
assert.ok(
  !/function connectAstmMessages|function parseAstmMessage|class AstmError/.test(
    code,
  ),
);
const pkg = await read("package.json");
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const p of [
  "docs/clinical/SYSMEX-CN-FEED.md",
  "evidence/audits/sysmex-cn-feed-audit.json",
  "src/integrations/sysmex-cn/references.json",
])
  assert.ok(pkg.files.includes(p));
for (const ref of a.implementationRefs) await stat(new URL(ref, root));
console.log(
  JSON.stringify({
    profile: a.selectedProfile,
    steps: "2/3",
    focusedChecks: 173,
    commonFactory: m.commonHandles[0].name,
    defaultAssayReferences: 146,
    plateletEvaluations: 20,
    optionalBackends: 0,
    physicalAcceptance: false,
  }),
);
