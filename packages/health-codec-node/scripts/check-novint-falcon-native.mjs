// Explicit development-only native fixture build. Never invoked by imports/install.
import {spawnSync} from 'node:child_process';import {isAbsolute,resolve} from 'node:path';import {fileURLToPath} from 'node:url';import {mkdirSync} from 'node:fs';
const [compiler,outputDir,variant='ftd2xx']=process.argv.slice(2);if(process.platform!=='win32'||process.arch!=='x64'||!compiler||!outputDir||![compiler,outputDir].every(isAbsolute)||!['ftd2xx','libusb'].includes(variant))throw Error('Supply absolute MSVC x64 compiler,output directory and optional libusb variant from an initialized compiler environment');
mkdirSync(outputDir,{recursive:true});const source=fileURLToPath(new URL('../tests/novint-falcon'+(variant==='libusb'?'-libusb':'')+'-driver.cpp',import.meta.url));
const r=spawnSync(compiler,['/nologo','/LD','/O2','/EHsc','/std:c++17',source,'/Fe:'+resolve(outputDir,'driver.dll'),'/Fo:'+resolve(outputDir,'driver.obj'),'/link','/IMPLIB:'+resolve(outputDir,'driver.lib')],{cwd:outputDir,windowsHide:true,shell:false,encoding:'utf8'});
if(r.status!==0)throw Error(r.stdout+r.stderr);
console.log(JSON.stringify({compiledSyntheticDriver:true,vendorHeadersUsed:false,vendorDriverLinked:false,output:resolve(outputDir,'driver.dll')}));
