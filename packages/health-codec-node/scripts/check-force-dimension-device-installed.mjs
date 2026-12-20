import {writeFile} from 'node:fs/promises';
import {runInstalledPackageProof} from './installed-package-proof.mjs';
const pythonPath=process.env.HEALTH_CODEC_FORCE_DIMENSION_PYTHON;
if(!pythonPath)throw Error('Set HEALTH_CODEC_FORCE_DIMENSION_PYTHON to an explicit existing interpreter');
const result=await runInstalledPackageProof({name:'force-dimension-common',packages:['health-codec','health-codec-node'],pythonPath,typecheck:true,files:[['force-dimension-device-installed.mjs','proof.mjs'],['force-dimension-device-proof.mjs','flow.mjs'],['force_dimension_fixture.py','fixture.py'],['force-dimension-device-installed-types.ts','consumer.ts']]});
if(process.env.HEALTH_CODEC_FORCE_DIMENSION_DEVICE_INSTALLED_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_FORCE_DIMENSION_DEVICE_INSTALLED_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
