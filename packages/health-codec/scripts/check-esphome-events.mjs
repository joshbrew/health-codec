import assert from "node:assert/strict";
export async function checkEsphomeEvents(a, read) {
  assert.deepEqual(
    a.eventSource,
    await read(
      "packages/health-codec/src/integrations/esphome/event-source.json",
    ),
  );
  assert.equal(a.eventSource.contractVersion, "2026.10.1");
  assert.equal(a.eventSource.distribution.webGetClientForced, false);
  for (const k of [
    "sseImplemented",
    "typedNativeStreamEvents",
    "configurationReadinessNotEntityCompletion",
    "metadataSeparateFromLatest",
    "logsExplicitOptIn",
    "strictIncrementalSse",
    "nativeIdRetryHintsOnly",
    "noAutomaticReconnectOrReplay",
    "boundedCacheChunksAndCallbackCredits",
    "preCreditFiltering",
    "taskYieldsForTimers",
    "boundedOwnedSseCleanup",
    "canonicalCommonStreams",
  ])
    assert.equal(a.contract[k], true, k);
  const e = a.validation.events;
  assert.equal(e.focusedTests, 51);
  assert.equal(e.nativeDomainExamples, 23);
  assert.equal(e.strictConsumerHints, true);
  const proof = (p) => {
    for (const k of [
      "all23NativeStreamKinds",
      "currentFormatSelectors",
      "nativeNullZeroAndRawLogs",
      "separateMetadataAndNativeClocks",
      "ownedBytesAndSource",
      "commonCachedGettersAndAwaitedCallbacks",
      "noPollingReconnectOrActuation",
      "boundedOwnedCleanup",
    ])
      assert.equal(p[k], true, k);
    assert.equal(p.optionalBackendsInstalled, false);
    assert.equal(p.physicalEsphome, false);
  };
  proof(e.network.node);
  proof(e.network.browser);
  proof(e.installed.proof);
  assert.equal(e.network.actualLoopbackSse, true);
  assert.equal(e.network.requests, 4);
  assert.equal(e.network.ownedStreamsClosed, 4);
  assert.equal(e.network.node.actualHttp, true);
  assert.equal(e.network.browser.actualHttp, true);
  assert.equal(e.network.browser.actualModuleWorker, true);
  for (const k of [
    "noCookieForwarding",
    "hostAuthorization",
    "testProtocolPeerOnly",
  ])
    assert.equal(e.network[k], true, k);
  for (const k of [
    "authenticatedWorkerHttp",
    "unauthorizedRejected",
    "currentAndLiveCacheNativeKinds",
    "originalWireBytesAndSource",
    "separateMetadata",
    "unlistedActuationDenied",
    "cleanClose",
  ])
    assert.equal(e.http[k], true, k);
  assert.equal(e.http.physicalEsphome, false);
  assert.equal(e.installed.offlineTarballInstall, "passed");
  assert.deepEqual(e.installed.installedPackages, ["health-codec"]);
  assert.equal(e.installed.optionalBackendsInstalled, false);
  assert.equal(e.installed.workspaceLinks, false);
  assert.equal(e.installed.proof.strictInstalledDeclarations, true);
  assert.deepEqual(
    e.bundle.modules.slice().sort(),
    [
      "dist/api/index.js",
      "dist/api/local.js",
      "dist/local/esphome/error.js",
      "dist/local/esphome/events.js",
    ].sort(),
  );
  assert.ok(e.bundle.bytes < 50000);
  for (const k of [
    "nativeTcpNoise",
    "webGetClient",
    "mqtt",
    "otherIntegrations",
    "nativeBackend",
  ])
    assert.equal(e.bundle[k], false, k);
  const old = await read(a.previousAudit);
  assert.equal(old.completedSteps, 1);
  assert.equal(old.validation.totalTests, 47);
  for (const name of [
    "health-codec-integration-backlog",
    "device-coverage-inventory",
    "device-api-progress",
    "health-codec-typed-unified-progress",
  ])
    assert.deepEqual(
      (await read("docs/" + name + ".json")).esphome_current_work,
      old,
    );
  const pkg = await read("packages/health-codec/package.json");
  assert.ok(pkg.exports["./local/esphome/events"]);
}
