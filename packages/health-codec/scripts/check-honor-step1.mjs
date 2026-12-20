import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {assertPriorityReached} from './assert-priority-reached.mjs';
import {assertHonorContract} from './assert-honor-contract.mjs';
const root=new URL('../../../',import.meta.url),read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
const a=await read('packages/health-codec/evidence/audits/honor-step1-audit.json');assert.equal(a.completedSteps,1);assert.equal(a.totalSteps,3);assert.equal(a.status,'in_progress');assert.deepEqual(a.source,await read('packages/health-codec/src/integrations/honor/source.json'));
for(const [p,digest]of Object.entries(a.runtimeContractHashes))await assertHonorContract(p,digest);
for(const p of a.implementationRefs)await stat(new URL(p,root));
assert.equal(a.contract.nativeReadRoutes,4);assert.equal(a.contract.sampleSelectors,9);assert.equal(a.contract.statisticSelectors,8);assert.equal(a.contract.healthSelectors,2);assert.equal(a.contract.workoutSelectors,5);
for(const k of ['nativeApi','hostOnlySigningSecret','lazyWebCryptoKey','hostContextPerCall','requestIdentityNotPublic','preservesNativeBodyAndHeaders','preservesSourceClocksUnits','unknownSchemasNotGuessed','boundedTraversal','abortFence'])assert.equal(a.contract[k],true,k);
for(const k of ['automaticLogin','automaticRefresh','poller','nativeSdk','actualAccount','physicalValidation'])assert.equal(a.contract[k],false,k);
const v=a.validation;assert.equal(v.newTests,15);assert.equal(v.affectedTests,30);assert.equal(v.totalTests,45);assert.equal(v.failures,0);assert.equal(v.skipped,0);assert.equal(v.strictConsumerHints,true);assert.equal(v.coreBuild,true);
for(const r of [v.browser,v.installed.proof]){for(const k of ['signedNativeRead','commonGetter','nativeIdentity','zeroNullExtensions','sourceClockPreserved','inertSetup'])assert.equal(r[k],true,k);assert.equal(r.actualAccount,false);assert.equal(r.actualDevice,false);assert.equal(r.backendLoaded,false);}
assert.equal(v.browser.actualModuleWorker,true);assert.equal(v.installed.offlineTarballInstall,'passed');assert.deepEqual(v.installed.installedPackages,['health-codec']);assert.equal(v.installed.optionalBackendsInstalled,false);assert.equal(v.bundle.bytes,13492);assert.deepEqual(v.bundle.modules.slice().sort(),['dist/api/index.js','dist/cloud/honor.js','dist/cloud/index.js']);for(const k of ['otherDeviceProfiles','nativeSdk','httpBackend','cloudStoreBackend','forcedDependency'])assert.equal(v.bundle[k],false,k);
for(const name of ['health-codec-integration-backlog','device-coverage-inventory','device-api-progress','health-codec-typed-unified-progress'])assert.deepEqual((await read('docs/'+name+'.json')).honor_cloud_reads_work,a);
const b=await read('docs/health-codec-integration-backlog.json');assertPriorityReached(b.priority_plan,10);const t=b.priority_plan.priorities.find(p=>p.number===10).targets.find(t=>t.id==='honor');
if(t.work_ref!=='honor_cloud_reads_work'){const next=await read('packages/health-codec/evidence/audits/honor-step2-audit.json');assert.ok(['honor_account_work','honor_final_work'].includes(t.work_ref));assert.equal(next.previous,'packages/health-codec/evidence/audits/honor-step1-audit.json');assert.deepEqual(next.preservedReadContractHashes,a.runtimeContractHashes);if(t.work_ref==='honor_final_work')assert.equal((await read('packages/health-codec/evidence/audits/honor-final-audit.json')).previous,'packages/health-codec/evidence/audits/honor-step2-audit.json');}
assert.equal(t.increments[0].status,'implemented');
const pkg=await read('packages/health-codec/package.json');assert.ok(pkg.exports['./cloud/honor']);assert.ok(pkg.files.includes('evidence/audits/honor-step1-audit.json'));assert.deepEqual(pkg.dependencies??{},{});assert.deepEqual(pkg.optionalDependencies??{},{});
console.log(JSON.stringify({priority:10,target:'honor',selectedReview:'1/3',checks:45,actualAccount:false,next:a.next}));
