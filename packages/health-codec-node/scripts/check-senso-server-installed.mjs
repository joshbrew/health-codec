import{runInstalledPackageProof}from'./installed-package-proof.mjs';import{writeFile}from'node:fs/promises';
const evidence=await runInstalledPackageProof({name:'senso-server',typecheck:true,files:[['senso-server-installed.mjs','proof.mjs'],['senso-server-proof.mjs','flow.mjs'],['senso-server-peer.mjs','senso-server-peer.mjs'],['senso-server-types.ts','consumer.ts']]});
if(process.env.HEALTH_CODEC_SENSO_SERVER_INSTALLED_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_SENSO_SERVER_INSTALLED_EVIDENCE,JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify(evidence));
