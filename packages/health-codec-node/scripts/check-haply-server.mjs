import assert from'node:assert/strict';import{readFile,stat}from'node:fs/promises';import{createHash}from'node:crypto';
const root=new URL('../../../',import.meta.url),read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
const a=await read('packages/health-codec/evidence/audits/haply-audit.json');assert.equal(a.completedSteps,4);assert.equal(a.deviceBaselineComplete,true);assert.equal(a.controlOutputImplemented,false);assert.equal(a.stage4.status,'implemented');
assert.equal(a.stage4.validation.focusedTests,102);assert.equal(a.stage4.validation.haplyServerTests,11);assert.equal(a.stage4.validation.sharedResourceTests,3);assert.equal(a.stage4.validation.browser.moduleWorker,true);assert.equal(a.stage4.validation.installed.optionalBackendsInstalled,false);
assert.deepEqual(a.stage4.validation.installed.installedPackages,['health-codec','health-codec-node']);
for(const[p,h]of Object.entries(a.runtimeContractHashes))assert.equal(createHash('sha256').update(await readFile(new URL(p,root))).digest('hex'),h,p);
for(const p of a.implementationRefs)await stat(new URL(p,root));
const active=(await read('docs/health-codec-integration-backlog.json')).force_feedback_work.activeCandidate;
for(const name of ['health-codec-integration-backlog','device-coverage-inventory','device-api-progress','health-codec-typed-unified-progress']){const j=await read('docs/'+name+'.json');assert.deepEqual(j.force_feedback_work.haply,a);assert.equal(j.force_feedback_work.activeCandidate,active);}
console.log(JSON.stringify({priority:10,candidate:'haply',selectedMonitoring:'4/4',focusedTests:102,managedOutput:'source-gated',physicalDevice:false,next:active}));
