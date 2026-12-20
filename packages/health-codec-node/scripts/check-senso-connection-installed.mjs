import{runInstalledPackageProof}from'./installed-package-proof.mjs';import{writeFile}from'node:fs/promises';
const evidence=await runInstalledPackageProof({name:'senso-connection',typecheck:true,files:[['senso-connection-installed.mjs','proof.mjs'],['senso-connection-proof.mjs','flow.mjs'],['senso-connection-types.ts','consumer.ts']]});
if(process.env.HEALTH_CODEC_SENSO_CONNECTION_INSTALLED_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_SENSO_CONNECTION_INSTALLED_EVIDENCE,JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify(evidence));
