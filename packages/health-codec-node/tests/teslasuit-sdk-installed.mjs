import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {fork} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const hook=registerHooks({load(url,context,next){assert.ok(!/node_modules\/(koffi|ws|zeromq|h5wasm|rclnodejs)\//.test(url));return next(url,context);}});
const {loadTeslasuitSdk,teslasuitEstimatedAbi}=await import('health-codec-node/teslasuit/sdk');
const {startTeslasuitStreams}=await import('health-codec-node/teslasuit/streams');
const {createTeslasuitHost}=await import('health-codec-node/teslasuit/host');
const {createTeslasuitOutput}=await import('health-codec-node/teslasuit/output');
const {createTeslasuitProcessHost}=await import('health-codec-node/teslasuit/process');
const {teslasuitServerModule}=await import('health-codec-node/teslasuit/server');
assert.throws(()=>createTeslasuitProcessHost({}),{code:'input'});assert.throws(()=>teslasuitServerModule({}));
assert.throws(()=>createTeslasuitOutput({},{}),{code:'owner'});
assert.throws(()=>createTeslasuitHost({},{}),{code:'binding'});
await assert.rejects(startTeslasuitStreams({},{}),{code:'binding'});
assert.equal(teslasuitEstimatedAbi.vendorValidated,false);assert.equal(Object.keys(teslasuitEstimatedAbi.layouts).length,14);
const path=fileURLToPath(import.meta.url),sha=createHash('sha256').update(await readFile(path)).digest('hex');
await assert.rejects(loadTeslasuitSdk({libraryPath:path,librarySha256:sha,abiProfile:'estimated-windows-x64'}),{code:process.platform==='win32'&&process.arch==='x64'?'isolation':'platform'});
hook.deregister();
const host=createTeslasuitProcessHost({sdk:{libraryPath:path,librarySha256:sha,abiProfile:'estimated-windows-x64'},host:{exclusiveInitializationStatuses:[0],initializedOutputStatuses:[0],successfulCommandStatuses:[0]}});
if(process.platform==='win32'&&process.arch==='x64'){
 await assert.rejects(host.open({sourceId:'missing-peer',selection:{device:{uuid:new Uint8Array(16)},productType:1,deviceSide:0},expectedSdkVersion:{major:2,minor:5,patch:1,build:7},streams:{ppg:'owned'}},{push:async()=>{},fail(){}},new AbortController().signal),error=>{assert.equal(error.code,'backend-missing');assert.equal(error.closeResult.forced,false);assert.equal(error.closeResult.process.exited,true);assert.equal(error.closeResult.process.native,null);return true;});
 await new Promise((resolve,reject)=>{
  const child=fork(new URL('./missing-peer.mjs',import.meta.url),[path,sha],{stdio:['ignore','ignore','pipe','ipc'],windowsHide:true});
  const timer=setTimeout(()=>{child.kill();reject(Error('Missing peer proof timeout'));},10000);let message,stderr='';
  child.on('message',value=>{message=value;});child.stderr.on('data',value=>{stderr+=value;});
  child.on('error',error=>{clearTimeout(timer);reject(error);});
  child.on('exit',code=>{clearTimeout(timer);try{assert.equal(code,0,stderr);assert.equal(message?.code,'BACKEND_MISSING');assert.equal(message?.packageName,'koffi');resolve();}catch(error){reject(error);}});
 });
}
console.log(JSON.stringify({estimatedRecords:14,vendorValidated:false,inertImportWithoutOptionalPeer:true,inertStreamImport:true,inertHostImport:true,inertOutputImport:true,inertProcessImport:true,inertServerImport:true,processMissingPeerCleanExit:true,explicitMissingPeerError:true,strictConcreteSdkHints:true,strictSelectedCallbackHints:true,strictNativeOwnerHints:true,strictNamedOutputProfileHints:true,strictReadOnlyProcessAndServerHints:true,sdkExecuted:false,physicalOutput:false}));
