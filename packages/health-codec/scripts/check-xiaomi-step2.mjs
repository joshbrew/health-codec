import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { assertPriorityReached } from './assert-priority-reached.mjs';
import { xiaomiHeartRateModels } from '../dist/local/xiaomi/heart-rate.js';
const root = new URL('../../../', import.meta.url), read = async p => JSON.parse(await readFile(new URL(p, root), 'utf8'));
const a = await read('packages/health-codec/evidence/audits/xiaomi-step2-audit.json');assert.equal(a.status, 'in_progress');assert.equal(a.completedSteps, 2);assert.equal(a.totalSteps, 3);assert.equal(a.selectedBaselineComplete, false);assert.equal(a.increments[1].status, 'implemented');assert.equal(a.increments[2].status, 'in_progress');
assert.deepEqual(a.source, await read('packages/health-codec/src/integrations/xiaomi/local-source.json'));assert.deepEqual(a.contract.models, [...xiaomiHeartRateModels]);assert.equal(a.contract.models.length, 6);
for (const [p, digest] of Object.entries({ ...a.runtimeContractHashes, ...a.sourceManifestHashes })) {
  const actual = createHash('sha256').update(await readFile(new URL(p, root))).digest('hex');
  if (actual === digest) continue;
  // The final route audit explicitly supersedes this owned metadata snapshot,not runtime/source contracts.
  assert.equal(p, 'packages/health-codec/src/integrations/xiaomi/integration.json');
  const final = await read('packages/health-codec/evidence/audits/xiaomi-final-audit.json');
  assert.equal(final.previous, 'packages/health-codec/evidence/audits/xiaomi-step2-audit.json');assert.equal(final.priorSourceManifestHashes[p], digest);assert.equal(final.sourceManifestHashes[p], actual);
}
for (const p of a.implementationRefs) await stat(new URL(p, root));
for (const k of ['missingConfirmationBeforeRadio', 'canonicalStandardDecoder', 'sharedCallbackLifecycle', 'injectedCapacitor', 'hostReceiptClock', 'existingWearImplementationReused', 'nativeBigintClockRetained', 'nativeCloseReportRetained', 'skippedBatchSemanticsDocumented', 'routeTcxDocumented']) assert.equal(a.contract[k], true, k);
for (const k of ['rrGuaranteed', 'rawPpg', 'privateWrites', 'vendorPacketCapture', 'modelIdentityVerified', 'newWearBackend', 'healthServicesBackendAdded', 'allModelsWearOs', 'newRecordFormat', 'dedicatedTcxParser', 'accountArchiveSchemaEstablished', 'physicalValidation']) assert.equal(a.contract[k], false, k);
const v = a.validation;assert.equal(v.totalTests, 112);assert.equal(v.newTests, 12);assert.equal(v.newBroadcastTests, 9);assert.equal(v.newWearRouteTests, 3);assert.equal(v.affectedTests, 100);assert.equal(v.failures, 0);assert.equal(v.skipped, 0);assert.equal(v.strictHints, true);assert.equal(v.coreBuild, true);assert.equal(v.nativeBackendRebuilt, false);
for (const r of [v.browser, v.installed.proof]) for (const k of ['modelSettingGuidance', 'canonicalStandardDecoder', 'nativeBpmRrContactEnergy', 'hostReceiptClock', 'cleanClose', 'syntheticStandardService']) assert.equal(r[k], true, k);
assert.equal(v.browser.actualModuleWorker, true);assert.equal(v.installed.offlineTarballInstall, 'passed');assert.deepEqual(v.installed.installedPackages, ['health-codec']);assert.equal(v.installed.optionalBackendsInstalled, false);assert.equal(v.installed.proof.isolatedWearEntry, true);assert.equal(v.installed.proof.wearConstructionInert, true);
for (const k of ['authenticatedWorkerHttp', 'unauthorizedRejected', 'hostPinnedDevice', 'canonicalNativeFields', 'cleanClose']) assert.equal(v.http[k], true, k);
assert.equal(v.bundle.bytes, 18749);assert.equal(v.wearBundle.bytes, 11842);assert.deepEqual(v.bundle.modules.slice().sort(), ['dist/api/index.js', 'dist/api/local.js', 'dist/local/index.js', 'dist/local/xiaomi/heart-rate.js']);assert.deepEqual(v.wearBundle.modules.slice().sort(), ['dist/api/index.js', 'dist/api/local.js', 'dist/local/wear/device.js']);
for (const k of ['otherDeviceProfiles', 'phoneHistory', 'wearBackend', 'capacitorRuntime', 'proprietarySdk']) assert.equal(v.bundle[k], false, k);for (const k of ['aggregateLocalSources', 'otherDeviceProfiles', 'nativeSdk', 'capacitorRuntime']) assert.equal(v.wearBundle[k], false, k);
for (const name of ['health-codec-integration-backlog', 'device-coverage-inventory', 'device-api-progress', 'health-codec-typed-unified-progress']) assert.deepEqual((await read('docs/' + name + '.json')).xiaomi_local_work, a);
const b = await read('docs/health-codec-integration-backlog.json');assertPriorityReached(b.priority_plan, 10);const t = b.priority_plan.priorities.find(p => p.number === 10).targets.find(t => t.id === 'xiaomi');assert.equal(t.increments[1].status, 'implemented');
const pkg = await read('packages/health-codec/package.json');assert.ok(pkg.exports['./local/xiaomi/heart-rate']);assert.ok(pkg.exports['./local/wear/device']);assert.ok(pkg.files.includes('evidence/audits/xiaomi-step2-audit.json'));assert.deepEqual(pkg.dependencies ?? {}, {});assert.deepEqual(pkg.optionalDependencies ?? {}, {});
console.log(JSON.stringify({ priority: 10, target: 'xiaomi', completed: '2/3', checks: 112, physicalXiaomi: false, next: a.next }));
