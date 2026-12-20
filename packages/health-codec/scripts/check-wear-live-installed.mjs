import{runInstalledPackageProof}from'../../health-codec-node/scripts/installed-package-proof.mjs';
import{writeFile}from'node:fs/promises';
const r=await runInstalledPackageProof({name:'wear-live',packages:['health-codec'],testRoot:new URL('../tests/',import.meta.url),files:[['wear-live-installed.mjs','proof.mjs'],['wear-live-proof.mjs','wear-live-proof.mjs'],['fixtures/wear-samsung-native.json','wear-samsung-native.json']]});
if(process.argv[2])await writeFile(process.argv[2],JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r));
