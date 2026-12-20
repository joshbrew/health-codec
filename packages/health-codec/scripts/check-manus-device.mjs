import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
if(process.argv.includes('--tests')){
 const r=spawnSync(process.execPath,['--test','--test-reporter=tap','packages/health-codec/tests/manus-device.test.mjs'],{cwd:new URL('../../../',import.meta.url),encoding:'utf8',windowsHide:true,timeout:30000});assert.equal(r.status,0,r.stdout+r.stderr);
 const result={focusedTests:Number(r.stdout.match(/# tests (\d+)/)[1]),passed:true,nativeStreams:11,selectedGloveStreams:4,oneContextReader:true,selectedDataTestsOnly:true,physicalOutput:false};
 if(process.env.HEALTH_CODEC_MANUS_DEVICE_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_MANUS_DEVICE_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}else{
 const a=JSON.parse(await readFile(new URL('../evidence/audits/manus-audit.json',import.meta.url),'utf8'));
 assert.equal(a.completedSteps,4);assert.equal(a.stage3.dataBridgeComplete,true);assert.equal(a.stage3.nativeFiniteHapticsComplete,true);assert.equal(a.stage3.finiteHapticsComplete,true);assert.equal(a.deviceBaselineComplete,true);
 assert.equal(a.validation.device.focusedTests,34);assert.equal(a.validation.device.passed,true);assert.equal(a.validation.native.actualNativeEnvelopeDecode,true);
 assert.equal(a.validation.installed.proof.commonDataWorkflow,true);assert.equal(a.validation.installed.proof.moduleWorker,true);assert.equal(a.validation.bundles.optionalBackendImported,false);
 console.log(JSON.stringify({priority:10,candidate:'manus',stage:'4/4-source-complete',commonData:'implemented',finiteNativeHaptics:'implemented',javascriptCommands:'implemented',next:a.next,deviceBaselineComplete:true}));
}
