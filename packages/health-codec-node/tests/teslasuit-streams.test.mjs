import test from 'node:test';
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {startTeslasuitStreams} from 'health-codec-node/teslasuit/streams';
const native=process.platform==='win32'&&process.arch==='x64'&&Boolean(process.env.HEALTH_CODEC_TESLASUIT_FIXTURE&&process.env.HEALTH_CODEC_TESLASUIT_FIXTURE_HASH);
const options={libraryPath:process.env.HEALTH_CODEC_TESLASUIT_FIXTURE,librarySha256:process.env.HEALTH_CODEC_TESLASUIT_FIXTURE_HASH,abiProfile:'estimated-windows-x64'};
function child(scenario){return new Promise((resolve,reject)=>{
 const p=fork(new URL('./teslasuit-streams-child.mjs',import.meta.url),[JSON.stringify(options),scenario],{stdio:['ignore','ignore','pipe','ipc'],windowsHide:true,execArgv:[]});
 let result,stderr='';const timer=setTimeout(()=>{p.kill();reject(Error('Native callback child timeout: '+scenario));},12000);
 p.stderr.on('data',v=>{stderr=(stderr+v).slice(-4000);});p.on('message',v=>{result=v;});p.on('error',e=>{clearTimeout(timer);reject(e);});
 p.on('exit',(code,signal)=>{clearTimeout(timer);try{assert.equal(code,0,JSON.stringify({result,stderr,signal}));assert.equal(result?.ok,true,JSON.stringify(result));resolve();}catch(e){reject(e);}});
});}
test('stream entry imports without native loading and rejects an unowned SDK binding',async()=>{await assert.rejects(startTeslasuitStreams({},{}),{code:'binding'});});
for(const scenario of ['all','attached','by-value','validation','pre-abort','start-failure','registration-failure','abort-start','badStatus','unknownGood','oversize','arena','calls','bytes','backpressure','identity','reentrant','countStatus','duplicate','joinedThread','foreignThread','stopFailure','consumerFailure','consumerUndefined','closeInConsumer','diagnosticBackpressure','indexStatus','zeroTimestamp','emptyNodes','emptySamples','stopJoinedThread','registrationJoinedThread'])test('synthetic native callback lifecycle: '+scenario,{skip:!native},async()=>{await child(scenario);});
