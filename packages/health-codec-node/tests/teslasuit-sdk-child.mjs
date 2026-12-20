import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {loadTeslasuitSdk,teslasuitEstimatedAbi} from '../src/integrations/teslasuit/sdk.mjs';
const options=JSON.parse(process.argv[2]),scenario=process.argv[3];
try{
 if(scenario==='missing'||scenario==='hash'){
  await assert.rejects(loadTeslasuitSdk(options),{code:scenario==='missing'?'library':'hash'});
  process.send({ok:true,scenario});
 }else if(scenario==='symbols'){
  let first;await assert.rejects(loadTeslasuitSdk(options),error=>{assert.equal(error.code,'symbols');first=error;return true;});
  await assert.rejects(loadTeslasuitSdk(options),error=>{assert.equal(error,first,'Partial binding failure must be cached');return true;});
  const ffi=createRequire(import.meta.url)('koffi'),calls=ffi.load(options.libraryPath).func('fixture_calls','uint32_t',[]);
  assert.equal(calls(),0);process.send({ok:true,scenario,cachedFailure:true,automaticSdkCalls:0});
 }else{
  const ffi=createRequire(import.meta.url)('koffi');
  const peer=ffi.load(options.libraryPath),calls=peer.func('fixture_calls','uint32_t',[]);
  const [binding,concurrent]=await Promise.all([loadTeslasuitSdk(options),loadTeslasuitSdk(options)]);
  assert.equal(binding,concurrent);assert.equal(binding,await loadTeslasuitSdk(options));
  assert.equal(calls(),0,'Loading/binding must call no native SDK export');
  assert.equal(binding.vendorValidated,false);assert.equal(binding.nativeFunctionCount,138);
  assert.equal(Object.keys(binding.api).length,138);assert.ok(Object.isFrozen(binding.api));
  const size=peer.func('fixture_size','size_t',['uint32_t']),offset=peer.func('fixture_offset','size_t',['uint32_t','uint32_t']);
  let recordIndex=0,fields=0;
  for(const layout of Object.values(teslasuitEstimatedAbi.layouts)){
   assert.equal(Number(size(recordIndex)),layout.size);let fieldIndex=0;
   for(const member of Object.values(layout.fields)){assert.equal(Number(offset(recordIndex,fieldIndex++)),member.offset);fields++;}
   recordIndex++;
  }
  const {api}=binding;
  assert.deepEqual(api.ts_get_version(),{major:2,minor:5,patch:1,build:7});
  const device=api.ts_device_open(0n);assert.equal(device,0x123456789abcdef0n);
  assert.equal(api.ts_device_get_product_type(device),1);
  assert.equal(api.ts_device_get_product_type(0n),-1);
  assert.equal(api.ts_device_get_name(device),0n,'Null native pointers remain explicit addresses');
  // These addresses belong only to original synthetic fixture memory. No real SDK/device is opened.
  const hrv=ffi.alloc(binding.types.TsHrv,1),timestamp=ffi.alloc('uint64_t',1),samples=ffi.alloc('int64_t',2);
  try{
   assert.equal(api.ts_hrv_get_data(0n,hrv),0);
   const value=ffi.decode(hrv,binding.types.TsHrv);assert.equal(value.mean_rr,12.5);assert.ok(Object.is(value.sdnn,-0));
   assert.equal(api.ts_ppg_get_timestamp(0n,255,timestamp),0);assert.equal(ffi.decode(timestamp,'uint64_t'),18446744073709551615n);
   assert.equal(api.ts_emg_get_channel_data(0n,255,4294967295,samples,2n),0);
   assert.deepEqual(Array.from(ffi.decode(samples,'int64_t',2)),[-9223372036854775808n,9223372036854775807n]);
  }finally{ffi.free(hrv);ffi.free(timestamp);ffi.free(samples);}
  const before=calls();let rejected=0;
  const bad=[
   ()=>api.ts_get_version(1),()=>api.ts_device_open({uuid:new Uint8Array(16)}),()=>api.ts_device_open(null),
   ()=>api.ts_device_open(-1n),()=>api.ts_device_open(1n<<64n),()=>api.ts_device_open(()=>{}),
   ()=>api.ts_ppg_get_timestamp(0n,256,0n),()=>api.ts_ppg_get_timestamp(0n,-1,0n),
   ()=>api.ts_ppg_get_timestamp(0n,1.5,0n),()=>api.ts_ppg_get_timestamp(0n,NaN,0n),
   ()=>api.ts_emg_get_channel_data(0n,0,4294967296,0n,2n),
   ()=>api.ts_emg_get_channel_data(0n,0,0,0n,2),()=>api.ts_emg_get_channel_data(0n,0,0,0n,-1n),
   ()=>api.ts_mocap_set_sensor_skeleton_update_callback(0n,()=>{},0n),
   ()=>api.ts_get_status_code_message(-2147483649),()=>api.ts_get_status_code_message(2147483648),
   ()=>api.ts_haptic_set_player_paused(0n,1),()=>api.ts_haptic_set_global_power(0n,Infinity),
   ()=>api.ts_haptic_set_global_power(0n,3.5e38),
  ];
  for(const invoke of bad){assert.throws(invoke,{code:'input'});rejected++;}
  assert.equal(calls(),before,'Rejected arguments must not reach the C library');
  process.send({ok:true,scenario,nativeFunctions:138,records:recordIndex,fields,rejected,coalesced:true,automaticSdkCalls:0,syntheticOnly:true,vendorValidated:false,physicalOutput:false});
 }
}catch(error){process.send({ok:false,error:String(error.stack??error)});process.exitCode=1;}
process.disconnect();
