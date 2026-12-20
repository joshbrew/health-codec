import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {loadTeslasuitSdk} from 'health-codec-node/teslasuit/sdk';
import {createTeslasuitHost} from 'health-codec-node/teslasuit/host';
import {teslasuitDevice} from 'health-codec/local/teslasuit';
import {createHealthApi} from 'health-codec/api';
const [load,scenario]=[JSON.parse(process.argv[2]),process.argv[3]];
const tick=()=>new Promise(r=>setImmediate(r));
async function until(predicate){const end=Date.now()+4000;while(!predicate()){if(Date.now()>end)throw Error('Condition timeout: '+scenario);await new Promise(r=>setTimeout(r,2));}}
try{
 const sdk=await loadTeslasuitSdk(load),ffi=createRequire(import.meta.url)('koffi'),peer=ffi.load(load.libraryPath),fn=(name,result,args)=>peer.func(name,result,args);
 const mode=fn('fixture_mode','void',['int']),count=fn('fixture_owner_count','int',['uint32_t']),calls=fn('fixture_calls','uint32_t',[]),initialized=fn('fixture_sdk_initialized','bool',[]);
 const emit=fn('fixture_emit','void',['uint32_t']),event=fn('fixture_emit_event','void',['int','bool']),eventAsync=fn('fixture_event_async','void',['int','bool']);
 mode(20);const uuid=Uint8Array.from({length:16},(_,i)=>i),version={major:2,minor:5,patch:1,build:7};
 const config={exclusiveInitializationStatuses:[0],initializedOutputStatuses:[0],successfulCommandStatuses:[0],selection:{mocapSensorIndexes:[7],skeletonBoneIndexes:[7],biomechanicalIndexes:[1],forceJointIndexes:[18],emgChannelIndexesByNode:{7:[9]}}};
 const request={sourceId:'native-owner-test',selection:{device:{uuid},productType:1,deviceSide:0,serial:'synthetic-serial'},expectedSdkVersion:version,streams:{ppg:'owned'}};
 const seen=[],callbacks={push:async frame=>{seen.push(frame);},fail(){}};
 const controller=new AbortController();let connection,host;
 if(scenario==='validation'){
  for(const extra of [{exclusiveInitializationStatuses:[]},{exclusiveInitializationStatuses:[-1]},{maxDevices:0},{maxStringBytes:65537},{dataDirectory:'relative'}, {dataDirectory:'C:/bad\0name'},{dataDirectory:'C:/\ud800'},{onDiagnostic:1}])assert.throws(()=>createTeslasuitHost(sdk,{...config,...extra}),{code:'input'});
  assert.throws(()=>createTeslasuitHost({},config),{code:'binding'});host=createTeslasuitHost(sdk,config);
  for(const extra of [{sourceId:''},{sourceId:'\ud800'},{selection:{...request.selection,device:{uuid:new Uint8Array(15)}}},{expectedSdkVersion:{...version,build:NaN}},{streams:{bia:'owned'}},{streams:{ppg:'owned',hrv:'attached'}}])await assert.rejects(host.open({...request,...extra},callbacks,controller.signal),{code:'input'});
  const noIndexes=createTeslasuitHost(sdk,{exclusiveInitializationStatuses:[0],initializedOutputStatuses:[0],successfulCommandStatuses:[0]});
  await assert.rejects(noIndexes.open({...request,streams:{emg:'owned'}},callbacks,controller.signal),{code:'input'});
  const aborted=new AbortController();aborted.abort();await assert.rejects(host.open(request,callbacks,aborted.signal),{code:'aborted'});assert.equal(calls(),0);
 }else if(scenario==='version'){
  host=createTeslasuitHost(sdk,config);let failure;
  await assert.rejects(host.open({...request,expectedSdkVersion:{...version,build:8}},callbacks,controller.signal),e=>{failure=e;return e.code==='version';});assert.equal(count(0),0);assert.equal(count(1),0);assert.equal(failure.closeResult.handleId,null);
  // Pure version rejection acquired no SDK resources;another owner may still initialize in this process.
  connection=await createTeslasuitHost(sdk,config).open(request,callbacks,controller.signal);await connection.close();assert.equal(count(0),1);assert.equal(count(1),1);
 }else if(['initFailure','product','side','id','nullId','duplicate','overflow','missing','nullOpen','serial','utf8','stringBound','registration','startupDetach','metadataDetach','removedAfterOpen','producerFailure'].includes(scenario)){
  const modes={initFailure:21,product:22,side:23,id:24,duplicate:25,overflow:26,missing:27,nullOpen:28,serial:29,utf8:31,stringBound:32,registration:36,startupDetach:35,metadataDetach:37,removedAfterOpen:38,nullId:48,producerFailure:8};mode(modes[scenario]);
  host=createTeslasuitHost(sdk,{...config,...(scenario==='stringBound'?{maxStringBytes:8}:{})});let failure;
  const codes={initFailure:'initialization',overflow:'capacity',utf8:'format',stringBound:'capacity',registration:'registration',startupDetach:'device-event',metadataDetach:'device-event',producerFailure:'source'};
  await assert.rejects(host.open(request,callbacks,controller.signal),e=>{failure=e;return e.code===(codes[scenario]??'identity');});
  const r=failure.closeResult;assert.equal(r.forced,true);assert.equal(r.callbacksDrained,false);assert.equal(count(0),1);assert.equal(count(1),scenario==='initFailure'?0:1);
  assert.equal(initialized(),scenario==='initFailure');assert.equal(count(3),count(2)-(scenario==='nullOpen'?1:0));
  if(scenario==='initFailure'){assert.equal(r.owner.initializationOwned,false);assert.equal(r.sdkReleased,false);assert.equal(r.owner.initializationStatus,1);}
  if(scenario==='startupDetach'||scenario==='metadataDetach')assert.equal(r.owner.terminalEvent.event,2);
  if(scenario==='producerFailure')assert.equal(r.owner.stream.stops[0].accepted,true);
  await assert.rejects(createTeslasuitHost(sdk,config).open(request,callbacks,controller.signal),{code:'ownership'});
 }else if(scenario==='abortInit'||scenario==='abortOpen'){
  mode(scenario==='abortInit'?33:34);host=createTeslasuitHost(sdk,config);const opening=host.open(request,callbacks,controller.signal);
  await until(()=>count(scenario==='abortInit'?0:2)===1);controller.abort();let failure;await assert.rejects(opening,e=>{failure=e;return e.code==='aborted';});
  assert.equal(count(1),1);assert.equal(count(3),scenario==='abortInit'?0:1);assert.equal(failure.closeResult.sdkReleased,true);assert.equal(initialized(),false);
 }else if(scenario==='concurrent'){
  mode(33);host=createTeslasuitHost(sdk,config);const opening=host.open(request,callbacks,controller.signal);
  await assert.rejects(createTeslasuitHost(sdk,config).open(request,callbacks,controller.signal),{code:'ownership'});connection=await opening;await connection.close();assert.equal(count(0),1);assert.equal(count(1),1);
 }else if(scenario==='path'){
  const path='C:/synthetic SDK/данные';host=createTeslasuitHost(sdk,{...config,dataDirectory:path});connection=await host.open(request,callbacks,controller.signal);
  const byte=fn('fixture_path_byte','uint8_t',['uint32_t']),encoded=Buffer.from(path+'\0');assert.deepEqual(Uint8Array.from({length:encoded.length},(_,i)=>byte(i)),new Uint8Array(encoded));await connection.close();assert.equal(count(0),1);assert.equal(count(1),1);
 }else if(scenario==='nullMetadata'){
  mode(30);const r={...request,selection:{device:request.selection.device,productType:1,deviceSide:0}};
  connection=await createTeslasuitHost(sdk,config).open(r,callbacks,controller.signal);assert.equal(connection.descriptor.serial,null);assert.equal(connection.descriptor.name,null);await connection.close();
 }else if(scenario==='eventBackpressure'){
  let release;host=createTeslasuitHost(sdk,{...config,maxQueuedDeviceEvents:2});connection=await host.open(request,{push:async frame=>{seen.push(frame);await new Promise(r=>{release=r;});},fail(){}},controller.signal);
  event(1,true);await until(()=>release!==undefined);for(let i=0;i<100;i++)event(1,true);assert.equal(connection.stats().droppedDeviceEvents,99);
  await connection.close();release();await tick();assert.equal(count(1),1);assert.equal(count(3),1);
 }else if(scenario==='consumerFailure'){
  let failed=0;connection=await createTeslasuitHost(sdk,config).open(request,{push:async()=>{throw undefined;},fail(){failed++;}},controller.signal);emit(2);await until(()=>connection.stats().phase==='closed');assert.equal(failed,1);assert.equal(count(1),1);assert.equal(count(3),1);
 }else{
  if(scenario==='lateJoins')mode(40);if(scenario==='stopFailure')mode(9);
  host=createTeslasuitHost(sdk,config);assert.equal(calls(),0,'Factory must be inert');
  const all={mocapSensors:'owned',mocapSkeleton:'owned',ppg:'owned',hrv:'owned',rawPpg:'owned',emg:'owned',bia:'attached',currentFeedback:'attached',forcePositions:'owned'};
  const definition=teslasuitDevice({host,...request,streams:scenario==='all'?all:request.streams});
  const api=createHealthApi({suit:definition}),d=await api.start('suit');connection=d.api.connection();assert.equal(d.api.native,sdk.api);assert.equal(connection.handle,0x123456789abcdef0n);
  const profile=await d.getProfile();assert.equal(profile.raw.sdkVersion.build,7);assert.equal(profile.raw.vendorValidated,false);assert.equal(profile.raw.productType,1);assert.equal(profile.raw.deviceSide,0);assert.equal(profile.raw.serial,'synthetic-serial');assert.deepEqual(profile.raw.device.uuid,uuid);
  if(scenario==='all'){
   for(let i=0;i<9;i++){emit(i);const value=await d.getEvents();assert.equal(value.status,'ok');assert.equal(typeof value.raw.callbackReceivedMonotonicNs,'bigint');assert.ok(value.raw.callbackReceivedMonotonicNs<=value.raw.receivedMonotonicNs);if(i===4)assert.equal(value.raw.data.nodes[0].green_data.value[1],18446744073709551615n);if(i===5)assert.equal(value.raw.data.nodes[0].channels[0].channel_data.value[0],-9223372036854775808n);}
  }else if(['detach','unknownEvent','badEvent'].includes(scenario)){
   // Sensor delivery is waiting for an application reader. Terminal events must still stop the owner.
   emit(2);await until(()=>connection.stats().stream?.inFlight);if(scenario==='badEvent')mode(44);
   eventAsync(scenario==='unknownEvent'?99:2,true);await until(()=>connection.stats().phase==='closed');
   if(scenario==='badEvent'){assert.equal(definition.api.lastDeviceEvent,undefined);assert.equal(connection.stats().terminalEvent,null);}
   else assert.equal(definition.api.lastDeviceEvent.data.event,scenario==='unknownEvent'?99:2);
  }else{
   if(scenario==='foreignEvent'){event(2,false);await tick();assert.equal(connection.stats().foreignDeviceEvents,1);assert.equal(connection.stats().terminalEvent,null);}
   if(scenario==='privateIdentity')profile.raw.device.uuid.fill(255);
   event(1,true);const e=await d.getEvents();assert.equal(e.raw.kind,'deviceEvent');assert.equal(e.raw.data.event,1);assert.equal(e.raw.device.uuid[0],0);
   emit(2);const value=await d.getHeartRate();assert.equal(value.raw.data.nodes[0].heart_rate.value,0);
  }
  await api.close();const r=definition.api.lastCloseResult;assert.equal(r.status,'reported');assert.equal(r.forced,true);assert.equal(r.native.callbacksDrained,false);assert.equal(r.native.deviceEventCallbackReleased,false);assert.equal(r.native.deviceHandleClosed,true);assert.equal(r.native.sdkReleased,true);
  assert.equal(count(0),1);assert.equal(count(1),1);assert.equal(count(2),1);assert.equal(count(3),1);assert.equal(initialized(),false);
  assert.ok(r.native.owner.operations.filter(x=>x.name==='ts_device_get_product_type'||x.name==='ts_device_get_device_side').every(x=>x.status===undefined));
  if(scenario==='stopFailure')assert.equal(r.native.streams.find(x=>x.subsystem==='ppg').ownedStreamingStopped,false);
  const late=connection.stats().lateDeviceEvents;mode(44);event(2,true);emit(2);await tick();assert.equal(connection.stats().lateDeviceEvents,late+1);assert.throws(()=>connection.handle,{code:'closed'});
  await assert.rejects(createTeslasuitHost(sdk,config).open(request,callbacks,controller.signal),{code:'ownership'});
 }
 process.send({ok:true,scenario,syntheticOnly:true,vendorValidated:false,physicalOutput:false});
}catch(error){process.send({ok:false,error:String(error.stack??error)});process.exitCode=1;}
process.disconnect();
