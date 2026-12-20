import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../../../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(new URL(p,root),'utf8'));
const a=read('packages/health-codec/evidence/audits/force-dimension-audit.json');assert.equal(a.completedSteps,4);assert.equal(a.activeStep,null);assert.equal(a.deviceBaselineComplete,true);assert.equal(a.stage3.validation.focusedTests,25);assert.equal(a.stage3.validation.affectedChecks,62);assert.equal(a.stage3.validation.combinedChecks,87);assert.equal(a.stage3.validation.actualModuleWorker,true);assert.equal(a.stage3.validation.installed.optionalBackendsInstalled,false);assert.equal(a.stage3.validation.installed.strictInstalledDeclarations,true);assert.equal(a.stage3.validation.installed.proof.commonSetupProfileAndGetters,true);assert.equal(a.stage3.validation.installed.proof.vendorSdkLoaded,false);
for(const [p,h] of Object.entries(a.runtimeContractHashes))assert.equal(createHash('sha256').update(fs.readFileSync(new URL(p,root))).digest('hex'),h,p);
for(const name of ['health-codec-integration-backlog','device-coverage-inventory','device-api-progress','health-codec-typed-unified-progress'])assert.deepEqual(read('docs/'+name+'.json').force_feedback_work.forceDimension,a);
const {forceDimensionDevice}=await import('../src/force-dimension-device.mjs');assert.equal(typeof forceDimensionDevice,'function');
console.log(JSON.stringify({priority:10,candidate:'force-dimension',stage:'4/4',component:'common-device-workflow',commonFactory:'forceDimensionDevice',deviceChecks:25,affectedChecks:62,actualModuleWorker:true,installedWithoutOptionalBackends:true,vendorSdkLoaded:false,next:'openhaptics source audit'}));
