/** Selected native-record/source audit;cached original code is hashed/inspected as text only,never run. */
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import {
  emWavePrimaryColumns,
  emWaveMetadataKinds,
  emWaveBlobFields,
  emWaveInt32Fields,
  emWaveOpaqueFields,
} from "../dist/files/heartmath-emdb.js";
const core = new URL("../", import.meta.url),
  workspace = new URL("../../", core),
  read = async (base, path) =>
    JSON.parse(await readFile(new URL(path, base), "utf8"));
const audit = await read(core, "evidence/audits/heartmath-step1-audit.json"),
  sourceAudit = await read(core, "evidence/audits/heartmath-source-audit.json"),
  pkg = await read(core, "package.json"),
  manifest = await read(core, "src/integrations/heartmath/integration.json"),
  catalog = await read(core, "integration-catalog.json");
assert.equal(audit.status, "implemented-selected-native-record-route");
assert.equal(audit.completedSteps, 1);
assert.equal(audit.totalSteps, 3);
assert.equal(audit.validation.newCoreChecks, 16);
assert.equal(audit.validation.affectedFileRegressionChecks, 35);
assert.equal(audit.validation.totalFocusedChecks, 53);
assert.equal(audit.validation.sqliteEngineLoaded, false);
assert.equal(audit.validation.vendorDatabase, false);
assert.equal(audit.validation.vendorCodeExecuted, false);
assert.equal(emWavePrimaryColumns.length, 35);
assert.equal(Object.keys(emWaveMetadataKinds).length, 24);
assert.equal(emWaveBlobFields.length, 11);
assert.equal(emWaveInt32Fields.length, 6);
assert.equal(sourceAudit.adapterImplemented, false);
assert.equal(sourceAudit.historicalRecord, true);
assert.equal(
  sourceAudit.initialImplementationRef,
  "evidence/audits/heartmath-step1-audit.json",
);
const entry = pkg.exports["./files/heartmath-emdb"];
assert.ok(entry.types && entry.import);
await stat(new URL(entry.types, core));
await stat(new URL(entry.import, core));
assert.equal(Object.keys(pkg.dependencies ?? {}).length, 0);
assert.ok(
  manifest.routes.some((r) => r.entrypoints.includes(audit.route.entry)),
);
assert.ok(
  catalog.integrations
    .find((e) => e.id === "heartmath")
    .routes.some((r) => r.entrypoints.includes(audit.route.entry)),
);
assert.ok(manifest.commonHandles.some((h) => h.name === "emWaveSessionDevice"));
assert.equal(audit.browserProof.actualModuleWorker, true);
assert.equal(audit.browserProof.invalidByteOrderRejected, true);
for (const proof of Object.values(audit.browserProof.results)) {
  assert.equal(proof.unicode, "Zoë 東京");
  assert.equal(proof.nativeId, "9007199254740993");
  assert.equal(proof.unit, null);
  assert.equal(proof.rate, null);
  assert.equal(proof.independentClocks, true);
  assert.deepEqual(proof.ep, [12345, -2]);
  assert.equal(proof.done, true);
  assert.equal(proof.closes, 1);
}
assert.equal(audit.independentReference.independentPythonStruct, true);
assert.equal(audit.independentReference.byteOrders, 2);
assert.equal(audit.independentReference.comparedNativeWords, 40);
for (const path of audit.implementationRefs)
  assert.ok((await stat(new URL(path, core))).isFile(), path);
let hashed = 0,
  columns = 0;
if (process.argv.includes("--sources")) {
  const directory = process.argv[process.argv.indexOf("--sources") + 1];
  assert.ok(directory);
  const texts = {};
  for (const source of sourceAudit.sources) {
    assert.ok(!/[\\/]/.test(source.file));
    const bytes = await readFile(resolve(directory, source.file));
    assert.equal(bytes.length, source.bytes);
    assert.equal(
      createHash("sha256").update(bytes).digest("hex"),
      source.sha256,
    );
    texts[source.file] = bytes.toString("utf8");
    hashed++;
  }
  assert.equal(hashed, 3);
  assert.match(texts["emwave2-export.py"], /DB_VERSION\s*=\s*9\b/);
  const schema = texts["emwave.emdb.txt"].match(
    /CREATE TABLE PrimaryData\s*\(([\s\S]+?)\);/,
  )[1];
  const nativeColumns = schema
    .split(",")
    .map((row) => row.trim().match(/^([A-Za-z][A-Za-z0-9_]*)\s/)[1]);
  assert.deepEqual(
    nativeColumns.sort(),
    [...emWavePrimaryColumns].sort(),
    "Complete selected native column set must match the independent source schema",
  );
  columns = nativeColumns.length;
  assert.match(texts["hrv.r"], /labels=c\("big","little"\)/);
}
const databaseAudit = await read(core, "evidence/audits/heartmath-step2-audit.json"),
  nodeCore = new URL("../health-codec-node/", core),
  nodePackage = await read(nodeCore, "package.json");
