import {writeFile} from 'node:fs/promises';
import {runInstalledPackageProof} from '../../health-codec-node/scripts/installed-package-proof.mjs';
const result=await runInstalledPackageProof({name:'novint-falcon',packages:['health-codec'],typecheck:true,testRoot:new URL('../tests/',import.meta.url),files:[['novint-falcon-installed.mjs','proof.mjs'],['novint-falcon-proof.mjs','flow.mjs'],['novint-falcon-types.ts','consumer.ts']]});
if(process.env.HEALTH_CODEC_NOVINT_INSTALLED_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_NOVINT_INSTALLED_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
