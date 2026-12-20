import {writeFile} from 'node:fs/promises';
import {runInstalledPackageProof} from './installed-package-proof.mjs';
const pythonPath=process.env.HEALTH_CODEC_FORCE_DIMENSION_PYTHON;if(!pythonPath)throw Error('Set explicit HEALTH_CODEC_FORCE_DIMENSION_PYTHON');
const result=await runInstalledPackageProof({name:'force-dimension-server',packages:['health-codec','health-codec-node'],pythonPath,typecheck:true,files:[['force-dimension-server-installed.mjs','proof.mjs'],['force-dimension-server-proof.mjs','flow.mjs'],['force_dimension_fixture.py','fixture.py'],['force-dimension-server-installed-types.ts','consumer.ts']]});
if(process.env.HEALTH_CODEC_FORCE_DIMENSION_SERVER_INSTALLED_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_FORCE_DIMENSION_SERVER_INSTALLED_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
