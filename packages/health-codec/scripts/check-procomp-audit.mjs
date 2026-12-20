/** Offline selected-export/source audit. Cached third-party source is hashed only,never executed or packaged. */
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { inventoryProCompContract } from "./procomp-contract-inventory.mjs";
const core = new URL("../", import.meta.url),
  workspace = new URL("../../", core);
const read = async (base, path) =>
  JSON.parse(await readFile(new URL(path, base), "utf8"));
const audit = await read(core, "evidence/audits/procomp-step1-audit.json"),
  pkg = await read(core, "package.json"),
  manifest = await read(core, "src/integrations/procomp/integration.json"),
  catalog = await read(core, "integration-catalog.json");
assert.equal(audit.completedSteps, 1);
assert.equal(audit.totalSteps, 3);
assert.equal(audit.status, "implemented-selected-export-route");
assert.equal(audit.validation.totalFocusedChecks, 16);
assert.equal(audit.validation.vendorCodeExecuted, false);
assert.equal(audit.validation.vendorRecording, false);
assert.equal(audit.validation.optionalBackendsInstalled, 0);
assert.equal(Object.keys(pkg.dependencies ?? {}).length, 0);
assert.equal(audit.routes.length, 1);
const route = audit.routes[0],
  entry = pkg.exports["./files/biograph"];
assert.equal(route.coreEntry, "health-codec/files/biograph");
assert.deepEqual(route.modes, ["channel", "interval"]);
assert.ok(route.data && route.clock && route.resourceOwner && route.acceptance);
assert.ok(entry.types && entry.import);
await stat(new URL(entry.types, core));
await stat(new URL(entry.import, core));
assert.ok(manifest.routes.some((r) => r.entrypoints.includes(route.coreEntry)));
assert.ok(
  catalog.integrations
    .find((e) => e.id === "procomp")
    .routes.some((r) => r.entrypoints.includes(route.coreEntry)),
);
assert.equal(manifest.commonHandles[0].name, "bioGraphDevice");
assert.equal(audit.browserProof.unicode, "Participant: Zoë 東京");
assert.deepEqual(audit.browserProof.cells, ["0.000", " +1.2500e+0 "]);
assert.deepEqual(audit.browserProof.values, [1.25, -2.5, 0]);
assert.equal(audit.browserProof.closes, 1);
assert.equal(audit.browserProof.wrongMode, true);
assert.equal(audit.browserProof.actualModuleWorker, true);
assert.ok(
  audit.dispositions.some(
    (d) => d.id === "current-live-sdk" && d.status === "access_required",
  ),
);
assert.ok(
  audit.dispositions.some(
    (d) =>
      d.id === "connection-server" && d.status === "specification_required",
  ),
);
for (const disposition of audit.dispositions)
  assert.ok(disposition.reason && disposition.nextRequirement);
for (const path of audit.implementationRefs)
  assert.ok((await stat(new URL(path, core))).isFile(), path);
let hashed = 0;
const sourceCache = new Map();
if (process.argv.includes("--sources")) {
  const directory = process.argv[process.argv.indexOf("--sources") + 1];
  assert.ok(directory);
  for (const source of audit.sources) {
    assert.ok(source.file && !/[\\/]/.test(source.file));
    const bytes = await readFile(resolve(directory, source.file));
    sourceCache.set(source.file, bytes);
    assert.equal(bytes.length, source.bytes);
    assert.equal(
      createHash("sha256").update(bytes).digest("hex"),
      source.sha256,
      source.url,
    );
    hashed++;
  }
  assert.equal(hashed, 5);
}
let mirrors = 0;
const step2 = await read(core, "evidence/audits/procomp-step2-audit.json"),
  nodeRoot = new URL("../health-codec-node/", core),
  nodePackage = await read(nodeRoot, "package.json"),
  nodeEntry = nodePackage.exports["./procomp/biograph"];
assert.equal(step2.completedSteps, 2);
assert.equal(step2.totalSteps, 3);
assert.equal(step2.validation.currentTurnFocusedChecks, 22);
assert.equal(step2.route.factory, "bioGraphFileDevice");
assert.equal(step2.route.nodeEntry, "health-codec-node/procomp/biograph");
for (const path of [nodeEntry.types, nodeEntry.import])
  await stat(new URL(path, nodeRoot));
