import {mkdtempSync,copyFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';
const directory=mkdtempSync(join(tmpdir(),'novint-libusb-proof-')),copied=new Set();
export const pythonExecutable=process.env.HEALTH_CODEC_NOVINT_PYTHON??join(process.env.LOCALAPPDATA??'','Programs/Python/Python311/python.exe');
export function options(mode='normal',extra={}){
 const libraryPath=join(directory,mode+'.dll');if(!copied.has(mode)){copyFileSync(process.env.HEALTH_CODEC_NOVINT_LIBUSB_FIXTURE??resolve('.temp/novint-falcon-libusb-driver/driver.dll'),libraryPath);copied.add(mode);}
 return {pythonExecutable,libraryPath,backend:'libusb-1.0',firmware:'preloaded',selection:{busNumber:2,deviceAddress:7,portNumbers:new Uint8Array([3,1]),languageId:0x409,serialDescriptor:new Uint8Array([8,3,78,0,73,0,70,0])},mode:'zero-command-monitor',timeoutMs:2000,closeTimeoutMs:300,exchangeTimeoutMs:300,pollIntervalMs:1,...extra};
}
