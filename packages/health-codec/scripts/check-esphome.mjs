import { checkEsphomeFinal } from "./check-esphome-final.mjs";
import { checkEsphomeDevice } from "./check-esphome-device.mjs";
import { checkEsphomeTransport } from "./check-esphome-transport.mjs";
import { checkEsphomeNative } from "./check-esphome-native.mjs";
import { checkEsphomeEvents } from "./check-esphome-events.mjs";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { assertPriorityReached } from "./assert-priority-reached.mjs";
// Step2 evidence is additional to the step1 current-read contract below.
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8")),
  hash = async (p) =>
    createHash("sha256")
      .update(await readFile(new URL(p, root)))
      .digest("hex"),
  a = await read("packages/health-codec/evidence/audits/esphome-audit.json");
assert.equal(a.status, "implemented");
assert.equal(a.completedSteps, 4);
assert.equal(a.totalSteps, 4);
assert.equal(a.selectedBaselineComplete, true);
assert.deepEqual(
  a.increments.map((i) => i.status),
  ["implemented", "implemented", "implemented", "implemented"],
);
assert.deepEqual(
  a.source,
  await read("packages/health-codec/src/integrations/esphome/source.json"),
);
assert.equal(a.source.contractVersion, "2026.10.1");
assert.equal(new Set(a.source.domains).size, 23);
assert.equal(a.source.distribution.upstreamSourceBundled, false);
for (const [p, h] of Object.entries({
  ...a.runtimeContractHashes,
  ...a.reusedRuntimeHashes,
  ...a.sourceManifestHashes,
}))
  assert.equal(await hash(p), h, p);
for (const p of a.implementationRefs) await stat(new URL(p, root));
for (const k of [
  "all23NativeReadKinds",
  "exactNameSubdeviceSelectors",
  "noLegacyAliases",
  "typedSpecificDomainOutputs",
  "immutableSchemaTree",
  "rawOwnedBytesTextJson",
  "noInheritedUnitsOrClocks",
  "nativeNullZeroBooleanStrings",
  "hostAuthorizationProvider",
  "bounded401Opportunity",
  "noCookiesRedirectsOrActuation",
  "boundedOwnedHttpLifecycle",
  "lateCredentialsAndResponseFenced",
  "canonicalCommonApi",
  "optionalBackend",
])
  assert.equal(a.contract[k], true, k);
for (const k of ["mqttImplemented", "physicalEsphome"])
  assert.equal(a.contract[k], false, k);
const v = a.validation;
assert.equal(v.totalTests, 393);
assert.equal(v.nativeDomainExamples, 23);
assert.equal(v.strictConsumerHints, true);
assert.equal(v.commonFactoryBindings, 307);
const proof = (p) => {
  for (const k of [
    "all23NativeReadKinds",
    "exactNameSubdeviceSelectors",
    "nativeZeroNullBooleanString",
    "noInheritedUnitsOrClocks",
    "ownedBytesAndSource",
    "setupGuideAndCommonGetters",
    "noImplicitPollingOrActuation",
    "boundedOwnedCleanup",
  ])
    assert.equal(p[k], true, k);
  assert.equal(p.optionalBackendInstalled, false);
  assert.equal(p.physicalEsphome, false);
};
proof(v.network.node);
proof(v.network.browser);
proof(v.installed.proof);
assert.equal(v.network.node.actualHttp, true);
assert.equal(v.network.browser.actualHttp, true);
assert.equal(v.network.browser.actualModuleWorker, true);
for (const k of [
  "actualLoopbackHttp",
  "readOnly58Gets",
  "noCookieForwarding",
  "basicHeaderSupplied",
  "testProtocolPeerOnly",
])
  assert.equal(v.network[k], true, k);
for (const k of [
  "authenticatedWorkerHttp",
  "unauthorizedRejected",
  "currentAndProfileNativeKinds",
  "originalWireBytesAndSource",
  "unlistedActuationDenied",
  "cleanClose",
])
  assert.equal(v.http[k], true, k);
assert.equal(v.installed.offlineTarballInstall, "passed");
assert.deepEqual(v.installed.installedPackages, ["health-codec"]);
assert.equal(v.installed.optionalBackendsInstalled, false);
assert.equal(v.installed.workspaceLinks, false);
assert.equal(v.installed.proof.strictInstalledDeclarations, true);
assert.deepEqual(
  v.bundle.modules.slice().sort(),
  [
    "dist/api/index.js",
    "dist/local/esphome/error.js",
    "dist/local/esphome/web.js",
  ].sort(),
);
assert.ok(v.bundle.bytes < 30000);
for (const k of [
  "nativeTcpNoise",
  "sse",
  "mqtt",
  "otherIntegrations",
  "nativeBackend",
])
  assert.equal(v.bundle[k], false, k);
for (const name of [
  "health-codec-integration-backlog",
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual((await read("docs/" + name + ".json")).esphome_work, a);
const b = await read("docs/health-codec-integration-backlog.json");
assertPriorityReached(b.priority_plan, 10);
const t = b.priority_plan.priorities
  .find((p) => p.number === 10)
  .targets.find((t) => t.id === "esphome");
assert.equal(t.status, "implemented");
assert.equal(t.work_ref, "esphome_work");
assert.deepEqual(t.increments, a.increments);
const pkg = await read("packages/health-codec/package.json");
assert.ok(pkg.exports["./local/esphome/web"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
const icon = (
  await read("packages/health-codec/assets/icons/source-manifest.json")
).find((i) => i.file === "esphome.svg");
assert.equal(icon.license, "CC0-1.0");
assert.equal(
  await hash("packages/health-codec/assets/icons/esphome.svg"),
  icon.sha256,
);
await checkEsphomeEvents(a, read);
await checkEsphomeNative(a, read);
await checkEsphomeTransport(a, read);
await checkEsphomeDevice(a, read);
await checkEsphomeFinal(a, read);
console.log(
  JSON.stringify({
    priority: 10,
    target: "esphome",
    selectedReview: "4/4",
    checks: 393,
    affectedTests: 58,
    physicalEsphome: false,
    next: "browser-mobile-haptics",
  }),
);
