import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { assertPriorityReached } from "./assert-priority-reached.mjs";
const core = new URL("../", import.meta.url),
  root = new URL("../../../", import.meta.url),
  read = async (p, b = core) =>
    JSON.parse(await readFile(new URL(p, b), "utf8"));
const a = await read("evidence/audits/evie-audit.json"),
  s = await read("src/integrations/evie/source.json"),
  m = await read("src/integrations/evie/integration.json"),
  pkg = await read("package.json"),
  b = await read("docs/health-codec-integration-backlog.json", root);
assert.equal(a.status, "access_gated");
assert.equal(a.routeAuditComplete, true);
assert.equal(a.implemented, false);
assert.equal(a.selectedBaselineComplete, false);
for (const k of [
  "cloudAdapter",
  "phoneStoreProfile",
  "exportReader",
  "bleDecoder",
  "evieMedSdk",
  "nativeRecordMapInvented",
  "retailServiceAvailabilityEstablished",
  "physicalAcceptance",
])
  assert.equal(a.implementation[k], false);
assert.equal(a.validation.vendorCompatibilityTests, 0);
assert.equal(a.validation.syntheticVendorResponses, 0);
assert.equal(
  a.sourceManifestSha256,
  createHash("sha256")
    .update(await readFile(new URL("src/integrations/evie/source.json", core)))
    .digest("hex"),
);
assert.deepEqual(a.source, s);
assert.equal(s.primarySources.length, 5);
assert.ok(s.primarySources.every((x) => x.establishesDataAccess === false));
assert.equal(s.phoneCompatibilityIsStoreSharing, false);
assert.deepEqual(
  Object.keys(s.contracts).sort(),
  [
    "vendorCloud",
    "healthkit",
    "healthConnect",
    "userExport",
    "localBluetooth",
    "evieMed",
  ].sort(),
);
assert.equal(m.access.kind, "access-gated");
assert.deepEqual(m.commonHandles, []);
assert.ok(m.routes.every((r) => r.entrypoints.length === 0));
assert.ok(
  !Object.keys(pkg.exports).some((k) =>
    /^\.\/(local|cloud|files)\/evie(?:$|\/)/.test(k),
  ),
);
assert.ok(pkg.files.includes("docs/wearables/EVIE.md"));
assert.ok(pkg.files.includes("evidence/audits/evie-audit.json"));
assert.equal(a.clinicalLabel.primaryDi, "00850047602282");
assert.equal(a.clinicalLabel.consumerEquivalence, false);
assert.equal(a.clinicalLabel.measurementAccess, false);
for (const name of [
  "health-codec-integration-backlog",
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual((await read("docs/" + name + ".json", root)).evie_work, a);
const t = b.priority_plan.priorities
  .find((p) => p.number === 10)
  .targets.find((t) => t.id === "evie");
assert.equal(t.status, "access_gated");
assert.equal(t.work_ref, "evie_work");
assertPriorityReached(b.priority_plan, 10);
for (const p of a.implementationRefs) await stat(new URL(p, root));
console.log(
  JSON.stringify({
    priority: 10,
    candidate: "evie",
    sourceAudit: "complete",
    implementation: "access_gated",
    runtimeFactories: 0,
    vendorCompatibilityTests: 0,
    next: b.priority_plan.active_target,
  }),
);
