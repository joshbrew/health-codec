// Explicit development/deployment action only. Never run by import/npm install.
import {readFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const args=process.argv.slice(2),o={};
for(let i=0;i<args.length;i+=2){if(!['--compiler','--sdk-include','--output','--profile'].includes(args[i])||!args[i+1]||o[args[i]])throw Error('Expected --compiler --sdk-include --output --profile');o[args[i]]=args[i+1];}
if(Object.keys(o).length!==4||!['--compiler','--sdk-include','--output'].every(k=>isAbsolute(o[k])))throw Error('Compiler,SDK include and output paths must be explicit absolute paths');
const profile=process.platform==='win32'?'windows-3.5.0-x64':process.platform==='linux'?'linux-3.4-0-amd64':null;
if(o['--profile']!==profile||process.arch!=='x64')throw Error('Unsupported target/profile');
const source=JSON.parse(readFileSync(new URL('../../health-codec/src/integrations/openhaptics/source.json',import.meta.url)));
for(const f of source.sources.find(s=>s.profile===profile).files.filter(f=>f.path.includes('/HD/'))){
 const path=resolve(o['--sdk-include'],'HD',f.path.split('/').at(-1));
 if(createHash('sha256').update(readFileSync(path)).digest('hex')!==f.sha256)throw Error('Unreviewed SDK header: '+path);
}
const dir=fileURLToPath(new URL('../src/integrations/openhaptics/',import.meta.url)),output=resolve(o['--output']);
const hash=createHash('sha256').update(readFileSync(resolve(dir,'monitor.h'))).update('\0').update(readFileSync(resolve(dir,'monitor.cpp'))).update('\0').update(readFileSync(resolve(dir,'read-plan.json'))).update('\0').update(readFileSync(resolve(dir,'read-plan.inc'))).digest('hex');
if(JSON.parse(readFileSync(resolve(dir,'contract.json'))).sha256!==hash)throw Error('Stale native ABI/read plan;regenerate before building');
mkdirSync(dirname(output),{recursive:true});
const flags=process.platform==='win32'?['/nologo','/LD','/O2','/fp:strict','/EHsc','/std:c++17','/DWIN32','/I'+o['--sdk-include'],resolve(dir,'monitor.cpp'),'/Fe:'+output,'/Fo:'+resolve(dirname(output),'openhaptics-monitor.obj'),'/link','/IMPLIB:'+resolve(dirname(output),'openhaptics-monitor.lib')]:['-std=c++17','-O2','-fPIC','-fvisibility=hidden','-shared','-Dlinux','-I'+o['--sdk-include'],resolve(dir,'monitor.cpp'),'-o',output,'-ldl'];
const r=spawnSync(o['--compiler'],flags,{cwd:dirname(output),windowsHide:true,shell:false,stdio:'inherit'});
if(r.error||r.status!==0)throw Error('Compiler failed;use an initialized64-bit compiler environment');
console.log(JSON.stringify({profile,output,vendorLinked:false,sdkExecuted:false}));
