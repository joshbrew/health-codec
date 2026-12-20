import {writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {runInstalledPackageProof} from './installed-package-proof.mjs';
const pythonPath=process.env.HEALTH_CODEC_OPENHAPTICS_PYTHON;
if(!pythonPath)throw Error('Set HEALTH_CODEC_OPENHAPTICS_PYTHON to an explicit existing interpreter');
const binary=(name,env)=>pathToFileURL(resolve(process.env[env]??'.temp/openhaptics-final-native/'+name)).href;
const result=await runInstalledPackageProof({name:'openhaptics-common',packages:['health-codec','health-codec-node'],pythonPath,typecheck:true,files:[['openhaptics-device-installed.mjs','proof.mjs'],['openhaptics-device-proof.mjs','flow.mjs'],['openhaptics-device-types.ts','consumer.ts'],[binary('monitor.dll','HEALTH_CODEC_OPENHAPTICS_MONITOR'),'monitor.dll'],[binary('fixture.dll','HEALTH_CODEC_OPENHAPTICS_FIXTURE'),'fixture.dll']]});
if(process.env.HEALTH_CODEC_OPENHAPTICS_DEVICE_INSTALLED_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_OPENHAPTICS_DEVICE_INSTALLED_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
