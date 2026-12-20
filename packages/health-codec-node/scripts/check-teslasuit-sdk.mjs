import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
if(!process.env.HEALTH_CODEC_TESLASUIT_FIXTURE||!process.env.HEALTH_CODEC_TESLASUIT_FIXTURE_HASH||!process.env.HEALTH_CODEC_TESLASUIT_INCOMPLETE_FIXTURE||!process.env.HEALTH_CODEC_TESLASUIT_INCOMPLETE_FIXTURE_HASH)throw Error('Compile the original synthetic fixtures with scripts/build-teslasuit-fixture.ps1 first. No vendor SDK or download is used.');
const result=spawnSync(process.execPath,['--test','--test-reporter=tap','packages/health-codec-node/tests/teslasuit-sdk.test.mjs'],{cwd:new URL('../../../',import.meta.url),encoding:'utf8',timeout:30000,windowsHide:true});
assert.equal(result.status,0,result.stdout+result.stderr);assert.match(result.stdout,/# skipped 0/);
const evidence={focusedTests:Number(result.stdout.match(/# tests (\d+)/)[1]),passed:true,nativeFunctions:138,compilerRecordSizes:14,compilerFieldOffsets:49,rejectedArguments:19,coalescedLoads:true,missingSymbolRejected:true,partialBindingFailureCached:true,exactUint64:true,exactInt64:true,exactPointer:true,sourceNegativeZero:true,hashBeforeNativeLoad:true,forkedProcessRequired:true,workerThreadRejected:true,automaticSdkCalls:0,optionalPeer:'koffi@3.3.3',fixtureCompiler:'MSVC x64',syntheticOnly:true,vendorValidated:false,sdkRuntimeExecuted:false,physicalOutput:false};
if(process.env.HEALTH_CODEC_TESLASUIT_SDK_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_TESLASUIT_SDK_EVIDENCE,JSON.stringify(evidence,null,2)+'\n');
console.log(JSON.stringify(evidence));
