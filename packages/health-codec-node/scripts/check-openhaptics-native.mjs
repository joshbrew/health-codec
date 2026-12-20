// Explicit development proof. Requires an initialized MSVC x64 environment.
// Compiles independent source against supplied headers;never loads vendor code.
import {spawnSync} from 'node:child_process';
import {resolve,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdirSync} from 'node:fs';
if(process.platform!=='win32'||process.arch!=='x64')throw Error('This proof exercises Windows x64;Linux runtime acceptance remains separate');
const options={};for(let i=2;i<process.argv.length;i+=2){if(!['--compiler','--sdk-include','--python','--output-dir'].includes(process.argv[i])||!process.argv[i+1]||options[process.argv[i]])throw Error('Expected explicit compiler,SDK include,Python and output directory');options[process.argv[i]]=process.argv[i+1];}
if(Object.keys(options).length!==4||Object.values(options).some(p=>!isAbsolute(p)))throw Error('All four paths must be explicit and absolute');
const root=fileURLToPath(new URL('../../../',import.meta.url)),nodeRoot=fileURLToPath(new URL('../',import.meta.url)),out=resolve(options['--output-dir']);mkdirSync(out,{recursive:true});
const monitor=resolve(out,'monitor.dll'),fixture=resolve(out,'fixture.dll');
function run(executable,args,cwd=out,env=process.env){const r=spawnSync(executable,args,{cwd,env,windowsHide:true,shell:false,stdio:'inherit'});if(r.error||r.status!==0)throw Error('Native proof step failed');}
run(process.execPath,[resolve(nodeRoot,'scripts/build-openhaptics.mjs'),'--compiler',options['--compiler'],'--sdk-include',options['--sdk-include'],'--output',monitor,'--profile','windows-3.5.0-x64']);
run(options['--compiler'],['/nologo','/LD','/O2','/fp:strict','/EHsc','/std:c++17','/DWIN32','/I'+options['--sdk-include'],resolve(nodeRoot,'tests/openhaptics-fixture.cpp'),'/Fe:'+fixture,'/Fo:'+resolve(out,'fixture.obj'),'/link','/IMPLIB:'+resolve(out,'fixture.lib')]);
run(process.execPath,['--test',resolve(nodeRoot,'tests/openhaptics.test.mjs')],root,{...process.env,HEALTH_CODEC_PLUX_TEST_PYTHON:options['--python'],HEALTH_CODEC_OPENHAPTICS_MONITOR:monitor,HEALTH_CODEC_OPENHAPTICS_FIXTURE:fixture});