assert.equal(
  sourceAudit.currentImplementationRef,
  "evidence/audits/heartmath-final-audit.json",
);
assert.equal(
  databaseAudit.status,
  "implemented-selected-readonly-database-route",
);
assert.equal(databaseAudit.completedSteps, 2);
assert.equal(databaseAudit.totalSteps, 3);
assert.equal(databaseAudit.validation.totalFocusedChecksThisIncrement, 29);
const databaseExport = nodePackage.exports["./heartmath/emdb"];
assert.ok(databaseExport.import && databaseExport.types);
await stat(new URL(databaseExport.import, nodeCore));
await stat(new URL(databaseExport.types, nodeCore));
for (const registry of [
  manifest,
  catalog.integrations.find((e) => e.id === "heartmath"),
])
  assert.ok(
    registry.routes.some((r) =>
      r.entrypoints.includes(databaseAudit.route.entry),
    ),
  );
assert.ok(
  manifest.commonHandles.some((h) => h.name === "emWaveDatabaseDevice"),
);
const installed = databaseAudit.installedPackageProof,
  runtime = databaseAudit.runtimeProof;
assert.equal(installed.offlineTarballInstall, "passed");
assert.deepEqual(installed.installedPackages, [
  "health-codec",
  "health-codec-node",
]);
assert.equal(installed.optionalBackendsInstalled, false);
assert.equal(installed.workspaceLinks, false);
assert.equal(installed.proof.externalPythonRequired, true);
assert.equal(installed.proof.unicode, "Zoë 東京");
assert.equal(runtime.rowIdBits, 64);
assert.equal(runtime.readOnly, true);
assert.equal(runtime.externalRuntimeBundled, false);
assert.equal(runtime.before.blobBytesRead, 0);
assert.equal(runtime.after.rangeCalls, 1);
assert.equal(runtime.after.blobBytesRead, 65);
assert.equal(runtime.after.clientReadAttempts, 0);
assert.equal(runtime.receipt.forced, false);
assert.equal(runtime.receipt.databaseClosed, true);
assert.equal(runtime.receipt.blobHandlesClosed, 9);
assert.equal(runtime.receipt.processExited, true);
const schemaSha = createHash("sha256")
  .update(
    [
      ...Object.entries(emWaveMetadataKinds),
      ["Pulse", "u16"],
      ...emWaveInt32Fields.map((f) => [f, "i32"]),
      ...emWaveOpaqueFields.map((f) => [f, "opaque"]),
    ]
      .map((p) => p.join(":"))
      .join(";"),
  )
  .digest("hex");
assert.equal(runtime.schemaSha256, schemaSha);
assert.ok(
  (
    await readFile(
      new URL("src/integrations/heartmath/emdb.py", nodeCore),
      "utf8",
    )
  ).includes(`SCHEMA_SHA = '${schemaSha}'`),
);
for (const path of databaseAudit.implementationRefs)
  assert.ok((await stat(new URL(path, workspace))).isFile(), path);
