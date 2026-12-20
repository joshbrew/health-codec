import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {assertPriorityReached} from './assert-priority-reached.mjs';
const core=new URL('../',import.meta.url),root=new URL('../../../',import.meta.url),read=async(p,b=core)=>JSON.parse(await readFile(new URL(p,b),'utf8'));
const a=await read('evidence/audits/circular-audit.json'),b=await read('docs/health-codec-integration-backlog.json',root),pkg=await read('package.json'),ring=await read('evidence/audits/ringconn-audit.json');
assert.equal(a.completedSteps,3);assert.equal(a.totalSteps,3);assert.equal(a.selectedBaselineComplete,true);assert.ok(a.increments.every(i=>i.status==='implemented'));
for(const k of ['businessApiImplemented','vendorSdkLoaded','csvSchemaInvented','directBleImplemented','rawEcgInferred','hrvConverted','temperatureTypeInferred','physicalRingAccepted'])assert.equal(a[k],false);
const c=a.contract;for(const k of ['sharedSourceCoordinator','canonicalNativePageOperation','canonicalMetricPageTypes','explicitPublisherSelection','explicitObservedTemperature','unalteredNativeApi','inertSetup','noBackgroundPolling'])assert.equal(c[k],true);
assert.deepEqual(c.defaultMetrics,['sleep','heartRate']);assert.deepEqual(c.hrvRecords,{healthkit:'hrvSdnn','health-connect':'hrvRmssd'});
const v=a.validation;assert.equal(v.newTests,12);assert.equal(v.affectedTests,64);assert.equal(v.totalTests,76);assert.equal(v.skipped,0);assert.equal(v.strictBuildAndHints,true);
assert.equal(v.browser.actualModuleWorker,true);assert.equal(v.http.authenticatedWorkerHttp,true);assert.equal(v.http.unauthorizedRejected,true);assert.equal(v.installed.offlineTarballInstall,'passed');assert.deepEqual(v.installed.installedPackages,['health-codec']);assert.equal(v.installed.optionalBackendsInstalled,false);
for(const name of ['circular','ringconn']){for(const k of ['otherDeviceProfiles','nativeBackends','capacitorRuntime'])assert.equal(v.bundles[name][k],false);assert.ok(v.bundles[name].modules.includes('dist/api/health-store-profile.js'));assert.ok(!v.bundles[name].modules.includes(`dist/local/${name==='circular'?'ringconn':'circular'}.js`));}
for(const [p,h]of Object.entries(a.runtimeContractHashes))assert.equal(createHash('sha256').update(await readFile(new URL(p,root))).digest('hex'),h,p);
assert.equal(ring.sharedCoordinatorAudit,'packages/health-codec/evidence/audits/circular-audit.json');
for(const name of ['health-codec-integration-backlog','device-coverage-inventory','device-api-progress','health-codec-typed-unified-progress']){const mirror=await read('docs/'+name+'.json',root);assert.deepEqual(mirror.circular_work,a);assert.deepEqual(mirror.ringconn_work,ring);}
assertPriorityReached(b.priority_plan,10);assert.equal(b.priority_plan.priorities.find(p=>p.number===10).targets.find(t=>t.id==='circular').status,'implemented');
assert.ok(pkg.exports['./local/circular']);assert.ok(pkg.files.includes('evidence/audits/circular-audit.json'));assert.deepEqual(pkg.dependencies??{},{});assert.deepEqual(pkg.optionalDependencies??{},{});
for(const p of a.implementationRefs)await stat(new URL(p,root));
console.log(JSON.stringify({priority:10,candidate:'circular',selectedStoreScope:'3/3',checks:76,businessApi:false,csv:false,physicalRing:false,next:b.priority_plan.active_target}));
