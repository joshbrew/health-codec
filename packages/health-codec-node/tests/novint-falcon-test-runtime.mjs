import {mkdtempSync,copyFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';
const directory=mkdtempSync(join(tmpdir(),'novint-driver-proof-')),copied=new Set();
export const pythonExecutable=process.env.HEALTH_CODEC_NOVINT_PYTHON??join(process.env.LOCALAPPDATA??'','Programs/Python/Python311/python.exe');
export function options(mode='normal',extra={}){
 const libraryPath=join(directory,mode+'.dll');if(!copied.has(mode)){copyFileSync(process.env.HEALTH_CODEC_NOVINT_DRIVER_FIXTURE??resolve('.temp/novint-falcon-driver/driver.dll'),libraryPath);copied.add(mode);}
 return {pythonExecutable,libraryPath,backend:'ftd2xx-windows-x64',firmware:'preloaded',selection:{serialNumber:new Uint8Array(new TextEncoder().encode('NIF0001'))},mode:'zero-command-monitor',timeoutMs:2000,closeTimeoutMs:300,exchangeTimeoutMs:250,pollIntervalMs:2,...extra};
}
