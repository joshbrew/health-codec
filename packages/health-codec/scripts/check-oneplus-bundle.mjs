import{build}from'esbuild';
import assert from'node:assert/strict';
import{fileURLToPath}from'node:url';
import{writeFile}from'node:fs/promises';
const root=fileURLToPath(new URL('../',import.meta.url)),proof={};
for(const[key,source,allowed]of[['history',"export{oneplusHealthDevice}from'health-codec/local/oneplus';",['dist/local/oneplus.js','dist/api/index.js','dist/api/health-store-profile.js','dist/local/health/index.js']],['wear',"export{wearDevice}from'health-codec/local/wear/device';",['dist/local/wear/device.js','dist/api/local.js','dist/api/index.js']]]){
  const r=await build({absWorkingDir:root,stdin:{contents:source,resolveDir:root},platform:'browser',format:'esm',target:'es2022',bundle:true,write:false,metafile:true});const modules=Object.values(r.metafile.outputs).flatMap(o=>Object.entries(o.inputs).filter(([,v])=>v.bytesInOutput>0).map(([p])=>p.replaceAll('\\','/'))).filter(p=>p!=='<stdin>');for(const p of modules)assert.ok(allowed.includes(p),p);proof[key]={bytes:r.outputFiles[0].contents.length,modules};
}
Object.assign(proof,{otherDeviceProfiles:false,vendorCloud:false,nativeBackends:false,capacitorRuntime:false,newWearWrapper:false});if(process.argv[2])await writeFile(process.argv[2],JSON.stringify(proof,null,2)+'\n');console.log(JSON.stringify(proof));
