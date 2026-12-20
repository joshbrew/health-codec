import assert from "node:assert/strict";
export async function checkEsphomeFinal(a, read) {
  assert.equal(a.status, "implemented");
  assert.equal(a.completedSteps, 4);
  assert.equal(a.selectedBaselineComplete, true);
  const source = await read(
    "packages/health-codec/src/integrations/esphome/final-source.json",
  );
  assert.deepEqual(a.finalSource, source);
  assert.equal(source.contractVersion, "2026.10.1");
  assert.equal(source.sources.length, 6);
  assert.ok(
    source.sources.every(
      (s) => s.ref === "2026.10.1" && s.url.includes("/2026.10.1/"),
    ),
  );
  const c = source.coverage;
  assert.equal(c.nativeApiMajor, 1);
  assert.equal(c.nativeApiMinor, 19);
  assert.equal(c.schemaDiscoveryKinds, 27);
  assert.equal(c.stockEnumeratedEntityKinds, 25);
  assert.deepEqual(c.schemaCompatibilityOnly, ["siren"]);
  assert.equal(c.webEntityKinds, 23);
  assert.equal(c.nativeShapes, 184);
  assert.equal(c.nativeFields, 882);
  assert.equal(source.camera.nativeLeaseMs, 5000);
  assert.equal(source.camera.ownedRenewalMs, 2000);
  assert.equal(source.camera.onlyExplicitStream, true);
  assert.equal(source.camera.singleRequestHasRenewal, false);
  assert.equal(source.camera.statsArePhysicalStatus, false);
  assert.match(source.permissions.logs, /clear saved crash diagnostics/);
  for (const v of Object.values(source.callbacks)) assert.equal(v, true);
  for (const k of [
    "runtimePythonRequired",
    "runtimeSdkRequired",
    "automaticFirmwareDownload",
    "automaticStatePolling",
    "automaticReconnect",
  ])
    assert.equal(source.backends[k], false);
  assert.deepEqual(source.backends.coreRuntimeDependencies, []);
  assert.deepEqual(source.backends.optionalNodeVendorDependencies, []);
  const v = a.validation.finalReview;
  assert.equal(v.focusedTests, 6);
  assert.equal(v.affectedTestsRerun, 58);
  assert.equal(v.affectedTestsPassed, 58);
  assert.equal(v.commonFactoryBindings, 307);
  assert.equal(v.physicalEsphome, false);
  for (const k of [
    "strictConsumerHints",
    "explicitCameraLeaseRenewal",
    "singleRequestHasNoRenewal",
    "closeStopsRenewal",
    "nativeObserverFilterBeforeCredits",
    "subscriberMutationBounded",
    "sourceModelPermissionSetupBackendMatrix",
  ])
    assert.equal(v[k], true, k);
  for (const k of [
    "finalModelPermissionSetupBackendReview",
    "explicitCameraLeaseRenewal",
    "nativeObserverFilterBeforeCredits",
    "deterministicSubscriberMutation",
    "nativeLogCrashSideEffectDocumented",
  ])
    assert.equal(a.contract[k], true, k);
  const old = await read(a.previousNativeDeviceAudit);
  assert.equal(old.completedSteps, 3);
  assert.equal(old.validation.totalTests, 387);
  assert.equal(old.selectedBaselineComplete, false);
  for (const name of [
    "health-codec-integration-backlog",
    "device-coverage-inventory",
    "device-api-progress",
    "health-codec-typed-unified-progress",
  ])
    assert.deepEqual(
      (await read("docs/" + name + ".json")).esphome_native_work,
      old,
    );
  assert.deepEqual(a.remaining, source.remaining);
  assert.equal(source.distribution.upstreamRuntimeBundled, false);
  assert.equal(source.distribution.testOraclesRuntimeDependencies, false);
}
