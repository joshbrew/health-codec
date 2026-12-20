import test from 'node:test';
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {Worker} from 'node:worker_threads';
import {loadTeslasuitSdk,teslasuitEstimatedAbi} from '../src/integrations/teslasuit/sdk.mjs';
const supported=process.platform==='win32'&&process.arch==='x64';
const options={libraryPath:process.env.HEALTH_CODEC_TESLASUIT_FIXTURE??'C:/missing-test-only.dll',librarySha256:process.env.HEALTH_CODEC_TESLASUIT_FIXTURE_HASH??'0'.repeat(64),abiProfile:'estimated-windows-x64'};
const native=Boolean(supported&&process.env.HEALTH_CODEC_TESLASUIT_FIXTURE&&process.env.HEALTH_CODEC_TESLASUIT_FIXTURE_HASH);
function child(scenario,value=options){return new Promise((resolve,reject)=>{
 const p=fork(new URL('./teslasuit-sdk-child.mjs',import.meta.url),[JSON.stringify(value),scenario],{stdio:['ignore','pipe','pipe','ipc'],windowsHide:true,execArgv:[]});
 let result,stderr='';const timeout=setTimeout(()=>{p.kill();reject(Error('Synthetic SDK child timeout'));},15000);
 p.stdout.resume();p.stderr.on('data',chunk=>{stderr=(stderr+chunk).slice(-4000);});
 p.on('message',message=>{result=message;});p.on('error',error=>{clearTimeout(timeout);reject(error);});
 p.on('exit',(code,signal)=>{clearTimeout(timeout);try{assert.equal(code,0,JSON.stringify({result,stderr,signal}));assert.equal(result?.ok,true,JSON.stringify(result));resolve(result);}catch(error){reject(error);}});
});}
test('estimated ABI metadata is inert, deeply frozen and explicitly unvalidated',()=>{
 assert.equal(teslasuitEstimatedAbi.vendorValidated,false);assert.equal(Object.keys(teslasuitEstimatedAbi.layouts).length,14);
 assert.equal(Object.values(teslasuitEstimatedAbi.layouts).reduce((n,v)=>n+Object.keys(v.fields).length,0),49);
 assert.ok(Object.isFrozen(teslasuitEstimatedAbi.layouts.TsBiaConfig.fields.channels));
 assert.throws(()=>{teslasuitEstimatedAbi.layouts.TsBiaConfig.fields.channels.offset=8;},TypeError);
});
test('malformed options and accessors fail before filesystem/native loading',async()=>{
 for(const value of [null,[],{...options,abiProfile:'verified'},{...options,libraryPath:'relative.dll'},{...options,librarySha256:'secret'}, {...options,extra:true},Object.defineProperty({...options},'libraryPath',{get(){throw Error('must not invoke');},enumerable:true})])await assert.rejects(loadTeslasuitSdk(value),{code:'input'});
});
test('application main process cannot load native SDK',async()=>{
 await assert.rejects(loadTeslasuitSdk(options),{code:supported?'isolation':'platform'});
});
test('worker thread cannot bypass process isolation',async()=>{
 const moduleUrl=new URL('../src/integrations/teslasuit/sdk.mjs',import.meta.url).href;
 const worker=new Worker(`const {parentPort}=require('node:worker_threads');import(${JSON.stringify(moduleUrl)}).then(async m=>{try{await m.loadTeslasuitSdk(${JSON.stringify(options)});parentPort.postMessage('unexpected');}catch(e){parentPort.postMessage(e.code);}});`,{eval:true});
 try{const code=await new Promise((resolve,reject)=>{worker.once('message',resolve);worker.once('error',reject);});assert.equal(code,supported?'isolation':'platform');}finally{await worker.terminate();}
});
test('isolated child rejects missing local SDK before optional loading',{skip:!supported},async()=>{await child('missing',{...options,libraryPath:'C:/health-codec-no-such-sdk.dll'});});
test('isolated child checks pinned binary hash before binding',{skip:!native},async()=>{await child('hash',{...options,librarySha256:'0'.repeat(64)});});
test('synthetic native peer: all bindings, compiler layouts, exact samples and rejected inputs',{skip:!native},async()=>{
 const result=await child('native');assert.equal(result.records,14);assert.equal(result.fields,49);assert.equal(result.nativeFunctions,138);assert.equal(result.rejected,19);
});
test('missing native export rejects the complete binding and caches partial-load failure',{skip:!native||!process.env.HEALTH_CODEC_TESLASUIT_INCOMPLETE_FIXTURE},async()=>{
 const result=await child('symbols',{...options,libraryPath:process.env.HEALTH_CODEC_TESLASUIT_INCOMPLETE_FIXTURE,librarySha256:process.env.HEALTH_CODEC_TESLASUIT_INCOMPLETE_FIXTURE_HASH});assert.equal(result.cachedFailure,true);
});
