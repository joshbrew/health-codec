import{writeFile}from'node:fs/promises';
import{runInstalledPackageProof}from'../../health-codec-node/scripts/installed-package-proof.mjs';
const r=await runInstalledPackageProof({name:'oneplus',packages:['health-codec'],testRoot:new URL('../tests/',import.meta.url),files:[['oneplus-installed.mjs','proof.mjs'],['oneplus-proof.mjs','oneplus-proof.mjs']]});if(process.argv[2])await writeFile(process.argv[2],JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r));
