import assert from "node:assert/strict";
export async function checkEsphomeDevice(a, read) {
  assert.ok(a.completedSteps >= 3);
  assert.equal(a.contract.nativeCommonDeviceImplemented, true);
  assert.deepEqual(
    a.deviceSource,
    await read(
      "packages/health-codec/src/integrations/esphome/device-source.json",
    ),
  );
  const v = a.validation.nativeDevice;
  assert.equal(v.focusedTests, 52);
  assert.equal(v.schemaDiscoveryKinds, 27);
  assert.equal(v.schemaDataKinds, 25);
  assert.equal(v.metadataOnlyKinds, 2);
  assert.equal(v.stockEntityKinds, 25);
  assert.deepEqual(v.schemaCompatibilityOnly, ["siren"]);
  assert.equal(v.strictConsumerHints, true);
  assert.equal(v.commonFactoryBindings, 307);
  const proof = (p) => {
    for (const k of [
      "selectedNativeGetters",
      "metadataUnitsSeparate",
      "nativeZeroFalseEmpty",
      "catalogAndServices",
      "fullNativeSession",
      "commonReplayAndLiveCallback",
      "ownedCleanup",
    ])
      assert.equal(p[k], true, k);
    assert.equal(p.optionalBackendsInstalled, false);
    assert.equal(p.physicalEsphome, false);
  };
  for (const k of [
    "ownerImportInert",
    "ownerExcludesCommonRuntime",
    "commonBridgeOnlyWhenSelected",
  ])
    assert.equal(v.lazy[k], true, k);
  assert.equal(v.lazy.externalBackendsInstalled, false);
  proof(v.worker);
  assert.equal(v.worker.actualNodeWorker, true);
  assert.equal(v.worker.independentNoisePeer, true);
  for (const k of [
    "authenticatedWorkerHttp",
    "unauthorizedRejected",
    "nativeGettersAndCatalog",
    "nativeWireBytesAndSource",
    "metadataUnitsSeparate",
    "unlistedActuationDenied",
    "cleanClose",
    "independentNoisePeer",
  ])
    assert.equal(v.http[k], true, k);
  assert.equal(v.http.physicalEsphome, false);
  proof(v.installed.proof);
  assert.equal(v.installed.offlineTarballInstall, "passed");
  assert.deepEqual(v.installed.installedPackages, [
    "health-codec",
    "health-codec-node",
  ]);
  assert.equal(v.installed.optionalBackendsInstalled, false);
  assert.equal(v.installed.workspaceLinks, false);
  assert.equal(v.installed.proof.strictInstalledDeclarations, true);
  const old = await read(a.previousNativeTransportAudit);
  assert.equal(old.completedSteps, 2);
  assert.equal(old.validation.totalTests, 335);
  for (const name of [
    "health-codec-integration-backlog",
    "device-coverage-inventory",
    "device-api-progress",
    "health-codec-typed-unified-progress",
  ])
    assert.deepEqual(
      (await read("docs/" + name + ".json")).esphome_native_transport_work,
      old,
    );
  const pkg = await read("packages/health-codec-node/package.json");
  assert.ok(pkg.exports["./esphome/device"]);
  assert.ok(pkg.exports["./esphome/session"]);
}
