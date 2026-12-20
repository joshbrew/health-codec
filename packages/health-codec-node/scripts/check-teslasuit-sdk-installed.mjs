import {runInstalledPackageProof} from './installed-package-proof.mjs';
import {writeFile} from 'node:fs/promises';
const result=await runInstalledPackageProof({name:'teslasuit-sdk',typecheck:true,files:[['teslasuit-sdk-installed.mjs','proof.mjs'],['teslasuit-sdk-missing-peer.mjs','missing-peer.mjs'],['teslasuit-installed-types.ts','consumer.ts'],['teslasuit-sdk-types.ts','teslasuit-sdk-types.ts'],['teslasuit-streams-types.ts','teslasuit-streams-types.ts'],['teslasuit-host-types.ts','teslasuit-host-types.ts'],['teslasuit-output-types.ts','teslasuit-output-types.ts'],['teslasuit-process-types.ts','teslasuit-process-types.ts']]});
if(process.env.HEALTH_CODEC_TESLASUIT_SDK_INSTALLED_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_TESLASUIT_SDK_INSTALLED_EVIDENCE,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));
