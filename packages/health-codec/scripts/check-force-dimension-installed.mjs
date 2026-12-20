import {writeFile} from 'node:fs/promises';
import {runInstalledPackageProof} from '../../health-codec-node/scripts/installed-package-proof.mjs';
const result=await runInstalledPackageProof({name:'force-dimension',packages:['health-codec'],typecheck:true,testRoot:new URL('../tests/',import.meta.url),files:[['force-dimension-installed.mjs','proof.mjs'],['force-dimension-proof.mjs','flow.mjs'],['force-dimension-installed-types.ts','consumer.ts']]});
if(process.env.HEALTH_CODEC_FORCE_DIMENSION_INSTALLED_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_FORCE_DIMENSION_INSTALLED_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
