import assert from 'node:assert/strict';
import {readFile,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
const root=new URL('../../../',import.meta.url),core=new URL('../',import.meta.url);
const read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
if(process.argv.includes('--bundles')){
 const result={};
 for(const [name,code] of Object.entries({toolbox:"export * from './dist/local/haply.js'",decoder:"export {decodeHaplyFrame} from './dist/local/haply.js'"})){
  const r=await build({stdin:{contents:code,resolveDir:fileURLToPath(core)},bundle:true,format:'esm',platform:'browser',target:'es2022',write:false,metafile:true});
  assert.ok(!Object.keys(r.metafile.inputs).some(p=>/node_modules|health-codec-node|\.wasm$/.test(p)));
  if(name==='decoder')assert.ok(!r.outputFiles[0].text.includes('getVersionRoot'),'State-only bundle must drop HTTP operation tables');
  result[name]={bytes:r.outputFiles[0].contents.length,inputs:Object.keys(r.metafile.inputs).length,runtimeDependencies:0,optionalBackendImported:false};
 }
 if(process.env.HEALTH_CODEC_HAPLY_BUNDLE_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_HAPLY_BUNDLE_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}else{
 const a=await read('packages/health-codec/evidence/audits/haply-audit.json'),s=await read('packages/health-codec/src/integrations/haply/source.json');
 assert.equal(a.status,'selected-monitoring-baseline-complete');assert.equal(a.deviceBaselineComplete,true);assert.equal(a.controlOutputImplemented,false);assert.deepEqual(s.counts,{wsSchemas:45,httpSchemas:43,httpOperations:50});
 assert.equal(a.validation.focusedTests,20);assert.equal(a.validation.independentHttpVectors,50);assert.equal(a.validation.installed.optionalBackendsInstalled,false);
 assert.equal(a.validation.browser.moduleWorker,true);assert.equal(a.physicalOutput,false);
 for(const[p,h]of Object.entries(a.runtimeContractHashes))assert.equal(createHash('sha256').update(await readFile(new URL(p,root))).digest('hex'),h,p);
 for(const p of a.implementationRefs)await stat(new URL(p,root));
 for(const name of ['health-codec-integration-backlog','device-coverage-inventory','device-api-progress','health-codec-typed-unified-progress'])assert.deepEqual((await read('docs/'+name+'.json')).force_feedback_work.haply,a);
 console.log(JSON.stringify({priority:10,candidate:'haply',stages:a.completedSteps+'/4',component:'protocol-toolbox',typedNativeSchemas:88,httpOperations:50,codecTests:20,codecEntryHasTransport:false,physicalOutput:false}));
}
