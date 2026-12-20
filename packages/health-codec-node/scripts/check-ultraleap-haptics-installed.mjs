import {writeFile} from 'node:fs/promises';import {pathToFileURL} from 'node:url';import {resolve} from 'node:path';
import {runInstalledPackageProof} from './installed-package-proof.mjs';
const pythonPath=process.env.HEALTH_CODEC_ULTRALEAP_PYTHON;if(!pythonPath)throw Error('Set explicit HEALTH_CODEC_ULTRALEAP_PYTHON');
const fixture=pathToFileURL(resolve(process.env.HEALTH_CODEC_ULTRALEAP_DRIVER_FIXTURE??'.temp/ultraleap-native-fixture/driver.dll')).href;
const result=await runInstalledPackageProof({name:'ultraleap-haptics-native',packages:['health-codec','health-codec-node'],pythonPath,typecheck:true,files:[['ultraleap-haptics-installed.mjs','proof.mjs'],['ultraleap-haptics-proof.mjs','flow.mjs'],['ultraleap-haptics-types.ts','consumer.ts'],[fixture,'normal.dll']]});
if(process.env.HEALTH_CODEC_ULTRALEAP_HOST_INSTALLED_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_ULTRALEAP_HOST_INSTALLED_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
