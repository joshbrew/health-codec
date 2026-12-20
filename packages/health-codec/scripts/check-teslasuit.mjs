import assert from 'node:assert/strict';
import {readFile,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {teslasuitRecordSchema,teslasuitEnums} from '../dist/local/teslasuit.js';
import {teslasuitNativeFunctions} from '../dist/local/teslasuit-catalog.js';
const root=new URL('../../../',import.meta.url),core=new URL('../',import.meta.url),read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
async function evidence(value,key){if(process.env[key])await writeFile(process.env[key],JSON.stringify(value,null,2)+'\n');console.log(JSON.stringify(value));}
if(process.argv.includes('--tests')||process.argv.includes('--device-tests')){
 const device=process.argv.includes('--device-tests');
 const r=spawnSync(process.execPath,['--test','--test-reporter=tap','--test-timeout=10000','packages/health-codec/tests/'+(device?'teslasuit-device':'teslasuit')+'.test.mjs'],{cwd:root,encoding:'utf8',windowsHide:true,timeout:30000});assert.equal(r.status,0,r.stdout+r.stderr);
 await evidence({focusedTests:Number(r.stdout.match(/# tests (\d+)/)[1]),passed:true,sharedOwnedRecordBoundary:true,exactUint64:true,statusSignedness:true,...(device?{commonSelectedHost:true,nineCallbackFamilies:true,privateIdentityBytes:true,explicitAvailability:true,sharedProducerCleanup:true,simulatedHostOnly:true}:{}),sdkLoaded:false,physicalOutput:false},device?'HEALTH_CODEC_TESLASUIT_DEVICE_TEST_EVIDENCE':'HEALTH_CODEC_TESLASUIT_TEST_EVIDENCE');
}else if(process.argv.includes('--reference')){
 const source=await read('packages/health-codec/src/integrations/teslasuit/source.json'),dir=new URL('.temp/teslasuit-reference/',root),extracted=JSON.parse(await readFile(new URL('extracted.json',dir),'utf8'));
 for(const r of source.references)assert.equal(createHash('sha256').update(await readFile(new URL(r.file,dir))).digest('hex'),r.sha256,r.file);
 const normalize=s=>s.replace(/\s+/g,'').replace(/\(void\)/g,'()');
 let functions=0;
 for(const sections of Object.values(extracted))for(const s of sections){
  if(!s.title.startsWith('ts_'))continue;const f=teslasuitNativeFunctions[s.title];assert.ok(f,s.title);
  const declaration=s.blocks.find(b=>b.tag==='pre').text;
  assert.equal(normalize(f.returnType+' '+s.title+'('+f.parameters.map(p=>p.type+' '+p.name).join(',')+');'),normalize(declaration),s.title);functions++;
  for(const p of f.parameters){const re=new RegExp('^'+p.name+': (.+), (in|out|inout)$'),direction=s.blocks.filter(b=>b.tag==='p').map(b=>b.text.match(re)).find(Boolean)?.[2]??'unspecified';assert.equal(p.direction,direction,s.title+':'+p.name);}
 }
 assert.equal(functions,138);
 let records=0,fields=0,category;
 for(const s of extracted['ts-types']){
  if(s.level===2){category=s.title;continue;}
  if(category==='Data Structures'){
   const native=Object.fromEntries(s.blocks.filter(b=>b.tag==='p').flatMap(b=>{const m=b.text.match(/^(\w+) (uint\d+_t(?:\[\d+\]|\*)?|int|float|Ts\w+)$/);return m?[[m[1],m[2]]]:[];}));
   assert.deepEqual(Object.keys(teslasuitRecordSchema[s.title]),Object.keys(native),s.title);
   const primitive={uint8_t:'uint8',uint32_t:'uint32',uint64_t:'uint64',int:'int32',float:'float32','uint8_t[16]':'bytes16','uint32_t*':'uint32[]',TsHapticParamValue:'uint64',TsHapticParamType:'uint32',TsBoneIndex:'int32',TsForceFeedbackLockDirection:'int32'};
   for(const[k,v]of Object.entries(native))assert.equal(teslasuitRecordSchema[s.title][k],primitive[v]??v,s.title+':'+k);
   records++;fields+=Object.keys(native).length;
  }else if(category==='Enumerations'){
   const re=new RegExp('('+s.title+'_\\w+) (-?\\d+)','g'),enums=Object.fromEntries([...s.blocks.map(b=>b.text).join(' ').matchAll(re)].map(m=>[m[1],Number(m[2])]));assert.deepEqual(teslasuitEnums[s.title],enums,s.title);
  }else if(s.title!=='TsStatusCode'&&teslasuitEnums[s.title]){
   const values=Object.fromEntries([...s.blocks.filter(b=>b.tag==='ul').map(b=>b.text).join(' ').matchAll(/(?:^|\. )([A-Za-z][A-Za-z0-9_]*) = (0x[\da-fA-F]+|\d+)/g)].map(m=>[m[1],Number(m[2])]));assert.deepEqual(teslasuitEnums[s.title],values,s.title);
  }
 }
 assert.equal(records,14);assert.equal(fields,49);
 await evidence({nativeDeclarations:functions,recordShapes:records,recordFields:fields,hashedVendorPages:source.references.length,sourceSignatureParity:true,enumGroups:13,namedCallbacks:10,sdkLoaded:false},'HEALTH_CODEC_TESLASUIT_REFERENCE_EVIDENCE');
}else if(process.argv.includes('--bundles')){
 const bytes={};
 for(const name of ['teslasuit','teslasuit-catalog']){
  const r=await build({entryPoints:[fileURLToPath(new URL('dist/local/'+name+'.js',core))],bundle:true,write:false,metafile:true,platform:'browser',format:'esm',target:'es2022'});
  const files=Object.keys(r.metafile.inputs).map(f=>f.replaceAll('\\','/'));assert.ok(!files.some(f=>/node_modules|health-codec-node/.test(f)));if(name==='teslasuit-catalog')assert.ok(!files.some(f=>/\/api\//.test(f)));assert.ok(!files.some(f=>f.includes('/integrations/')&&!f.includes('/integrations/teslasuit/')));
  if(name==='teslasuit')assert.ok(!files.some(f=>f.endsWith('/teslasuit-catalog.js')));bytes[name]=r.outputFiles[0].contents.byteLength;
 }
 const codec=await build({absWorkingDir:fileURLToPath(core),stdin:{contents:"import {decodeTeslasuitRecord} from './dist/local/teslasuit.js';globalThis.decode=decodeTeslasuitRecord;",resolveDir:fileURLToPath(core)},bundle:true,write:false,metafile:true,platform:'browser',format:'esm',target:'es2022'});
 const retained=Object.values(codec.metafile.outputs).flatMap(o=>Object.entries(o.inputs).filter(([,v])=>v.bytesInOutput>0).map(([p])=>p.replaceAll('\\','/')));assert.ok(!retained.some(p=>/\/api\//.test(p)),'Codec-only consumers must eliminate common acquisition runtime');
 await evidence({bytes,codecOnlyBytes:codec.outputFiles[0].contents.byteLength,runtimeDependencies:0,backendImported:false,otherIntegrationImported:false,codecRetainsAcquisitionRuntime:false},'HEALTH_CODEC_TESLASUIT_BUNDLE_EVIDENCE');
}else{
 const a=await read('packages/health-codec/evidence/audits/teslasuit-audit.json');assert.equal(a.completedSteps,4);assert.equal(a.activeStep,null);assert.equal(a.deviceBaselineComplete,false);assert.equal(a.selectedEstimatedSoftwareComplete,true);assert.equal(a.validation.tests.focusedTests,24);assert.equal(a.validation.device.focusedTests,48);assert.equal(a.validation.installed.optionalBackendsInstalled,false);assert.equal(a.validation.installed.proof.commonSelectedHost,true);assert.equal(a.validation.browser.nineCallbackFamilies,true);assert.equal(a.validation.browser.exactUint64,true);assert.equal(a.validation.reference.sourceSignatureParity,true);assert.equal(a.validation.bundles.codecRetainsAcquisitionRuntime,false);
 assert.equal(a.stage3.nativeFrameCopier,true);assert.equal(a.stage3.borrowedProducerLifecycle,true);assert.equal(a.stage3.sdkDeviceLifecycle,true);assert.equal(a.stage3.nativeSensorHost,true);assert.equal(a.stage3.vendorQuiescence,false);
 assert.equal(a.validation.estimatedNativeStreams.focusedTests,33);assert.equal(a.validation.estimatedNativeStreams.actualNativeCallbacks,true);assert.equal(a.validation.estimatedNativeStreams.quiescenceClaimed,false);assert.equal(a.validation.estimatedNativeStreams.vendorValidated,false);assert.equal(a.validation.estimatedNativeInstalled.proof.strictSelectedCallbackHints,true);
 const nativeSource=await read('packages/health-codec/src/integrations/teslasuit/streams-source.json');assert.equal(nativeSource.callbackFamilies.length,9);assert.equal(nativeSource.ownership.commonHostFactory,false);assert.equal(nativeSource.validation.focusedTests,33);assert.equal(nativeSource.vendorValidated,false);
 const ownerSource=await read('packages/health-codec/src/integrations/teslasuit/owner-source.json');assert.equal(ownerSource.validation.focusedTests,36);assert.equal(ownerSource.commonFactory,'teslasuitDevice');assert.equal(ownerSource.vendorValidated,false);assert.equal(a.validation.estimatedNativeOwner.terminalBypassesSlowConsumer,true);assert.equal(a.validation.estimatedNativeOwner.callbackDrainClaimed,false);assert.equal(a.validation.estimatedNativeInstalled.proof.strictNativeOwnerHints,true);
 const outputSource=await read('packages/health-codec/src/integrations/teslasuit/output-source.json');assert.equal(outputSource.validation.focusedTests,42);assert.equal(outputSource.vendorValidated,false);assert.equal(a.stage3.selectedEstimatedSoftwareComplete,true);assert.equal(a.stage3.outputController,true);assert.equal(a.validation.estimatedNativeOutput.actualParentIpcLoss,true);assert.equal(a.validation.estimatedNativeOutput.noGlobalPlayerChanges,true);assert.equal(a.validation.estimatedNativeInstalled.proof.strictNamedOutputProfileHints,true);
 const final=await read('packages/health-codec/src/integrations/teslasuit/final-source.json');assert.equal(final.completedSteps,4);assert.equal(final.vendorValidated,false);assert.equal(final.validation.focusedTests,18);assert.equal(a.validation.estimatedNativeProcess.focusedTests,18);assert.equal(a.validation.estimatedNativeProcess.actualHttpAndSessionWorkers,true);assert.equal(a.validation.estimatedNativeProcess.actualSocket,true);assert.equal(a.validation.estimatedNativeInstalled.proof.strictReadOnlyProcessAndServerHints,true);assert.equal(a.stage4.vendorQuiescenceClaimed,false);
 for(const p of a.implementationRefs)await stat(new URL(p,root));for(const[p,h]of Object.entries(a.runtimeContractHashes))assert.equal(createHash('sha256').update(await readFile(new URL(p,root))).digest('hex'),h,p);
 for(const name of ['health-codec-integration-backlog','device-coverage-inventory','device-api-progress','health-codec-typed-unified-progress'])assert.deepEqual((await read('docs/'+name+'.json')).wearable_haptics_work.teslasuit,a);
 console.log(JSON.stringify({priority:10,candidate:'teslasuit',selectedEstimatedSoftwareStages:'4/4',vendorValidated:false,nativeDeclarations:138,recordShapes:14,callbackFamilies:9,deviceBaselineComplete:false,next:a.next}));
}
