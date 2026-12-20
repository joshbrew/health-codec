// Development-only ABI fact extraction. Never downloads,installs or executes an SDK.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const roots=process.argv.slice(2);if(roots.length!==2)throw Error('Pass extracted Windows3.5.0 and Linux3.4-0 SDK roots');
const out=fileURLToPath(new URL('../src/integrations/openhaptics/',import.meta.url));
const clean=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\r\n]*/g,'').replace(/\\\r?\n/g,' '),space=s=>s.replace(/\s+/g,' ').trim();
const profiles={},sources=[];
for(const [i,root] of roots.entries()){
 const id=i===0?'windows-3.5.0-x64':'linux-3.4-0-amd64',base=i===0?'include':'usr/include';
 const functions={},macros={},variables={},types={},callbacks={},hashes=[];
 for(const file of ['HD/hd.h','HD/hdDefines.h','HD/hdDevice.h','HD/hdScheduler.h','HD/hdExport.h','HD/hdCompilerConfig.h','HL/hl.h','HL/hlDefines.h','HL/hlTypes.h','HL/hlExport.h','HL/hlCompilerConfig.h']){
  const relative=base+'/'+file,bytes=fs.readFileSync(path.join(root,relative)),text=clean(bytes.toString('utf8'));
  hashes.push({path:relative,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
  const pattern=/\b(HDAPI|HLAPI)\s+([\w\s*]+?)\s+(HDAPIENTRY|HLAPIENTRY)\s+((?:hd|hl)\w+)\s*\(([^;]*?)\)\s*;/g;
  const found=[...text.matchAll(pattern)];
  for(const m of found){
   const parameters=space(m[5]);if(functions[m[4]])throw Error('Duplicate symbol');
   functions[m[4]]={library:m[1]==='HDAPI'?'HD':'HL',returnType:space(m[2]),callingConvention:m[3],parameters:!parameters||parameters==='void'?[]:parameters.split(',').map(space),header:relative};
  }
  if((text.match(/\b(?:HDAPIENTRY|HLAPIENTRY)\s+(?:hd|hl)\w+\s*\(/g)??[]).length!==found.length)throw Error('Unparsed function '+relative);
  for(const m of text.matchAll(/^[ \t]*#define[ \t]+((?:HD_|HL_|LED_)\w+)[ \t]+([^\r\n]+)/gm)){
   const expression=space(m[2]);if(expression)macros[m[1]]={expression,...(/^-?(?:0x[\da-f]+|\d+)$/i.test(expression)?{literalValue:Number(expression)}:{})};
  }
  for(const m of text.matchAll(/extern\s+HLAPI\s+(\w+)\s+(HL_\w+)\s*;/g))variables[m[2]]={cType:m[1],kind:m[1]==='HLenum'?'exported-pointer':'exported-integer',header:relative};
  for(const m of text.matchAll(/typedef\s+([\w\s*]+?)\s+(\w+)\s*;/g)){
   const type=space(m[1]);(types[m[2]]??=[]).push(type);
  }
  for(const m of text.matchAll(/typedef\s+(\w+)\s*\((HDCALLBACK|HLCALLBACK)\s*\*(\w+)\)\s*\(([^;]*?)\)\s*;/g))callbacks[m[3]]={returnType:m[1],callingConvention:m[2],parameters:space(m[4]),header:relative};
 }
 const structFields={HDErrorInfo:[['HDerror','errorCode'],['int','internalErrorCode'],['HHD','hHD']],HLerror:[['HLenum','errorCode'],['HDErrorInfo','errorInfo']]};
 for(const [name,fields] of Object.entries(structFields)){
  const file=name==='HDErrorInfo'?'HD/hdDefines.h':'HL/hlTypes.h',s=clean(fs.readFileSync(path.join(root,base,file),'utf8'));
  const body=s.match(new RegExp('typedef\\s+struct\\s*\\{([^}]+)\\}\\s*'+name+'\\s*;'))?.[1];
  if(!body||JSON.stringify(body.split(';').map(space).filter(Boolean).map(f=>f.split(' ')))!==JSON.stringify(fields))throw Error('Review changed struct '+name);
 }
 const documents=i===0?['docs/OpenHaptics_Toolkit_API_Reference_Guide.pdf','docs/OpenHaptics_Toolkit_ProgrammersGuide.pdf','docs/OpenHapticsDeveloperEditionLicense.txt']:['opt/OpenHaptics/Developer/3.4-0/doc/OpenHaptics_RefGuide.pdf','opt/OpenHaptics/Developer/3.4-0/doc/OpenHapticsDeveloperEditionLicense.txt'];
 for(const relative of documents){const bytes=fs.readFileSync(path.join(root,relative));hashes.push({path:relative,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});}
 profiles[id]={functions,macros,variables,types,callbacks,structFields};
 if(Object.keys(functions).length!==122||Object.values(functions).filter(v=>v.library==='HD').length!==36||Object.keys(macros).length!==126||Object.keys(variables).length!==120||Object.keys(callbacks).length!==8)throw Error('Review changed SDK symbol inventory '+id);
 sources.push({profile:id,archiveLabel:i===0?'3.5.0 Windows':'3.4-0 Linux amd64',url:i===0?'https://s3.amazonaws.com/dl.3dsystems.com/binaries/Sensable/OH/3.5/OpenHaptics_Developer_Edition_v3.5.0.zip':'https://s3.amazonaws.com/dl.3dsystems.com/binaries/support/downloads/KB%20Files/Open%20Haptics/openhaptics_3.4-0-developer-edition-amd64.tar.gz',headerVersion:{hd:[macros.HD_VERSION_MAJOR_NUMBER.literalValue,macros.HD_VERSION_MINOR_NUMBER.literalValue,macros.HD_VERSION_BUILD_NUMBER.literalValue],hl:[macros.HL_VERSION_MAJOR_NUMBER.literalValue,macros.HL_VERSION_MINOR_NUMBER.literalValue]},counts:{hdFunctions:Object.values(functions).filter(v=>v.library==='HD').length,hlFunctions:Object.values(functions).filter(v=>v.library==='HL').length,macros:Object.keys(macros).length,hlVariables:Object.keys(variables).length,callbacks:Object.keys(callbacks).length},files:hashes});
}
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'native-catalog.ts'),'// Generated ABI facts only;not a native binding. See source.json and NOTICE.\nexport const openHapticsCatalogs = '+JSON.stringify(profiles,null,2)+' as const;\nexport type OpenHapticsProfile = keyof typeof openHapticsCatalogs;\nexport type OpenHapticsFunction = keyof (typeof openHapticsCatalogs)[OpenHapticsProfile]["functions"];\nexport type OpenHapticsFunctionInfo<P extends OpenHapticsProfile,N extends OpenHapticsFunction> = (typeof openHapticsCatalogs)[P]["functions"][N];\n');
fs.writeFileSync(path.join(out,'source.json'),JSON.stringify({schemaVersion:1,reviewedAt:'2026-11-04',vendorPage:'https://www.3dsystems.com/haptics-devices/openhaptics',sources,scope:'Pinned archive ABI facts;not runtime/native ABI,model,licensing or physical acceptance. Headers,manual prose and SDK implementations are not redistributed.'},null,2)+'\n');
console.log(JSON.stringify(sources.map(s=>({profile:s.profile,headerVersion:s.headerVersion,counts:s.counts}))));
