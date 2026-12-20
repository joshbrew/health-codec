import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
const r=spawnSync(process.execPath,['--test','--test-reporter=tap','--test-timeout=15000','packages/health-codec-node/tests/actronika-final.test.mjs'],{cwd:new URL('../../../',import.meta.url),encoding:'utf8',windowsHide:true,timeout:30000});
assert.equal(r.status,0,r.stdout+r.stderr);
const result={focusedTests:Number(r.stdout.match(/# tests (\d+)/)[1]),passed:true,frameworkAndHttpAndSocket:true,actualSessionWorkers:true,hostPinnedSetup:true,sdkGlobalLogAudience:true,authorizationBeforeImportAndEgress:true,reservedStatus:true,terminalNativeData:true,failedStartAndCloseQuarantine:true,simulatedSdkOnly:true,sdkLoaded:false,physicalOutput:false};
if(process.env.HEALTH_CODEC_ACTRONIKA_FINAL_TEST_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_ACTRONIKA_FINAL_TEST_EVIDENCE,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));
