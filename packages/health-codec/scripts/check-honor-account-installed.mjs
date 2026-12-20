import {writeFile} from 'node:fs/promises';
import {runInstalledPackageProof} from '../../health-codec-node/scripts/installed-package-proof.mjs';
const r=await runInstalledPackageProof({name:'honor-account',packages:['health-codec'],testRoot:new URL('../tests/',import.meta.url),files:[['honor-account-installed.mjs','proof.mjs'],['honor-account-proof.mjs','honor-account-proof.mjs']]});
if(process.argv[2])await writeFile(process.argv[2],JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r));
