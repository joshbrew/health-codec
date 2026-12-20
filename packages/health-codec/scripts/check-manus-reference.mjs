import assert from 'node:assert/strict';
import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { parseManusReference,manusArrayCounts } from './manus-reference.mjs';
import { manusEnums,manusLimits } from '../dist/local/manus.js';
import { manusSdkFunctions,manusSdkCallbacks } from '../dist/local/manus-catalog.js';
const root=fileURLToPath(new URL('../../../',import.meta.url)),sdk=process.env.HEALTH_CODEC_MANUS_INCLUDE_DIR;
if(!sdk)throw Error('Select existing pinned MANUS3.2.1 headers with HEALTH_CODEC_MANUS_INCLUDE_DIR;no download/install occurs.');
const manifest=JSON.parse(await readFile(new URL('../src/integrations/manus/source.json',import.meta.url),'utf8'));
for(const f of manifest.archive.files.filter(f=>f.file.endsWith('.h')))assert.equal(createHash('sha256').update(await readFile(resolve(sdk,f.file))).digest('hex'),f.sha256,f.file);
const source=await readFile(resolve(sdk,'ManusSDKTypes.h'),'utf8'),api=await readFile(resolve(sdk,'ManusSDK.h'),'utf8'),native=parseManusReference(source,api);
assert.deepEqual(native.limits,manusLimits);assert.deepEqual(native.enums,manusEnums);assert.deepEqual(native.functions,manusSdkFunctions);assert.deepEqual(native.callbacks,manusSdkCallbacks);assert.deepEqual(manusArrayCounts,manifest.arrayCounts);
const schemaText=await readFile(new URL('../src/integrations/manus/schema.ts',import.meta.url),'utf8'),structs=Object.fromEntries([...schemaText.matchAll(/^  (\w+): Object.freeze\((\[[\s\S]*?\])\),/gm)].map(m=>[m[1],JSON.parse(m[2])]));
assert.deepEqual(structs,Object.fromEntries(Object.entries(native.structs).map(([n,fs])=>[n,fs.map(f=>({...f,...(manusArrayCounts[n]?.[f.name]?{count:manusArrayCounts[n][f.name]}:{})}))])));
const checks=[];
for(const[k,v]of Object.entries(native.limits))checks.push(`static_assert(${k} == ${v});`);
for(const row of Object.values(native.enums))for(const[k,v]of Object.entries(row))checks.push(`static_assert(${k} == ${v});`);
for(const[n,fs]of Object.entries(native.structs))for(const f of fs){
 const t=f.capacity?`${f.type}[${f.capacity}]`:f.type;checks.push(`static_assert(std::is_same_v<decltype(${n}::${f.name}), ${t}>);`);
}
for(const[n,f]of Object.entries(native.functions)){
 const params=f.parameters?f.parameters.split(',').map(p=>p.split('=')[0].trim().replace(/\b\w+\s*$/,'').trim()).join(', '):'';
 checks.push(`static_assert(std::is_same_v<decltype(&${n}), ${f.returnType}(*)(${params})>);`);
}
for(const f of native.callbacks){
 const params=f.parameters.split(',').map(p=>p.trim().replace(/\b\w+\s*$/,'').trim()).join(', ');
 checks.push(`static_assert(std::is_same_v<${f.name}, void(*)(${params})>);`);
}
const work=resolve(root,'.temp/manus-reference-proof');await mkdir(work,{recursive:true});
await writeFile(resolve(work,'proof.cpp'),'#define MANUS_SDK_STATIC\n#include "ManusSDK.h"\n#include <type_traits>\n#include <iostream>\n'+checks.join('\n')+`\nint main(){std::cout << "{\\\"checks\\\":${checks.length},\\\"pointerBytes\\\":" << sizeof(void*) << "}"; }\n`);
if(process.platform==='win32'){
 const vs=execFileSync('C:/Program Files (x86)/Microsoft Visual Studio/Installer/vswhere.exe',['-products','*','-latest','-property','installationPath'],{encoding:'utf8',windowsHide:true}).trim();
 for(const p of[vs,resolve(sdk),work])if(/["%\r\n!^&|<>]/.test(p))throw Error('Invalid build path');
 const batch=resolve(work,'compile.cmd');await writeFile(batch,`@call "${resolve(vs,'VC/Auxiliary/Build/vcvars64.bat')}" >nul\r\n@cl /nologo /EHsc /std:c++17 /W4 /I"${resolve(sdk)}" proof.cpp /Fe:proof.exe\r\n@exit /b %errorlevel%\r\n`);
 execFileSync('cmd.exe',['/d','/s','/c',batch],{cwd:work,encoding:'utf8',windowsHide:true});
}else execFileSync(process.env.CXX??'c++',['-std=c++17','-Wall','-Wextra','-I',resolve(sdk),'proof.cpp','-o','proof'],{cwd:work,encoding:'utf8'});
const compiled=JSON.parse(execFileSync(resolve(work,process.platform==='win32'?'proof.exe':'proof'),[],{encoding:'utf8',windowsHide:true}));
const evidence={...manifest.contracts,compiledAssertions:compiled.checks,pointerBytes:compiled.pointerBytes,headerHashesVerified:true,schemaAndCatalogParity:true,vendorBinaryLinked:false,sdkRuntimeExecuted:false,physicalOutput:false};
if(process.env.HEALTH_CODEC_MANUS_REFERENCE_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_MANUS_REFERENCE_EVIDENCE,JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify(evidence));
