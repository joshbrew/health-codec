import {runInstalledPackageProof} from './installed-package-proof.mjs';
import {writeFile} from 'node:fs/promises';
const result=await runInstalledPackageProof({name:'actronika-final',typecheck:true,files:[['actronika-final-installed.mjs','proof.mjs'],['actronika-final-proof.mjs','actronika-final-proof.mjs'],['actronika-server-fixture.mjs','actronika-server-fixture.mjs'],['actronika-server-types.ts','consumer.ts']]});
if(process.env.HEALTH_CODEC_ACTRONIKA_FINAL_INSTALLED_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_ACTRONIKA_FINAL_INSTALLED_EVIDENCE,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));
