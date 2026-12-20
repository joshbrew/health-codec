import assert from'node:assert/strict';import{createRequire}from'node:module';
import{loadTeslasuitSdk}from'health-codec-node/teslasuit/sdk';import{createTeslasuitHost}from'health-codec-node/teslasuit/host';import{createTeslasuitOutput}from'health-codec-node/teslasuit/output';
import{createHealthApi}from'health-codec/api';import{teslasuitDevice}from'health-codec/local/teslasuit';
const [options,scenario]=[JSON.parse(process.argv[2]),process.argv[3]];
async function until(predicate){const end=Date.now()+4000;while(!predicate()){if(Date.now()>end)throw Error('Condition timeout: '+scenario);await new Promise(r=>setTimeout(r,2));}}
let result;
try{
 const sdk=await loadTeslasuitSdk(options),ffi=createRequire(import.meta.url)('koffi'),peer=ffi.load(options.libraryPath),fn=(name,type,args)=>peer.func(name,type,args);
 const mode=fn('fixture_mode','void',['int']),fault=fn('fixture_output_mode','void',['int']),count=fn('fixture_output_count','uint32_t',['uint32_t']),value=fn('fixture_output_value','uint64_t',['uint32_t']),angle=fn('fixture_output_angle','float',[]),active=fn('fixture_output_active','bool',['bool']),traceValue=fn('fixture_output_trace','uint32_t',['uint32_t']),sdkCount=fn('fixture_owner_count','int',['uint32_t']),calls=fn('fixture_calls','uint32_t',[]),forbidden=fn('fixture_output_forbidden_count','uint32_t',[]);
 const force=['force','forcePolicy','forceFailure','disableFailure','lateEnable','forceJoin','forceStopJoin','forceClose'].includes(scenario);mode(force?22:20);
 const config={exclusiveInitializationStatuses:[0],initializedOutputStatuses:[0],successfulCommandStatuses:[0]};
 const request={sourceId:'output-peer',selection:{device:{uuid:Uint8Array.from({length:16},(_,i)=>i)},productType:force?2:1,deviceSide:0},expectedSdkVersion:{major:2,minor:5,patch:1,build:7},streams:{ppg:'owned'}};
 const frames=[],host=createTeslasuitHost(sdk,config),signal=new AbortController();let connection,api,definition;
 if(scenario==='common'){
  definition=teslasuitDevice({host,...request});api=createHealthApi({suit:definition});const d=await api.start('suit');connection=d.api.connection();
 }else connection=await host.open(request,{push:async f=>{frames.push(f);},fail(){}},signal.signal);
 const sourceParams=[{type:2,value:18446744073709551615n},{type:1,value:0n}],sourceChannels=[0xabcdef0000000001n];
 const profiles=force?{resistance:{kind:'force',configs:[{bone:18,angle:-0,hardness_percent:10,lock_direction:3}]}}:{pulse:{kind:'touch',params:sourceParams,channels:sourceChannels},asset:{kind:'asset',asset:123n,maximumDurationMs:10n}};
 let policy={maxHoldMs:5000,maxStartMs:1000,profiles},output;
 if(scenario==='policy'||scenario==='forcePolicy'){
  const before=calls();
  const invalidForce=[{bone:18,angle:NaN,hardness_percent:1,lock_direction:3},{bone:18,angle:1,hardness_percent:101,lock_direction:3},{bone:18,angle:1,hardness_percent:1,lock_direction:0}];
  const invalid=[{...policy,maxHoldMs:0},{...policy,maxStartMs:Infinity},{...policy,profiles:{}},{...policy,profiles:{x:{kind:'touch',params:[{type:2,value:1}],channels:[1n]}}},{...policy,profiles:{x:{kind:'touch',params:[{type:2,value:1n},{type:2,value:2n}],channels:[1n]}}},{...policy,profiles:{x:{kind:'touch',params:[{type:2,value:1n}],channels:[0n]}}},...invalidForce.map(c=>({...policy,profiles:{x:{kind:'force',configs:[c]}}}))];
  if(!force)invalid.push({...policy,profiles:{x:{kind:'force',configs:[{bone:18,angle:1,hardness_percent:1,lock_direction:3}]}}});
  for(const bad of invalid)assert.throws(()=>createTeslasuitOutput(connection,bad),{code:'input'});
  assert.throws(()=>createTeslasuitOutput({},policy),{code:'owner'});assert.equal(calls(),before);
 }else{
  const faults={lateCreate:1,createFailure:2,zeroId:3,unknownOutput:4,missingPlayable:5,looped:6,oversize:7,zeroDuration:8,latePlay:9,playFailure:10,stopFailure:11,removeFailure:12,lateEnable:13,forceFailure:14,disableFailure:15,callbackJoin:16,forceJoin:16,stopJoin:17,forceStopJoin:17};
  if(scenario in faults)fault(faults[scenario]);
  if(scenario==='cached')fault(19);
  if(scenario==='startDeadline'){fault(1);policy={...policy,maxStartMs:5};}
  const before=calls();output=createTeslasuitOutput(connection,policy);assert.equal(calls(),before,'Controller creation is native-call inert');
  assert.throws(()=>createTeslasuitOutput(connection,policy),{code:'ownership'});assert.equal(calls(),before);
  const profile=force?'resistance':scenario==='asset'||scenario==='assetTooLong'?'asset':'pulse';
  if(scenario==='input'){
   const countBefore=calls();for(const input of [{holdMs:0},{holdMs:5001},{holdMs:1,amplitude:1},Object.defineProperty({holdMs:1},'signal',{enumerable:true,get(){throw Error('getter executed');}})])await assert.rejects(output.run('pulse',input),{code:'input'});
   await assert.rejects(output.run('unknown',{holdMs:1}),{code:'profile'});await assert.rejects(output.run({toString(){throw Error('must not execute');}},{holdMs:1}),{code:'profile'});
   const aborted=new AbortController();aborted.abort();await assert.rejects(output.run('pulse',{holdMs:1,signal:aborted.signal}),{code:'aborted'});assert.equal(calls(),countBefore);assert.equal(await output.stop(),null);
  }else{
   if(scenario==='mutation'){sourceParams[0].value=3n;sourceChannels[0]=1n;policy.maxStartMs=1;}
   const controller=new AbortController(),holdMs=scenario==='parentLoss'?5000:scenario==='assetTooLong'?2:['identity','cancelActive','close','common','forceClose','observerFailure'].includes(scenario)?1000:scenario==='latePlay'||scenario==='lateEnable'?10:30;
   if(scenario==='identityBefore')mode(24);
   const pending=output.run(profile,{holdMs,signal:controller.signal});let receipt;
   if(scenario==='busy'){await assert.rejects(output.run(profile,{holdMs:30}),{code:'busy'});}
   if(scenario==='cancelBefore'){receipt=await output.stop();assert.equal(receipt.reason,'manual');assert.equal(count(0),0);assert.equal(count(2),0);}
   else if(scenario==='lateCreate'){await until(()=>count(0)===1);receipt=await output.stop();assert.equal(receipt.reason,'manual');assert.equal(count(2),0);}
   else if(scenario==='cancelActive'){await until(()=>count(2)===1);receipt=await output.stop();assert.equal(receipt.reason,'manual');}
   else if(scenario==='observerFailure'){await until(()=>count(2)===1);controller.signal.removeEventListener=()=>{throw Error('Application observer failure');};receipt=await output.stop();assert.equal(receipt.reason,'source');assert.equal(receipt.stop.accepted,true);assert.equal(receipt.remove.accepted,true);}
   else if(scenario==='abort'){await until(()=>count(2)===1);controller.abort();}
   else if(scenario==='identity'){await until(()=>count(2)===1);mode(24);receipt=await output.stop();assert.equal(receipt.result,'unconfirmed');assert.equal(receipt.stop.attempted,false);assert.equal(count(3),0);assert.equal(count(4),0);assert.equal(receipt.identityFailure.code,'identity');}
   else if(scenario==='close'){await until(()=>count(2)===1);receipt=await output.close();await assert.rejects(output.run(profile,{holdMs:1}),{code:'closed'});}
   else if(scenario==='common'||scenario==='forceClose'){
    await until(()=>count(force?5:2)===1);if(api)await api.close();else await connection.close();receipt=await pending;
    const ownerClose=definition?definition.api.lastCloseResult.native:await connection.close();assert.deepEqual(structuredClone(ownerClose.owner.output),structuredClone(receipt));assert.equal(receipt.reason,'closed');
   }else if(scenario==='parentLoss'){
    await until(()=>count(2)===1);process.send({ready:true});await new Promise(resolve=>process.once('disconnect',resolve));const ownerClose=await connection.close();receipt=await pending;assert.equal(ownerClose.owner.output,receipt);assert.equal(receipt.reason,'closed');assert.equal(sdkCount(1),1);
   }
   receipt??=await pending;assert.equal(receipt,await pending);assert.equal(receipt.physicalConfirmation,'not-reported');assert.equal(receipt.vendorValidated,false);
   if(['createFailure','unknownOutput','missingPlayable','looped','oversize','zeroDuration','playFailure','forceFailure','assetTooLong','identityBefore','observerFailure'].includes(scenario)){
    assert.equal(receipt.result,'failed');assert.equal(receipt.quarantined,true);if(!['playFailure','forceFailure','observerFailure'].includes(scenario))assert.equal(count(force?5:2),0);
   }else if(['stopFailure','removeFailure','disableFailure','identity'].includes(scenario)){assert.equal(receipt.result,'unconfirmed');assert.equal(receipt.quarantined,true);}
   else if(['lateCreate','cancelBefore','cancelActive','abort','close','common','forceClose','parentLoss','startDeadline'].includes(scenario))assert.equal(receipt.result,'cancelled');
   else assert.equal(receipt.result,'completed');
   if(scenario==='oversize'){assert.equal(receipt.nativeData.durationMs,18446744073709551615n);assert.equal(receipt.operations.find(o=>o.name==='ts_haptic_get_playable_duration').outputValue,18446744073709551615n);}
   if(scenario==='zeroDuration')assert.equal(receipt.nativeData.durationMs,0n);
   if(scenario==='createFailure'||scenario==='unknownOutput')assert.equal(receipt.playableId,null);
   if(scenario==='zeroId'){assert.equal(receipt.playableId,0n);assert.equal(BigInt(value(3)),0n);assert.equal(BigInt(value(4)),0n);}
   if(scenario==='touch'||scenario==='mutation'||scenario==='busy'||scenario==='callbackJoin'||scenario==='stopJoin'){
    assert.equal(BigInt(value(0)),18446744073709551615n);assert.equal(BigInt(value(1)),0xabcdef0000000001n);assert.equal(BigInt(value(7)),0n);assert.equal(receipt.playableId,18446744073709551615n);assert.equal(count(3),1);assert.equal(count(4),1);
   }
   if(scenario==='asset'){assert.equal(value(8),0);assert.equal(receipt.nativeData.durationMs,5n);}
   if(force){assert.equal(BigInt(value(5)),18n);assert.equal(BigInt(value(10)),18n);assert.equal(BigInt(value(6)),10n);assert.ok(Object.is(angle(),-0));assert.equal(count(6),1);}
   if(scenario==='latePlay'||scenario==='lateEnable'){assert.ok(receipt.expiresMonotonicNs<process.hrtime.bigint());assert.equal(count(force?5:2),1);assert.equal(count(force?6:3),1);}
   if(scenario==='callbackJoin'||scenario==='forceJoin')await until(()=>frames.length>0);
   if(scenario==='cached'){
    const first=value(9),again=await output.run('pulse',{holdMs:10});assert.equal(first,value(9));assert.equal(BigInt(value(0)),18446744073709551615n,'A mutable native input buffer must be restored from the fixed host profile');assert.equal(again.cueId,receipt.cueId+1n);assert.equal(count(0),2);assert.equal(count(3),2);assert.equal(count(4),2);
   }
   if(receipt.quarantined&&!output.stats().closed)await assert.rejects(output.run(profile,{holdMs:1}),{code:'quarantined'});
   if(scenario==='idle'){const last=output.stats().lastReceipt,callCount=calls();assert.equal(await output.stop(),null);assert.equal(output.stats().lastReceipt,last);assert.equal(calls(),callCount);}
  }
  await output.close();
 }
 if(api)await api.close();else await connection.close();
 const trace=Array.from({length:20},(_,i)=>traceValue(i)).filter(Boolean);
 if(trace.includes(3))assert.ok(trace.indexOf(3)<trace.indexOf(20));if(trace.includes(4))assert.ok(trace.indexOf(4)<trace.indexOf(20));if(trace.includes(6))assert.ok(trace.indexOf(6)<trace.indexOf(20));assert.ok(trace.indexOf(20)<trace.indexOf(21));
 assert.equal(sdkCount(1),1);assert.equal(sdkCount(3),1);assert.equal(forbidden(),0);if(!['disableFailure','identity'].includes(scenario)){assert.equal(active(true),false);assert.equal(active(false),false);}
 result={ok:true,scenario,syntheticOnly:true,physicalOutput:false,vendorValidated:false,parentDisconnected:!process.connected};
}catch(error){result={ok:false,error:String(error.stack??error)};process.exitCode=1;}
if(process.connected){process.send(result);process.disconnect();}else console.log(JSON.stringify(result));