const final = await read(core, "evidence/audits/heartmath-final-audit.json");
assert.equal(final.completedSteps, 3);
assert.equal(final.totalSteps, 3);
assert.equal(final.targetStatus, "partial_gated");
assert.equal(final.validation.currentNodeChecks, 18);
assert.equal(final.validation.newNodeRegressions, 6);
assert.equal(final.validation.totalFocusedChecksThisIncrement, 35);
assert.equal(final.manufacturerSources.length, 8);
assert.deepEqual(final.implementedEntries, [
  audit.route.entry,
  databaseAudit.route.entry,
]);
assert.equal(
  final.dispositions.filter((d) => d.status === "implemented").length,
  2,
);
assert.equal(
  final.dispositions.filter((d) => d.status === "format_contract_required")
    .length,
  4,
);
assert.equal(
  final.dispositions.filter((d) => d.status === "access_gated").length,
  2,
);
assert.deepEqual(final.historicalEvidence.installedPackageProof, installed);
assert.deepEqual(final.historicalEvidence.runtimeProof, runtime);
assert.deepEqual(final.historicalEvidence.browserProof, audit.browserProof);
assert.deepEqual(
  final.historicalEvidence.independentReference,
  audit.independentReference,
);
const resource = final.resourceProof;
assert.equal(resource.blobBytes, 8388608);
assert.equal(resource.readinessSensorBytes, 0);
assert.equal(resource.idleSensorBytes, 0);
assert.equal(resource.decodedLiveIbiPoints, 2097152);
assert.equal(resource.blocks, 256);
assert.equal(resource.rangeCalls, resource.blocks);
assert.equal(resource.peakRawBytes, 32847);
assert.equal(resource.peakDecodedBytes, 32834);
assert.equal(resource.pendingOperations, 0);
assert.equal(resource.finiteEof, true);
assert.equal(resource.postEofIdleAdditionalRangeCalls, 0);
assert.equal(resource.clientReadAttempts, 0);
assert.equal(resource.totalProcessRamBoundClaim, false);
assert.deepEqual(resource.nativeCloseReceipt, runtime.receipt);
assert.equal(final.implementationHashes.length, 8);
for (const source of final.implementationHashes)
  assert.equal(
    createHash("sha256")
      .update(await readFile(new URL(source.path, workspace)))
      .digest("hex"),
    source.sha256,
  );
for (const path of final.implementationRefs)
  assert.ok((await stat(new URL(path, workspace))).isFile(), path);
for (const path of [final.guide, "evidence/audits/heartmath-final-audit.json"])
  assert.ok(pkg.files.includes(path), path);
let mirrors = 0;
if (process.argv.includes("--work-state")) {
  const paths = [
      "docs/health-codec-integration-backlog.json",
      "docs/device-coverage-inventory.json",
      "docs/device-api-progress.json",
      "docs/health-codec-typed-unified-progress.json",
    ],
    docs = await Promise.all(paths.map((p) => read(workspace, p))),
    work = docs[0].heartmath_direct_work;
  assert.equal(work.completedSteps, 3);
  assert.equal(work.status, "partial_gated");
  assert.equal(work.totalSteps, 3);
  for (const doc of docs) assert.deepEqual(doc.heartmath_direct_work, work);
  mirrors = docs.length;
  assert.equal(
    docs[0].priority_plan.priorities
      .find((p) => p.number === 6)
      .targets.find((t) => t.id === "heartmath").increments[0].status,
    "implemented",
  );
  assert.equal(work.browserProof.results["0"].unicode, "Zoë 東京");
  assert.deepEqual(work.runtimeProof, runtime);
  assert.deepEqual(work.installedPackageProof, installed);
  assert.deepEqual(work.resourceProof, resource);
  const priority = docs[0].priority_plan.priorities.find((p) => p.number === 6),
    target = priority.targets.find((t) => t.id === "heartmath");
  assert.equal(priority.status, "partial_gated");
  assert.equal(
    priority.targets.filter((t) => t.status === "implemented").length,
    6,
  );
  assert.equal(
    priority.targets.filter((t) => t.status === "partial_gated").length,
    2,
  );
  assert.equal(target.status, "partial_gated");
  assert.ok(target.increments.every((i) => i.status === "implemented"));
  assert.equal(
    docs[0].priority_plan.access_followups.filter((f) =>
      typeof f.id === "string" && f.id.startsWith("heartmath-"),
    ).length,
    6,
  );
}
console.log(
  JSON.stringify({
    selectedStep: "1/3",
    databaseStep: "2/3",
    finalStep: "3/3",
    targetStatus: final.targetStatus,
    typedNativeColumns: 35,
    rawFields: 11,
    sourceRecords: sourceAudit.sources.length,
    hashedSources: hashed,
    reconciledSourceColumns: columns,
    workStateMirrors: mirrors,
    unicodeEvidence: "exact",
    vendorCodeExecuted: false,
    coreAuditSqliteLoaded: false,
    databaseProofActualSqlite: installed.proof.actualSQLiteDatabase,
    physicalHardware: false,
  }),
);