assert.ok(
  manifest.routes.some((r) => r.entrypoints.includes(step2.route.nodeEntry)),
);
assert.ok(manifest.commonHandles.some((h) => h.name === "bioGraphFileDevice"));
assert.equal(step2.installedPackageProof.offlineTarballInstall, "passed");
assert.deepEqual(step2.installedPackageProof.installedPackages, [
  "health-codec",
  "health-codec-node",
]);
assert.equal(step2.installedPackageProof.optionalBackendsInstalled, false);
assert.equal(step2.installedPackageProof.workspaceLinks, false);
const proof = step2.installedPackageProof.proof;
for (const key of [
  "actualNodeFiles",
  "authenticatedWorkerHttp",
  "sourceAndLayoutPinned",
  "originalHeadersAndCells",
  "awaitedBusinessHook",
  "noRemoteNativeCommands",
  "canonicalWireOnly",
  "cleanHostClose",
])
  assert.equal(proof[key], true, key);
assert.equal(proof.unicode, "Participant: Zoë 東京");
for (const path of step2.implementationRefs)
  assert.ok((await stat(new URL(path, workspace))).isFile(), path);
const final = await read(core, "evidence/audits/procomp-final-audit.json"),
  contract = await read(core, "evidence/reports/procomp-native-contract.json");
assert.equal(
  final.status,
  "selected-export-baseline-complete-live-access-gated",
);
assert.equal(final.completedSteps, 3);
assert.equal(final.totalSteps, 3);
assert.equal(final.targetStatus, "partial_gated");
assert.equal(final.nativeRuntimeBindingImplemented, false);
assert.equal(contract.implemented, false);
assert.deepEqual(contract.summary, {
  interfaces: 9,
  ownRawMembers: 249,
  events: 15,
  enums: 19,
  enumMembers: 177,
  coclasses: 4,
});
assert.deepEqual(final.contractSummary, contract.summary);
assert.equal(final.validation.currentCoreChecks, 17);
assert.equal(final.validation.totalDistinctRouteChecks, 25);
assert.deepEqual(final.historicalEvidence.browserProof, audit.browserProof);
assert.deepEqual(
  final.historicalEvidence.installedPackageProof,
  step2.installedPackageProof,
);
assert.equal(final.localRuntimeProbe.views.length, 2);
assert.ok(final.localRuntimeProbe.views.every((r) => r.registered === false));
for (const d of final.dispositions) assert.ok(d.reason && d.nextRequirement);
assert.ok(
  final.dispositions.some(
    (d) => d.id === "native-com" && d.status === "access_required",
  ),
);
assert.ok(
  final.dispositions.some(
    (d) => d.id === "native-tcp" && d.status === "specification_required",
  ),
);
for (const path of final.implementationRefs)
  assert.ok((await stat(new URL(path, workspace))).isFile(), path);
let finalHashed = 0;
if (process.argv.includes("--sources")) {
  const directory = process.argv[process.argv.indexOf("--sources") + 1];
  for (const source of final.sources) {
    assert.ok(!/[\\/]/.test(source.file));
    const bytes =
      sourceCache.get(source.file) ??
      (await readFile(resolve(directory, source.file)));
    assert.equal(bytes.length, source.bytes);
    assert.equal(
      createHash("sha256").update(bytes).digest("hex"),
      source.sha256,
      source.url,
    );
    sourceCache.set(source.file, bytes);
    finalHashed++;
  }
  assert.equal(finalHashed, 7);
  assert.deepEqual(
    inventoryProCompContract(
      sourceCache.get("TTLLiveCtrl.tlh").toString("utf8"),
    ),
    contract,
    "Every historical raw/event/enum declaration must reproduce the inventory",
  );
}
if (process.argv.includes("--work-state")) {
  const paths = [
      "docs/health-codec-integration-backlog.json",
      "docs/device-coverage-inventory.json",
      "docs/device-api-progress.json",
      "docs/health-codec-typed-unified-progress.json",
    ],
    docs = await Promise.all(paths.map((p) => read(workspace, p))),
    work = docs[0].procomp_direct_work;
  assert.ok(work.completedSteps >= 3);
  assert.equal(work.totalSteps, 3);
  for (const doc of docs) assert.deepEqual(doc.procomp_direct_work, work);
  mirrors = docs.length;
  const t = docs[0].priority_plan.priorities
    .find((p) => p.number === 6)
    .targets.find((t) => t.id === "procomp");
  assert.equal(t.increments[0].status, "implemented");
  assert.equal(t.increments[1].status, "implemented");
  assert.equal(t.increments[2].status, "implemented");
  assert.deepEqual(work.installedPackageProof, step2.installedPackageProof);
}
console.log(
  JSON.stringify({
    selectedExportStep: "1/3",
    nodeFileGatewayStep: "2/3",
    selectedBaseline: "3/3",
    overallTarget: final.targetStatus,
    historicalRawDeclarations: contract.summary.ownRawMembers,
    finalHashedSourceRecords: finalHashed,
    sourceRecords: audit.sources.length,
    hashedSources: hashed,
    workStateMirrors: mirrors,
    routePointers: "passed",
    unicodeEvidence: "exact",
    vendorCodeExecuted: false,
    physicalHardware: false,
  }),
);
