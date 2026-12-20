// Development-only extraction of ABI facts. The SDK is never bundled or downloaded here.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const sdk=path.resolve(process.argv[2]??''), root=fileURLToPath(new URL('../src/integrations/force-dimension/',import.meta.url));
if(!process.argv[2])throw Error('Pass the explicitly downloaded SDK3.17.7 root');
const symbols={},constants={},errors={},sources=[];
for(const lib of ['dhd','drd']){
 const file=`include/${lib}c.h`,bytes=fs.readFileSync(path.join(sdk,file)),s=bytes.toString('utf8');
 if(!s.includes('SDK ver 3.17.7'))throw Error('Unsupported SDK header');
 sources.push({path:file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
 const lines=s.split(/\r?\n/);let section='errors';
 for(let index=0;index<lines.length;index++){
  const line=lines[index];
  if(/standard SDK/.test(line))section='standard';
  if(/expert SDK/.test(line))section='expert';
  if(/controller SDK/.test(line))section='controller';
  if(/OS independent utilities/.test(line))section='utilities';
  if(/deprecated functions/.test(line))section='deprecated';
  if(lib==='drd')section='robotic';
  const m=line.match(/^\s*([\w\s*]+?)\s+__SDK\s+((?:dhd|drd)\w+)\s*\((.*)\);\s*$/);
  if(!m){if(/__SDK\s+(?:dhd|drd)/.test(line))throw Error('Unparsed function '+line);continue;}
  const params=[];let start=0,depth=0;
  for(let i=0;i<=m[3].length;i++){
   const c=m[3][i];if(c==='('||c==='[')depth++;if(c===')'||c===']')depth--;
   if((c===','&&depth===0)||i===m[3].length){const p=m[3].slice(start,i).trim().replace(/\s+/g,' ');if(p)params.push(p);start=i+1;}
  }
  if(depth!==0||symbols[m[2]])throw Error('Invalid/duplicate declaration');
  symbols[m[2]]={library:lib,section,returnType:m[1].trim().replace(/\s+/g,' '),parameters:params,header:file,line:index+1};
 }
 if(lib==='dhd'){
  for(const m of s.matchAll(/^#define\s+(DHD_\w+)\s+(-?(?:0x[0-9a-f]+|\d+))\b/gmi))constants[m[1]]=Number(m[2]);
  const e=s.match(/enum dhd_errors\s*\{([^}]+)\}/);if(!e)throw Error('Missing error enum');
  e[1].split(',').map(s=>s.trim()).filter(Boolean).forEach((name,n)=>{if(!/^DHD_\w+$/.test(name))throw Error('Unexpected error enum');errors[name]=n;});
 }
}
const counts={dhd:Object.values(symbols).filter(s=>s.library==='dhd').length,drd:Object.values(symbols).filter(s=>s.library==='drd').length,constants:Object.keys(constants).length,errors:Object.keys(errors).length};
if(counts.dhd!==166||counts.drd!==67)throw Error('Review changed function counts: '+JSON.stringify(counts));
for(const file of ['doc/dhd/dhdc_8h.html','doc/drd/drdc_8h.html','doc/licenses/license.txt']){
 const bytes=fs.readFileSync(path.join(sdk,file));sources.push({path:file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
}
fs.mkdirSync(root,{recursive:true});
const text=`// Generated ABI facts from SDK3.17.7;not an FFI implementation. See NOTICE and source.json.\n`+
 `export const forceDimensionFunctions = ${JSON.stringify(symbols,null,2)} as const;\n`+
 `export type ForceDimensionFunction = keyof typeof forceDimensionFunctions;\n`+
 `export type ForceDimensionFunctionInfo<N extends ForceDimensionFunction=ForceDimensionFunction> = (typeof forceDimensionFunctions)[N];\n`+
 `export const forceDimensionConstants = ${JSON.stringify(constants,null,2)} as const;\n`+
 `export const forceDimensionErrors = ${JSON.stringify(errors,null,2)} as const;\n`;
fs.writeFileSync(path.join(root,'native-catalog.ts'),text);
fs.writeFileSync(path.join(root,'source.json'),JSON.stringify({schemaVersion:1,sdkVersion:'3.17.7',reviewedAt:'2026-11-04',url:'https://www.forcedimension.com/software/sdk',archive:'https://downloads.forcedimension.com/sdk/sdk-3.17.7-linux-x86_64-gcc.tar.gz',sources,counts,scope:'ABI facts only;not a native binding,SDK redistribution,model acceptance or actuator executor.'},null,2)+'\n');
console.log(JSON.stringify(counts));
