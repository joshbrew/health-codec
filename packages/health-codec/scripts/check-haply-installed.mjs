import {writeFile} from 'node:fs/promises';
import {runInstalledPackageProof} from '../../health-codec-node/scripts/installed-package-proof.mjs';
const result=await runInstalledPackageProof({name:'haply',packages:['health-codec'],typecheck:true,testRoot:new URL('../tests/',import.meta.url),files:[['haply-installed.mjs','proof.mjs'],['haply-proof.mjs','flow.mjs'],['haply-installed-types.ts','consumer.ts']]});
if(process.env.HEALTH_CODEC_HAPLY_INSTALLED_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_HAPLY_INSTALLED_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
