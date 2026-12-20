import {runInstalledPackageProof} from '../../health-codec-node/scripts/installed-package-proof.mjs';
import {writeFile} from 'node:fs/promises';
const result=await runInstalledPackageProof({name:'senso',packages:['health-codec'],typecheck:true,testRoot:new URL('../tests/',import.meta.url),files:[['senso-installed.mjs','proof.mjs'],['senso-proof.mjs','flow.mjs'],['senso-types.ts','consumer.ts']]});
if(process.env.HEALTH_CODEC_SENSO_INSTALLED_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_SENSO_INSTALLED_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
