import assert from 'node:assert/strict';
import {readFile,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {decodeSensoMessage,encodeSensoCommand,sensoDk3Effects} from '../dist/local/senso.js';
const root=new URL('../../../',import.meta.url),core=new URL('../',import.meta.url),read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
async function evidence(value,key){if(process.env[key])await writeFile(process.env[key],JSON.stringify(value,null,2)+'\n');console.log(JSON.stringify(value));}
if(process.argv.includes('--tests')){
 const r=spawnSync(process.execPath,['--test','--test-reporter=tap','tests/senso.test.mjs'],{cwd:core,encoding:'utf8',timeout:30000,windowsHide:true});assert.equal(r.status,0,r.stdout+r.stderr);assert.match(r.stdout,/# skipped 0/);
 await evidence({focusedTests:Number(r.stdout.match(/# tests (\d+)/)[1]),passed:true,expectedNativeShapes:true,ownedRaw:true,sourceClockString:true,sourceNegativeZero:true,arbitraryUtf8Splits:true,boundedJsonAndFraming:true,exactNativeCommands:true,sourceEffectIds:34,actualNodeModuleWorker:true,canonicalWire:true,sdkLoaded:false,transportOpened:false,physicalOutput:false},'HEALTH_CODEC_SENSO_TEST_EVIDENCE');
}else if(process.argv.includes('--bundles')){
 const settings={bundle:true,write:false,metafile:true,format:'esm',platform:'browser',target:'es2022'};
 const r=await build({...settings,entryPoints:[fileURLToPath(new URL('src/local/senso.ts',core))]}),inputs=Object.keys(r.metafile.inputs).map(p=>p.replaceAll('\\','/'));
 assert.ok(!inputs.some(p=>/node_modules|health-codec-node|\/api\/|\/integrations\/(?!senso\/)/.test(p)));
 const single=await build({...settings,stdin:{contents:"import{decodeSensoMessage}from'./src/local/senso.ts';globalThis.decode=decodeSensoMessage;",resolveDir:fileURLToPath(core)}}),retained=Object.values(single.metafile.outputs).flatMap(o=>Object.entries(o.inputs).filter(([,v])=>v.bytesInOutput>0).map(([p])=>p.replaceAll('\\','/')));
 assert.ok(!retained.some(p=>/\/(writer|framer|constants)\.ts$/.test(p)));
 const published=await build({...settings,stdin:{contents:"import{decodeSensoMessage}from'./dist/local/senso.js';globalThis.decode=decodeSensoMessage;",resolveDir:fileURLToPath(core)}}),publishedText=published.outputFiles[0].text;
 assert.ok(!publishedText.includes('VibroLongBuzzStrong')&&!publishedText.includes('maxFramesPerPush'));
 await evidence({bytes:r.outputFiles[0].contents.byteLength,inputs:inputs.length,decoderOnlyBytes:single.outputFiles[0].contents.byteLength,publishedDecoderOnlyBytes:published.outputFiles[0].contents.byteLength,decoderRetainsWriterFramerEffects:false,publishedDecoderRetainsToolbox:false,runtimeDependencies:0,otherIntegrationImported:false,transportImported:false,deviceOwnerImported:false,sdkImported:false},'HEALTH_CODEC_SENSO_BUNDLE_EVIDENCE');
}else if(process.argv.includes('--reference')){
 const source=await read('packages/health-codec/src/integrations/senso/source.json'),base=new URL('.temp/senso-reference/',root);for(const r of source.references)assert.equal(createHash('sha256').update(await readFile(new URL(r.file,base))).digest('hex'),r.sha256,r.file);
 const html=await readFile(new URL('cpp.html',base),'utf8'),blocks=[...html.matchAll(/<pre><code[^>]*>([\s\S]*?)<\/code><\/pre>/g)].map(m=>m[1].replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&'));
 let packets=0,commands=0;for(const block of blocks)for(const line of block.trim().split(/\r?\n/)){let value;try{value=JSON.parse(line);}catch{continue;}if(value.type==='position'||value.type==='raw_data'){const frame=decodeSensoMessage(line,{protocol:'dk3'});assert.equal(frame.kind,value.type);assert.equal(frame.raw.text,line);packets++;}else if(value.type==='vibration'){assert.deepEqual(JSON.parse(encodeSensoCommand(value,{protocol:'dk3',transport:'udp'}).text),value);commands++;}}
 assert.equal(packets,4);assert.equal(commands,6);
 const animator=await readFile(new URL('Senso_Crossplatform_Demo__Assets__Glove_Animator.cs',base),'utf8'),state=animator.match(/\$state\s*=\s*'([^']+)'/)[1];assert.equal(decodeSensoMessage(state,{protocol:'dk3'}).kind,'state');
 const effects=await readFile(new URL('Senso_Crossplatform_Demo__Assets__Senso_Haptic_Material.cs',base),'utf8'),native=Object.fromEntries([...effects.matchAll(/\b(Vibro\w+)\s*=\s*(\d+)/g)].map(m=>[m[1],Number(m[2])]));assert.deepEqual(sensoDk3Effects,native);
 await evidence({hashedSources:source.references.length,dk3DataPackets:packets,dk3EffectPackets:commands,observedStatePackets:1,sampleEffectIds:Object.keys(native).length,sourceShapeParity:true,vendorNetworkExecuted:false,physicalOutput:false},'HEALTH_CODEC_SENSO_REFERENCE_EVIDENCE');
}else{
 const a=await read('packages/health-codec/evidence/audits/senso-audit.json');assert.equal(a.completedSteps,4);assert.equal(a.activeStep,null);assert.equal(a.deviceBaselineComplete,true);assert.equal(a.validation.tests.focusedTests,29);assert.equal(a.validation.reference.sampleEffectIds,34);assert.equal(a.validation.browser.moduleWorker,true);assert.equal(a.validation.installed.optionalBackendsInstalled,false);assert.equal(a.validation.installed.strictInstalledDeclarations,true);assert.equal(a.validation.bundles.transportImported,false);
 assert.equal(a.validation.connection.focusedTests,32);assert.equal(a.validation.connection.workerFaultQuarantine,true);assert.equal(a.validation.connection.actualUdp,true);assert.equal(a.validation.connectionInstalled.strictInstalledDeclarations,true);assert.equal(a.validation.connectionInstalled.optionalBackendsInstalled,false);assert.equal(a.validation.connectionInstalled.proof.actualWorker,true);
 const n=await read('packages/health-codec/src/integrations/senso/native-source.json');assert.equal(n.factory,'connectSenso');assert.equal(n.validation.focusedTests,79);assert.equal(n.validation.vendorNetworkExecuted,false);
 assert.equal(a.validation.commonDevice.focusedTests,17);assert.equal(a.validation.commonInstalled.strictInstalledDeclarations,true);assert.equal(a.validation.commonInstalled.proof.leanSharedPullEntry,true);assert.equal(a.validation.commonInstalled.proof.noUnrelatedRadioImports,true);assert.equal(a.validation.sharedPull.focusedTests,22);assert.equal(a.stage3.commonReadBaselineComplete,true);assert.equal(a.stage3.finiteDriverControls,true);
 const d=await read('packages/health-codec/src/integrations/senso/device-source.json');assert.equal(d.factory,'sensoDevice');assert.equal(d.commonReadBaselineComplete,true);assert.equal(d.stage3Complete,true);
 assert.equal(a.validation.output.focusedTests,66);assert.equal(a.validation.output.outputTests,15);assert.equal(a.validation.output.missingOrUncertainOutputReceiptQuarantine,true);assert.equal(a.validation.outputInstalled.proof.checkedOutputCleanup,true);assert.equal(a.validation.outputInstalled.proof.driverFiniteOutput,true);
 assert.equal(a.validation.finalReview.focusedTests,79);assert.equal(a.validation.finalReview.serverTests,13);assert.equal(a.validation.finalReview.uncertainStartupAndDisconnectRetainServiceQuarantine,true);assert.equal(a.validation.serverInstalled.optionalBackendsInstalled,false);assert.equal(a.validation.serverInstalled.strictInstalledDeclarations,true);assert.equal(a.validation.serverInstalled.proof.actualDk3Udp,true);assert.equal(a.validation.serverInstalled.proof.actualDriverTcp,true);assert.equal(a.validation.serverInstalled.proof.optionalBackendLoaded,false);
 const server=await read('packages/health-codec/src/integrations/senso/server-source.json');assert.equal(server.factory,'sensoServerModule');assert.equal(server.validation.focusedTests,79);assert.equal(a.stage4.exactAudience,true);
 for(const p of a.implementationRefs)await stat(new URL(p,root));for(const[p,h]of Object.entries(a.runtimeContractHashes))assert.equal(createHash('sha256').update(await readFile(new URL(p,root))).digest('hex'),h,p);
 for(const name of ['health-codec-integration-backlog','device-coverage-inventory','device-api-progress','health-codec-typed-unified-progress'])assert.deepEqual((await read('docs/'+name+'.json')).wearable_haptics_work.senso,a);
 console.log(JSON.stringify({priority:10,candidate:'senso',stages:'4/4',sourceEffectIds:34,deviceBaselineComplete:true,next:a.next}));
}
