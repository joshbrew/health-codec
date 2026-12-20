import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const core = new URL("../", import.meta.url),
  root = new URL("../../../", import.meta.url),
  read = async (p, base = core) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/sysmex-cn-audit.json"),
  s = await read("src/integrations/sysmex-cn/fields.json"),
  pkg = await read("package.json"),
  b = await read("docs/health-codec-integration-backlog.json", root),
  w = b.sysmex_cn_work;
assert.equal(a.completedSteps, 1);
assert.equal(a.totalSteps, 3);
assert.equal(a.applicationCodecImplemented, true);
assert.equal(a.commonDeviceImplemented, false);
assert.equal(a.liveTransportImplemented, false);
assert.equal(a.source.sha256, s.sha256);
assert.equal(a.source.pages, 171);
assert.equal(a.source.bodyDate, "2025-12-08");
assert.equal(a.source.all171PagesFullyAudited, false);
assert.equal(a.source.manufacturerPdfRedistributed, false);
assert.equal(
  w.completedSteps===1 ? a.source.fieldInventorySha256 : w.sourceFieldInventorySha256,
  createHash("sha256")
    .update(
      await readFile(new URL("src/integrations/sysmex-cn/fields.json", core)),
    )
    .digest("hex"),
);
assert.equal(Object.keys(s.records).length, 11);
assert.equal(
  Object.values(s.records).reduce((n, r) => n + r.fields.length, 0),
  130,
);
assert.deepEqual(a.contract.selectedModels, [
  "CN-3000",
  "CN-6000",
  "CN-3500",
  "CN-6500",
]);
assert.equal(a.contract.explicitModelRequired, true);
assert.equal(a.contract.plainReagentLots, true);
assert.equal(a.contract.repeatedQcControls, true);
assert.equal(a.contract.sharedCanonicalAstmParser, true);
assert.equal(a.contract.csModelRuntimeImported, false);
assert.equal(a.contract.hostOrders, false);
const v = a.validation;
assert.equal(v.newCoreTests, 16);
assert.equal(v.relatedCoreTests, 117);
assert.equal(v.totalFocusedTests, 133);
assert.equal(v.skipped, 0);
assert.equal(v.strictPublicModelAndOutputHints, true);
assert.deepEqual(v.independentReference, {
  independentPythonVectors: 128,
  highIsoOctets: 128,
  exactBytes: 44122,
  models: 4,
  repeatedControls: 256,
  vendorRuntimeExecuted: false,
  physicalHardware: false,
});
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
assert.equal(v.actualBrowserWorker.selectedModels, 4);
assert.equal(v.actualBrowserWorker.deviceOpened, false);
assert.deepEqual(v.isolatedCoreInstall.installedPackages, ["health-codec"]);
assert.equal(v.isolatedCoreInstall.offlineTarballInstall, "passed");
assert.equal(v.isolatedCoreInstall.workspaceLinks, false);
assert.equal(v.isolatedCoreInstall.optionalBackendsInstalled, false);
assert.equal(v.isolatedCoreInstall.proof.repeatedQcControls, true);
assert.equal(v.selectedBrowserBundle.otherDeviceProfiles, false);
assert.equal(v.selectedBrowserBundle.unusedTransportsRemoved, true);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.physicalHardware, false);
if (w.completedSteps === 1) assert.deepEqual(w, a);
else assert.equal(w.sourceAudit, "packages/health-codec/evidence/audits/sysmex-cn-audit.json");
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + name + ".json", root)).sysmex_cn_work,
    w,
  );
const t = b.priority_plan.priorities
  .find((p) => p.number === 9)
  .targets.find((t) => t.id === "analyzers");
assert.equal(
  t.model_groups.find((m) => m.id === "sysmex-cn903").work_ref,
  "sysmex_cn_work",
);
assert.ok(pkg.exports["./clinical/sysmex-cn"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const f of [
  "docs/clinical/SYSMEX-CN.md",
  "evidence/audits/sysmex-cn-audit.json",
  "src/integrations/sysmex-cn/fields.json",
])
  assert.ok(pkg.files.includes(f));
for (const ref of a.implementationRefs) await stat(new URL(ref, root));
const code = await readFile(
  new URL("dist/clinical/sysmex-cn.js", core),
  "utf8",
);
assert.ok(code.includes('from "./astm.js"'));
assert.ok(
  !/function parseAstmMessage|class AstmError|CS-2500|from ["'](?:node:|device-decoder|health-codec-node)/.test(
    code,
  ),
);
for (const f of [
  "dist/clinical/sysmex-cn.d.ts",
  "dist/integrations/sysmex-cn/models.d.ts",
  "dist/integrations/sysmex-cn/results.d.ts",
])
  await stat(new URL(f, core));
assert.equal(
  b.current_coverage.integrationFolders,
  (await read("integration-catalog.json")).integrations.length,
);
console.log(
  JSON.stringify({
    profile: a.selectedProfile,
    steps: "1/3",
    models: 4,
    namedFieldMappings: 130,
    focusedChecks: 133,
    sharedCanonicalAstm: true,
    commonDevice: false,
    optionalBackends: 0,
    physicalAcceptance: false,
  }),
);
