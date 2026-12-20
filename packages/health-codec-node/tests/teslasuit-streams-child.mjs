import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {loadTeslasuitSdk} from 'health-codec-node/teslasuit/sdk';
import {startTeslasuitStreams} from 'health-codec-node/teslasuit/streams';
const [options,scenario]=[JSON.parse(process.argv[2]),process.argv[3]];
const tick=()=>new Promise(r=>setImmediate(r));
async function until(predicate){const end=Date.now()+3000;while(!predicate()){if(Date.now()>end)throw Error('Condition timeout: '+scenario);await new Promise(r=>setTimeout(r,2));}}
try{
 const sdk=await loadTeslasuitSdk(options),ffi=createRequire(import.meta.url)('koffi'),peer=ffi.load(options.libraryPath);
 const call=(name,type,args)=>peer.func(name,type,args);
 const mode=call('fixture_mode','void',['int']),emit=call('fixture_emit','void',['uint32_t']),emitAsync=call('fixture_emit_async','void',['uint32_t']);
 const starts=call('fixture_start_count','uint32_t',['uint32_t']),stops=call('fixture_stop_count','uint32_t',['uint32_t']),active=call('fixture_is_active','bool',['uint32_t']),calls=call('fixture_calls','uint32_t',[]),pending=call('fixture_pending_count','int',[]);
 const device=0x123456789abcdef0n,frames=[],diagnostics=[];
 const all={mocapSensors:'owned',mocapSkeleton:'owned',ppg:'owned',hrv:'owned',rawPpg:'owned',emg:'owned',bia:'attached',currentFeedback:'attached',forcePositions:'owned'};
 const base={device,streams:{ppg:'owned'},initializedOutputStatuses:[0],successfulCommandStatuses:[0],onFrame:f=>{frames.push(f);},onError:d=>{diagnostics.push(d);}};
 const selection={mocapSensorIndexes:[7],skeletonBoneIndexes:[7],biomechanicalIndexes:[1],forceJointIndexes:[18],emgChannelIndexesByNode:{7:[9]}};
 let session;
 if(scenario==='by-value'){
  assert.equal(sdk.api.ts_emg_set_options(device,{lower_bandwidth:3,upper_bandwidth:40,sampling_frequency:512,sample_size:4}),559);
  const before=calls();
  for(const record of [{lower_bandwidth:3,upper_bandwidth:40,sampling_frequency:512,sample_size:256},{lower_bandwidth:3,upper_bandwidth:40,sampling_frequency:512},{lower_bandwidth:3,upper_bandwidth:40,sampling_frequency:512,sample_size:4,extra:1},Object.defineProperty({lower_bandwidth:3,upper_bandwidth:40,sampling_frequency:512},'sample_size',{enumerable:true,get(){throw Error('getter invoked');}})])assert.throws(()=>sdk.api.ts_emg_set_options(device,record),{code:'input'});
  assert.equal(calls(),before);
 }else if(scenario==='validation'){
  const before=calls();
  for(const extra of [{streams:{}},{streams:{bia:'owned'}},{streams:{ppg:'owned',hrv:'attached'}},{streams:{mocapSensors:'owned'}},{streams:{emg:'owned'}},{initializedOutputStatuses:[]},{initializedOutputStatuses:[-1]},{successfulCommandStatuses:[2147483648]},{selection:{mocapSensorIndexes:[7,7]}},{limits:{maxQueuedFrames:0}},Object.defineProperty({},'device',{enumerable:true,get(){throw Error('must not evaluate');}})]){
   const value=Object.getOwnPropertyDescriptor(extra,'device')?.get?Object.defineProperty({...base},'device',Object.getOwnPropertyDescriptor(extra,'device')):{...base,...extra};
   await assert.rejects(startTeslasuitStreams(sdk,value),{code:'input'});
  }
  await assert.rejects(startTeslasuitStreams({},base),{code:'binding'});assert.equal(calls(),before);
 }else if(scenario==='pre-abort'){
  const controller=new AbortController();controller.abort();await assert.rejects(startTeslasuitStreams(sdk,{...base,signal:controller.signal}),{code:'aborted'});assert.equal(calls(),0);
 }else if(scenario==='start-failure'||scenario==='registration-failure'){
  mode(scenario==='start-failure'?8:10);let failure;
  await assert.rejects(startTeslasuitStreams(sdk,base),error=>{failure=error;return error.code===(scenario==='start-failure'?'start':'registration');});
  assert.equal(failure.closeResult.callbacksDrained,false);assert.equal(failure.closeResult.callbacksRetained,1);
  assert.equal(stops(1),scenario==='start-failure'?1:0);assert.equal(active(1),false);
  const before=calls();emit(2);await tick();assert.equal(calls(),before);assert.equal(frames.length,0);
 }else if(scenario==='abort-start'){
  mode(13);const controller=new AbortController();const start=startTeslasuitStreams(sdk,{...base,signal:controller.signal});
  await until(()=>starts(1)===1);controller.abort();let failure;
  await assert.rejects(start,error=>{failure=error;return error.code==='aborted';});assert.equal(stops(1),1);assert.equal(active(1),false);assert.equal(failure.closeResult.callbacksDrained,false);
 }else{
  let settings={...base};
  const special={badStatus:2,unknownGood:3,oversize:4,identity:5,reentrant:6,countStatus:7,stopFailure:9,duplicate:11,joinedThread:12,indexStatus:14,zeroTimestamp:16,emptySamples:17,stopJoinedThread:18,registrationJoinedThread:19};
  if(scenario in special)mode(special[scenario]);
  if(['all','attached'].includes(scenario))settings={...base,streams:scenario==='all'?all:Object.fromEntries(Object.keys(all).map(k=>[k,'attached'])),selection,limits:{maxQueuedFrames:16}};
  if(['oversize','emptySamples'].includes(scenario))settings={...base,streams:{rawPpg:'owned',emg:'owned'},selection};
  if(scenario==='reentrant')settings={...base,streams:{mocapSensors:'owned'},selection};
  if(scenario==='arena')settings={...base,streams:{mocapSensors:'owned'},selection:{...selection,mocapSensorIndexes:[1,2,3,4]},limits:{maxFrameBytes:256}};
  if(scenario==='calls')settings={...base,limits:{maxNativeCalls:2}};
  if(scenario==='bytes')settings={...base,limits:{maxQueuedBytes:256}};
  let release,diagnosticCalls=0;
  if(scenario==='backpressure')settings={...base,limits:{maxQueuedFrames:1},onFrame:async f=>{frames.push(f);await new Promise(r=>{release=r;});}};
  if(scenario==='consumerFailure'||scenario==='consumerUndefined')settings={...base,onFrame:async()=>{throw scenario==='consumerFailure'?Error('application failure'):undefined;}};
  if(scenario==='closeInConsumer')settings={...base,onFrame:async f=>{const r=await session.close();assert.equal(r.deliveryInFlight,true);frames.push(f);}};
  if(scenario==='diagnosticBackpressure'){mode(7);settings={...base,onError:async()=>{diagnosticCalls++;if(diagnosticCalls===1)await new Promise(r=>{release=r;});}};}
  session=await startTeslasuitStreams(sdk,settings);
  if(scenario==='all'||scenario==='attached'){
   for(let i=0;i<9;i++)emit(i);await until(()=>session.stats().delivered===9);
   assert.deepEqual(frames.map(f=>f.sequence),[1,2,3,4,5,6,7,8,9]);
   assert.ok(Object.is(frames[0].data.sensors[0].sensor.value.accel.x,-0));assert.equal(frames[0].data.sensors[0].sensor.value.timestamp,18446744073709551615n);
   assert.equal(frames[1].data.foot_contacts.value.left_foot,-7);assert.equal(frames[2].data.nodes[0].heart_rate.value,0);assert.equal(frames[2].data.nodes[0].is_heart_rate_valid.value,false);
   assert.deepEqual(Array.from(frames[4].data.nodes[0].green_data.value),[0n,18446744073709551615n]);assert.ok(Object.is(frames[3].data.hrv.value.sdnn,-0));
   assert.deepEqual(Array.from(frames[5].data.nodes[0].channels[0].channel_data.value),[-9223372036854775808n,9223372036854775807n]);assert.equal(frames[5].data.nodes[0].timestamps.value.length,1);
   assert.deepEqual(Array.from(frames[6].data.channels[0].frequencies.value),[500,500]);assert.equal(frames[6].data.channels[0].measurements.length,2);assert.equal(frames[6].data.channels[0].measurements[0].complex_value.value.real_value,-2147483647);
   assert.equal(frames[7].data.nodes[0].channels[0].channel_value.value,0);assert.ok(Object.is(frames[8].data.joints[0].flexion_angle.value,-0));
   if(scenario==='all'){
    // Real native getter copies pass the existing canonical core host/getter validator.
    // Identity/connection remains an explicit simulated outer host;no vendor SDK acceptance is implied.
    const {createHealthApi}=await import('health-codec/api');const{teslasuitDevice}=await import('health-codec/local/teslasuit');
    const {teslasuitHostFixture,selected,sdkVersion}=await import('../../health-codec/tests/fixtures/teslasuit-device.mjs');
    const f=teslasuitHostFixture(),api=createHealthApi({suit:teslasuitDevice({host:f.host,sourceId:'native-copy-proof',selection:selected,expectedSdkVersion:sdkVersion,streams:all})}),d=await api.start('suit');
    for(const frame of frames){const send=f.emit(frame.kind,{data:frame.data});const result=await d.getEvents();await send;assert.equal(result.status,'ok');assert.equal(result.raw.kind,frame.kind);}await api.close();
   }
   const receipt=await session.close();assert.equal(receipt.stops.length,scenario==='all'?5:0);
   for(let i=0;i<7;i++){const expected=scenario==='all'&&[0,1,2,3,6].includes(i)?1:0;assert.equal(starts(i),expected);assert.equal(stops(i),expected);}
  }else if(scenario==='backpressure'){
   emit(2);await until(()=>session.stats().inFlight);const before=calls();for(let i=0;i<10;i++)emit(2);
   assert.equal(session.stats().droppedCapacity,10);assert.equal(calls(),before);release();await until(()=>session.stats().delivered===1);
  }else if(scenario==='diagnosticBackpressure'){
   emit(2);await until(()=>release!==undefined);for(let i=0;i<20;i++){emit(2);await tick();}assert.equal(diagnosticCalls,1);release();await until(()=>diagnosticCalls===2);assert.equal(session.stats().copyFailures,21);
  }else if(scenario==='joinedThread'||scenario==='registrationJoinedThread'){
   await until(()=>session.stats().delivered===1);assert.equal(frames[0].kind,'ppg');
  }else if(scenario==='foreignThread'){
   emitAsync(2);await until(()=>pending()===0&&session.stats().delivered===1);assert.equal(frames[0].data.nodes[0].timestamp.value,18446744073709551615n);
  }else{
   if(scenario==='emptyNodes')mode(1);
   emit(scenario==='reentrant'||scenario==='arena'?0:scenario==='oversize'||scenario==='emptySamples'?4:2);
   if(scenario==='emptySamples')emit(5);
   await tick();await tick();
   if(['oversize','arena','calls','countStatus','duplicate'].includes(scenario)){
    assert.equal(frames.length,0);assert.equal(session.stats().copyFailures,1);assert.equal(session.stats().lastDiagnostic.code,scenario==='duplicate'?'format':scenario==='countStatus'?'unavailable':'capacity');
    if(scenario==='countStatus'){assert.equal(session.stats().lastDiagnostic.getter,'ts_ppg_get_number_of_nodes');assert.equal(session.stats().lastDiagnostic.nativeStatus,-2147483643);}
   }else if(scenario==='bytes'){assert.equal(frames.length,0);assert.equal(session.stats().droppedCapacity,1);}
   else if(scenario==='identity'){assert.equal(frames.length,0);assert.equal(session.stats().rejectedIdentity,1);}
   else if(scenario==='consumerFailure'||scenario==='consumerUndefined'){await until(()=>session.stats().phase==='closed');assert.equal(session.stats().deliveryFailures,1);assert.equal(stops(1),1);assert.equal(session.stats().lastDiagnostic.code,'delivery');}
   else{
    await until(()=>frames.length===(scenario==='emptySamples'?2:1));
    if(scenario==='badStatus'||scenario==='unknownGood'){assert.equal(frames[0].data.nodes[0].heart_rate.available,false);assert.equal(frames[0].data.nodes[0].heart_rate.value,null);assert.equal(frames[0].data.nodes[0].heart_rate.status,scenario==='badStatus'?-2147483641:7);}
    if(scenario==='reentrant')assert.equal(session.stats().droppedReentrant,1);
    if(scenario==='zeroTimestamp')assert.equal(frames[0].data.nodes[0].timestamp.value,0n);
    if(scenario==='emptyNodes')assert.equal(frames[0].data.nodes.length,0);
    if(scenario==='indexStatus'){assert.equal(frames[0].data.node_indexes.available,false);assert.equal(frames[0].data.nodes.length,0);}
    if(scenario==='emptySamples'){assert.equal(frames[0].data.nodes[0].red_data.value.length,0);assert.equal(frames[1].data.nodes[0].channels[0].channel_data.value.length,0);}
   }
  }
  const receipt=await session.close();assert.equal(receipt,await session.close());assert.equal(receipt.callbacksDrained,false);assert.equal(receipt.deviceHandleClosed,false);assert.equal(receipt.sdkReleased,false);
  if(scenario==='stopFailure'){assert.equal(receipt.stops[0].accepted,false);assert.equal(receipt.stops[0].status,-2147483644);}
  const before=calls(),lateBefore=session.stats().lateCallbacks;emit(2);await tick();assert.equal(calls(),before);assert.equal(session.stats().lateCallbacks,lateBefore+Number(Boolean(settings.streams.ppg)));
  await assert.rejects(startTeslasuitStreams(sdk,base),{code:'ownership'});
 }
 process.send({ok:true,scenario,vendorValidated:false,syntheticOnly:true,physicalOutput:false});
}catch(error){process.send({ok:false,error:String(error.stack??error)});process.exitCode=1;}
process.disconnect();
