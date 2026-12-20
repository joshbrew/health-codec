import test from 'node:test';import assert from 'node:assert/strict';import{fork}from'node:child_process';
import{createTeslasuitHost}from'health-codec-node/teslasuit/host';
const native=process.platform==='win32'&&process.arch==='x64'&&Boolean(process.env.HEALTH_CODEC_TESLASUIT_FIXTURE&&process.env.HEALTH_CODEC_TESLASUIT_FIXTURE_HASH);
const options={libraryPath:process.env.HEALTH_CODEC_TESLASUIT_FIXTURE,librarySha256:process.env.HEALTH_CODEC_TESLASUIT_FIXTURE_HASH,abiProfile:'estimated-windows-x64'};
function child(scenario){return new Promise((resolve,reject)=>{
 const p=fork(new URL('./teslasuit-host-child.mjs',import.meta.url),[JSON.stringify(options),scenario],{windowsHide:true,stdio:['ignore','ignore','pipe','ipc'],execArgv:[]});let result,stderr='';
 const timer=setTimeout(()=>{p.kill();reject(Error('Synthetic SDK owner timeout: '+scenario));},15000);
 p.on('message',v=>{result=v;});p.stderr.on('data',v=>{stderr=(stderr+v).slice(-4000);});p.on('error',e=>{clearTimeout(timer);reject(e);});
 p.on('exit',(code,signal)=>{clearTimeout(timer);try{assert.equal(code,0,JSON.stringify({result,stderr,signal}));assert.equal(result?.ok,true,JSON.stringify(result));resolve();}catch(error){reject(error);}});
});}
test('owner entry is inert and rejects an unknown binding',()=>{assert.throws(()=>createTeslasuitHost({},{}),{code:'binding'});});
for(const scenario of ['all','basic','validation','version','initFailure','product','side','id','nullId','duplicate','overflow','missing','nullOpen','serial','utf8','stringBound','registration','startupDetach','metadataDetach','removedAfterOpen','producerFailure','abortInit','abortOpen','concurrent','path','nullMetadata','eventBackpressure','consumerFailure','detach','unknownEvent','badEvent','foreignEvent','privateIdentity','lateJoins','stopFailure'])test('synthetic SDK owner and common handle: '+scenario,{skip:!native},async()=>{await child(scenario);});
