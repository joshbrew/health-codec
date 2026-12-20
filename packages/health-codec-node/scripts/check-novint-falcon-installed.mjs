import {writeFile} from 'node:fs/promises';import {pathToFileURL} from 'node:url';import {resolve} from 'node:path';
import {runInstalledPackageProof} from './installed-package-proof.mjs';
const pythonPath=process.env.HEALTH_CODEC_NOVINT_PYTHON;if(!pythonPath)throw Error('Set explicit HEALTH_CODEC_NOVINT_PYTHON');
const fixture=pathToFileURL(resolve(process.env.HEALTH_CODEC_NOVINT_DRIVER_FIXTURE??'.temp/novint-falcon-driver/driver.dll')).href;
const usbFixture=pathToFileURL(resolve(process.env.HEALTH_CODEC_NOVINT_LIBUSB_FIXTURE??'.temp/novint-falcon-libusb-driver/driver.dll')).href;
const result=await runInstalledPackageProof({name:'novint-falcon-native',packages:['health-codec','health-codec-node'],pythonPath,typecheck:true,files:[['novint-falcon-installed.mjs','proof.mjs'],['novint-falcon-proof.mjs','flow.mjs'],['novint-falcon-libusb-proof.mjs','usb-flow.mjs'],['novint-falcon-types.ts','consumer.ts'],[fixture,'normal.dll'],[usbFixture,'usb-normal.dll']]});
if(process.env.HEALTH_CODEC_NOVINT_HOST_INSTALLED_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_NOVINT_HOST_INSTALLED_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
