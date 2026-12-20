import{runInstalledPackageProof}from'./installed-package-proof.mjs';import{writeFile}from'node:fs/promises';
const evidence=await runInstalledPackageProof({name:'senso-device',typecheck:true,files:[['senso-device-installed.mjs','proof.mjs'],['senso-device-proof.mjs','flow.mjs'],['senso-output-proof.mjs','output-flow.mjs'],['senso-device-types.ts','consumer.ts']]});
if(process.env.HEALTH_CODEC_SENSO_DEVICE_INSTALLED_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_SENSO_DEVICE_INSTALLED_EVIDENCE,JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify(evidence));
