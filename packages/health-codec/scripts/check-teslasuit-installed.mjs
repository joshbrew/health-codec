import {runInstalledPackageProof} from '../../health-codec-node/scripts/installed-package-proof.mjs';
import {writeFile} from 'node:fs/promises';
const result=await runInstalledPackageProof({name:'teslasuit',packages:['health-codec'],typecheck:true,testRoot:new URL('../tests/',import.meta.url),files:[['teslasuit-installed.mjs','proof.mjs'],['teslasuit-proof.mjs','teslasuit-proof.mjs'],['fixtures/teslasuit.mjs','fixtures/teslasuit.mjs'],['teslasuit-device-proof.mjs','teslasuit-device-proof.mjs'],['fixtures/teslasuit-device.mjs','fixtures/teslasuit-device.mjs'],['../../health-codec-node/tests/teslasuit-types.ts','consumer.ts'],['../../health-codec-node/tests/teslasuit-device-types.ts','teslasuit-device-types.ts']]});
if(process.env.HEALTH_CODEC_TESLASUIT_INSTALLED_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_TESLASUIT_INSTALLED_EVIDENCE,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));
