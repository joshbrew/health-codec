import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
if(!process.env.HEALTH_CODEC_TESLASUIT_PROCESS_FIXTURES)throw Error('Build original synthetic fixtures with build-teslasuit-fixture.ps1 -ProcessFixtures first.');
const result=spawnSync(process.execPath,['--test','--test-reporter=tap','--test-timeout=25000','packages/health-codec-node/tests/teslasuit-process.test.mjs'],{cwd:new URL('../../../',import.meta.url),encoding:'utf8',timeout:60000,windowsHide:true});
assert.equal(result.status,0,result.stdout+result.stderr);assert.match(result.stdout,/# skipped 0/);
const evidence={focusedTests:Number(result.stdout.match(/# tests (\d+)/)[1]),passed:true,actualForkedSdk:true,actualHttpAndSessionWorkers:true,actualSocket:true,mainThreadBootstrap:true,nineCallbackFamilies:true,exactUint64:true,sourceNegativeZero:true,boundedConsumerCredit:true,reservedNativeStatus:true,terminalBypassesSlowConsumer:true,exactAudienceBeforeFork:true,pinnedRemoteSetup:true,readonlyRemoteCommands:true,liveEgressAuthorization:true,observedExitRequired:true,originalNativeReceiptRetained:true,lateInitializationCleanup:true,failedStopQuarantines:true,forcedKillQuarantines:true,actualParentIpcLoss:true,unknownOutputRpcCloses:true,vendorValidated:false,sdkRuntimeExecuted:false,physicalOutput:false,syntheticOnly:true};
if(process.env.HEALTH_CODEC_TESLASUIT_PROCESS_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_TESLASUIT_PROCESS_EVIDENCE,JSON.stringify(evidence,null,2)+'\n');
console.log(JSON.stringify(evidence));
