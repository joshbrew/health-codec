import {writeFile} from 'node:fs/promises';
import {runInstalledPackageProof} from '../../health-codec-node/scripts/installed-package-proof.mjs';
const result=await runInstalledPackageProof({name:'openhaptics',packages:['health-codec'],typecheck:true,testRoot:new URL('../tests/',import.meta.url),files:[['openhaptics-installed.mjs','proof.mjs'],['openhaptics-proof.mjs','flow.mjs'],['openhaptics-installed-types.ts','consumer.ts']]});
if(process.env.HEALTH_CODEC_OPENHAPTICS_INSTALLED_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_OPENHAPTICS_INSTALLED_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
