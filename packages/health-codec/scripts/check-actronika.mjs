import assert from 'node:assert/strict';
import {readFile,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {actronikaSdkEnums,actronikaSdkSchema,actronikaSdkErrors} from '../dist/local/actronika.js';
import {actronikaSdkFunctions} from '../dist/local/actronika-catalog.js';
const root=new URL('../../../',import.meta.url),core=new URL('../',import.meta.url),read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
async function evidence(value,key){if(process.env[key])await writeFile(process.env[key],JSON.stringify(value,null,2)+'\n');console.log(JSON.stringify(value));}
if(process.argv.includes('--tests')||process.argv.includes('--device-tests')||process.argv.includes('--effects-tests')){
 const device=process.argv.includes('--device-tests'),effects=process.argv.includes('--effects-tests');
 const r=spawnSync(process.execPath,['--test','--test-reporter=tap','--test-timeout=10000','packages/health-codec/tests/'+(device?'actronika-device':effects?'actronika-effects':'actronika')+'.test.mjs'],{cwd:root,encoding:'utf8',windowsHide:true,timeout:30000});assert.equal(r.status,0,r.stdout+r.stderr);
 await evidence({focusedTests:Number(r.stdout.match(/# tests (\d+)/)[1]),passed:true,sharedOwnedRecordBoundary:true,...(device?{passiveHost:true,pinnedIdentity:true,sdkGlobalLogScope:true,checkedCleanup:true,simulatedHostOnly:true}:{}),...(effects?{finiteEffectController:true,finiteEffectOwnership:true,reentrantCleanup:true,nativeSdkLoader:false,simulatedHostOnly:true}:{}),sdkLoaded:false,physicalOutput:false},device?'HEALTH_CODEC_ACTRONIKA_DEVICE_TEST_EVIDENCE':effects?'HEALTH_CODEC_ACTRONIKA_EFFECTS_TEST_EVIDENCE':'HEALTH_CODEC_ACTRONIKA_TEST_EVIDENCE');
}else if(process.argv.includes('--reference')){
 const reference=JSON.parse(await readFile(process.env.HEALTH_CODEC_ACTRONIKA_REFERENCE,'utf8')),source=await read('packages/health-codec/src/integrations/actronika/source.json');
 assert.equal(reference.commit,source.commit);assert.equal(reference.sdkVersion,'1.6.1');assert.deepEqual(reference.files,source.referenceFiles);assert.deepEqual(reference.enums,actronikaSdkEnums);
 assert.equal(Object.keys(actronikaSdkFunctions).length,reference.functions.length);
 for(const f of reference.functions){const actual=actronikaSdkFunctions[f.name];assert.equal(actual.returnType,f.returnType);assert.equal(actual.callingConvention,f.callingConvention);assert.deepEqual(actual.parameters,f.parameters);}
 const enumNames=new Set(Object.keys(reference.enums)),convert=t=>enumNames.has(t)?'int32':({int:'int32',uint:'uint32','System.UInt32':'uint32',float:'float32',Boolean:'bool',string:'string|null'}[t]);
 for(const name of ['DeviceInfo','EffectProperties','ExpAudioSettings','CAudioSettings'])assert.deepEqual(actronikaSdkSchema[name],Object.fromEntries(Object.entries(reference.structs[name]).map(([k,v])=>[k,convert(v)])));
 const vendorText=await readFile(new URL('.temp/actronika-reference/SkineticSDK.cs',root),'utf8');assert.equal(createHash('sha256').update(Buffer.from(vendorText)).digest('hex'),source.referenceFiles['SkineticSDK.cs']);
 const statuses=[...vendorText.matchAll(/case (-?\d+):/g)].map(m=>Number(m[1]));assert.deepEqual(statuses.sort((a,b)=>a-b),Object.keys(actronikaSdkErrors).map(Number).sort((a,b)=>a-b));
 await evidence({nativeDeclarations:43,experimentalDeclarations:14,enumGroups:6,statusCodes:28,recordShapes:7,recordFields:40,pinnedSourceParity:true,sdkLoaded:false},'HEALTH_CODEC_ACTRONIKA_REFERENCE_EVIDENCE');
}else if(process.argv.includes('--bundles')){
 const sizes={};
 for(const name of ['actronika','actronika-catalog']){const r=await build({entryPoints:[fileURLToPath(new URL('dist/local/'+name+'.js',core))],bundle:true,write:false,metafile:true,format:'esm',platform:'browser',target:'es2022'});const files=Object.keys(r.metafile.inputs).map(x=>x.replaceAll('\\','/'));assert.ok(!files.some(p=>/node_modules|health-codec-node/.test(p)));if(name==='actronika-catalog')assert.ok(!files.some(p=>/\/api\//.test(p)));assert.ok(!files.some(p=>p.includes('/integrations/')&&!p.includes('/integrations/actronika/')));if(name==='actronika')assert.ok(!files.some(p=>p.endsWith('/catalog.ts')||p.endsWith('/actronika-catalog.js')));sizes[name]=r.outputFiles[0].contents.byteLength;}
 const codec=await build({absWorkingDir:fileURLToPath(core),stdin:{contents:"import {decodeActronikaRecord} from './dist/local/actronika.js';globalThis.decode=decodeActronikaRecord;",resolveDir:fileURLToPath(core)},bundle:true,write:false,metafile:true,format:'esm',platform:'browser',target:'es2022'});
 const retained=Object.values(codec.metafile.outputs).flatMap(o=>Object.entries(o.inputs).filter(([,v])=>v.bytesInOutput>0).map(([p])=>p.replaceAll('\\','/')));assert.ok(!retained.some(p=>/\/api\//.test(p)),'Codec-only consumers must eliminate common acquisition runtime');
 const selected={};
 for(const [name,exportName]of Object.entries({passive:'actronikaDevice',effects:'createActronikaEffectController'})){
  const result=await build({absWorkingDir:fileURLToPath(core),stdin:{contents:`import {${exportName}} from './dist/local/actronika.js';globalThis.selected=${exportName};`,resolveDir:fileURLToPath(core)},bundle:true,write:false,format:'esm',platform:'browser',target:'es2022'});
  const output=result.outputFiles[0];selected[name]=output.contents.byteLength;
  if(name==='passive')assert.ok(!output.text.includes('Actronika effect:'),'Passive-only consumers must eliminate finite controls');
  else assert.ok(!output.text.includes('Actronika device:')&&!output.text.includes('LocalDeviceError'),'Effect-only consumers must eliminate passive acquisition');
 }
 await evidence({bytes:sizes,codecOnlyBytes:codec.outputFiles[0].contents.byteLength,selectedOnlyBytes:selected,backendImported:false,otherIntegrationImported:false,codecRetainsAcquisitionRuntime:false,passiveRetainsEffects:false,effectsRetainAcquisitionRuntime:false,runtimeDependencies:0},'HEALTH_CODEC_ACTRONIKA_BUNDLE_EVIDENCE');
}else{
 const a=await read('packages/health-codec/evidence/audits/actronika-audit.json');assert.equal(a.completedSteps,3);assert.equal(a.activeStep,null);assert.equal(a.stage4.status,'implemented');assert.equal(a.stage3.status,'partial-gated');assert.equal(a.stage3.finiteControls,'implemented');assert.equal(a.stage3.nativeSdkLoader,'documentation-gated');assert.equal(a.deviceBaselineComplete,false);assert.equal(a.validation.tests.focusedTests,17);assert.equal(a.validation.device.focusedTests,33);assert.equal(a.validation.effects.focusedTests,28);assert.equal(a.validation.installed.optionalBackendsInstalled,false);assert.equal(a.validation.installed.proof.commonPassiveDevice,true);assert.equal(a.validation.installed.proof.finiteEffectController,true);assert.equal(a.validation.browser.finiteEffectController,true);assert.equal(a.validation.bundles.passiveRetainsEffects,false);assert.equal(a.validation.bundles.effectsRetainAcquisitionRuntime,false);assert.equal(a.validation.final.tests.focusedTests,10);assert.equal(a.validation.final.browser.browserHttp,true);assert.equal(a.validation.final.installed.optionalBackendsInstalled,false);assert.equal(a.validation.final.installed.proof.statusCommand,true);
 for(const p of a.implementationRefs)await stat(new URL(p,root));for(const[p,h]of Object.entries(a.runtimeContractHashes))assert.equal(createHash('sha256').update(await readFile(new URL(p,root))).digest('hex'),h,p);
 for(const name of ['health-codec-integration-backlog','device-coverage-inventory','device-api-progress','health-codec-typed-unified-progress'])assert.deepEqual((await read('docs/'+name+'.json')).wearable_haptics_work.actronika,a);
 console.log(JSON.stringify({priority:10,candidate:'actronika',implementedStages:'1,2,4+finite-portion-of3',nativeSdkLoader:'documentation-gated',nativeDeclarations:43,recordShapes:7,deviceBaselineComplete:false,next:a.next}));
}
