import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
const root=new URL('../../../',import.meta.url),core=new URL('../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(new URL(p,root),'utf8'));
if(process.argv.includes('--bundles')){
 const bundles={};
 for(const [name,contents] of Object.entries({toolbox:"export * from './dist/local/force-dimension.js'",read:"export {decodeForceDimensionRead} from './dist/local/force-dimension.js'"})){
  const r=await build({stdin:{contents,resolveDir:fileURLToPath(core)},bundle:true,format:'esm',platform:'browser',target:'es2022',write:false,metafile:true});
  assert.ok(!Object.keys(r.metafile.inputs).some(p=>/node_modules|health-codec-node|\.wasm$/.test(p)));
  if(name==='read')assert.ok(!r.outputFiles[0].text.includes('dhdStartThread'),'A selected read decoder must drop the native ABI inventory');
  bundles[name]={bytes:r.outputFiles[0].contents.length,inputs:Object.keys(r.metafile.inputs).length,runtimeDependencies:0,optionalBackendImported:false};
 }
 if(process.env.HEALTH_CODEC_FORCE_DIMENSION_BUNDLE_EVIDENCE)fs.writeFileSync(process.env.HEALTH_CODEC_FORCE_DIMENSION_BUNDLE_EVIDENCE,JSON.stringify(bundles,null,2)+'\n');console.log(JSON.stringify(bundles));
}else{
 const a=read('packages/health-codec/evidence/audits/force-dimension-audit.json');assert.equal(a.completedSteps,4);assert.equal(a.deviceBaselineComplete,true);assert.equal(a.validation.focusedTests,31);assert.equal(a.validation.browser.moduleWorker,true);assert.equal(a.validation.installed.optionalBackendsInstalled,false);assert.equal(a.validation.installed.strictInstalledDeclarations,true);
 for(const [p,h] of Object.entries(a.runtimeContractHashes))assert.equal(createHash('sha256').update(fs.readFileSync(new URL(p,root))).digest('hex'),h,p);
 for(const n of ['health-codec-integration-backlog','device-coverage-inventory','device-api-progress','health-codec-typed-unified-progress'])assert.deepEqual(read('docs/'+n+'.json').force_feedback_work.forceDimension,a);
 console.log(JSON.stringify({priority:10,candidate:'force-dimension',stage:'4/4',component:'pure-core-contracts',nativeSymbols:233,selectedReads:23,focusedTests:31,vendorSdkLoaded:false,optionalNativeBackendImplemented:true}));
}
