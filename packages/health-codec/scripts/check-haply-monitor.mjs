import assert from 'node:assert/strict';import{readFile,writeFile,stat}from'node:fs/promises';import{createHash}from'node:crypto';import{fileURLToPath}from'node:url';import{build}from'esbuild';
const root=new URL('../../../',import.meta.url),core=new URL('../',import.meta.url),read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
if(process.argv.includes('--bundles')){
 const result={};for(const name of ['haplyDevice','haplyEventsDevice']){
  const r=await build({stdin:{contents:`export {${name}} from './dist/local/haply-device.js'`,resolveDir:fileURLToPath(core)},bundle:true,format:'esm',platform:'browser',target:'es2022',write:false,metafile:true});
  assert.ok(!Object.keys(r.metafile.inputs).some(p=>/node_modules|health-codec-node|\.wasm$|local\/(?:index|serial|bluetooth)\.js/.test(p)));
  result[name]={bytes:r.outputFiles[0].contents.length,inputs:Object.keys(r.metafile.inputs).length,optionalBackendImported:false,runtimeDependencies:0};
 }
 if(process.env.HEALTH_CODEC_HAPLY_MONITOR_BUNDLE_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_HAPLY_MONITOR_BUNDLE_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}else{
 const a=await read('packages/health-codec/evidence/audits/haply-audit.json');assert.equal(a.completedSteps,4);assert.equal(a.deviceBaselineComplete,true);assert.equal(a.stage3.readOnly,true);
 assert.equal(a.stage3.validation.focusedTests,52);assert.equal(a.stage3.validation.monitorTests,31);assert.equal(a.stage3.validation.browser.moduleWorker,true);assert.equal(a.stage3.validation.installed.optionalBackendsInstalled,false);
 for(const [p,h]of Object.entries(a.runtimeContractHashes))assert.equal(createHash('sha256').update(await readFile(new URL(p,root))).digest('hex'),h,p);
 for(const p of a.implementationRefs)await stat(new URL(p,root));
 for(const name of ['health-codec-integration-backlog','device-coverage-inventory','device-api-progress','health-codec-typed-unified-progress'])assert.deepEqual((await read('docs/'+name+'.json')).force_feedback_work.haply,a);
 console.log(JSON.stringify({priority:10,candidate:'haply',stages:a.completedSteps+'/4',component:'selected-monitoring',commonHandles:2,componentTests:52,outputDispatched:false,physicalDevice:false,next:a.next}));
}
