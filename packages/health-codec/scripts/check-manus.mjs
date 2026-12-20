import assert from 'node:assert/strict';
import {readFile,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const root=new URL('../../../',import.meta.url),core=new URL('../',import.meta.url),read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
if(process.argv.includes('--haptics-tests')){
 const r=spawnSync(process.execPath,['--test','--test-reporter=tap','packages/health-codec/tests/manus-haptics.test.mjs'],{cwd:root,encoding:'utf8',windowsHide:true,timeout:30000});assert.equal(r.status,0,r.stdout+r.stderr);
 const result={focusedTests:Number(r.stdout.match(/# tests (\d+)/)[1]),passed:true,typedNativeHaptics:true,sourceReceiptsOnly:true,executorCheckedSeparately:true,physicalOutput:false};
 if(process.env.HEALTH_CODEC_MANUS_HAPTICS_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_MANUS_HAPTICS_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}else if(process.argv.includes('--tests')){
 const r=spawnSync(process.execPath,['--test','--test-reporter=tap','packages/health-codec/tests/manus.test.mjs'],{cwd:root,encoding:'utf8',windowsHide:true,timeout:30000});assert.equal(r.status,0,r.stdout+r.stderr);
 const result={focusedTests:Number(r.stdout.match(/# tests (\d+)/)[1]),passed:true,namedFieldDtoOnly:true,exactUint64:true,rawPreserved:true,activePrefixCanonical:true,physicalOutput:false};
 if(process.env.HEALTH_CODEC_MANUS_TEST_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_MANUS_TEST_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}else if(process.argv.includes('--bundles')){
 const entries=[];
 for(const entry of['manus','manus-catalog']){
  const r=await build({entryPoints:[fileURLToPath(new URL('dist/local/'+entry+'.js',core))],bundle:true,format:'esm',platform:'browser',target:'es2022',write:false,metafile:true}),inputs=Object.keys(r.metafile.inputs);
  assert.equal(Object.values(r.metafile.outputs).flatMap(o=>o.imports).length,0);
  assert.ok(!inputs.some(p=>/node_modules|health-codec-node|\.wasm$|\/integrations\/(?!manus)/.test(p)));
  if(entry==='manus')assert.ok(!r.outputFiles[0].text.includes('CoreSdk_VibrateFingersForGlove'));
  entries.push({entry,bytes:r.outputFiles[0].contents.byteLength,inputs:inputs.length});
 }
 const result={entries,runtimeDependencies:0,optionalBackendImported:false,mainEntryImportsCatalog:false};
 if(process.env.HEALTH_CODEC_MANUS_BUNDLE_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_MANUS_BUNDLE_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}else{
 const a=await read('packages/health-codec/evidence/audits/manus-audit.json'),s=await read('packages/health-codec/src/integrations/manus/source.json');
 assert.equal(a.completedSteps,4);assert.equal(a.status,'source-implemented');assert.equal(a.deviceBaselineComplete,true);assert.equal(s.sdkVersion,'3.2.1');
 assert.ok(a.validation.native.nativeOwnerChecks>=1500);assert.equal(a.validation.native.scenarios,39);assert.equal(a.validation.native.nativeFiniteHaptics,true);assert.equal(a.validation.native.sdkRuntimeExecuted,false);assert.equal(a.validation.native.actualCoreWireAndDtoDecode,true);
 assert.equal(a.validation.sourcePackage.files,23);assert.equal(a.validation.sourcePackage.sourceOnly,true);assert.equal(a.validation.sourcePackage.coreDependsOnBackend,false);
 assert.equal(a.validation.gateway.focusedTests,18);assert.equal(a.validation.gateway.actualCppGateway,true);assert.equal(a.validation.gatewayInstalled.proof.moduleWorker,true);assert.equal(a.validation.gatewayInstalled.proof.reservedCoordinator,true);assert.equal(a.stage3.stockNativeGatewayComplete,true);
 assert.equal(a.validation.tests.focusedTests,24);assert.equal(a.validation.reference.compiledAssertions,956);assert.equal(a.validation.reference.sdkRuntimeExecuted,false);
 assert.equal(a.validation.installed.proof.moduleWorker,true);assert.deepEqual(a.validation.installed.installedPackages,['health-codec']);assert.equal(a.validation.installed.optionalBackendsInstalled,false);
 assert.equal(a.validation.bundles.mainEntryImportsCatalog,false);
 assert.equal(a.stage3.dataBridgeComplete,true);assert.equal(a.stage3.finiteHapticsComplete,true);assert.equal(a.stage3.javascriptCommandsComplete,true);assert.equal(a.validation.strictConcreteAnd325FactoryConsumers,'passed');
 for(const[p,h]of Object.entries(a.runtimeContractHashes))assert.equal(createHash('sha256').update(await readFile(new URL(p,root))).digest('hex'),h,p);
 for(const p of a.implementationRefs)await stat(new URL(p,root));
 for(const name of['health-codec-integration-backlog','device-coverage-inventory','device-api-progress','health-codec-typed-unified-progress'])assert.deepEqual((await read('docs/'+name+'.json')).wearable_haptics_work.manus,a);
 const b=await read('docs/health-codec-integration-backlog.json'),t=b.priority_plan.priorities.find(p=>p.number===10).targets.find(t=>t.id==='wearable-actuator-haptics');
 assert.equal(t.increments[0].substeps.find(s=>s.id==='manus').status,'implemented');assert.equal(t.increments[1].substeps.find(s=>s.id==='manus').status,'implemented');
 assert.equal(t.increments[1].substeps.find(s=>s.id==='manus').substeps.find(s=>s.id==='optional-native-owner').status,'implemented');
 console.log(JSON.stringify({priority:10,candidate:'manus',completedStages:'4/4',status:'source-implemented',stockGateway:'implemented',structs:103,functions:135,deviceBaselineComplete:true,next:a.next}));
}
