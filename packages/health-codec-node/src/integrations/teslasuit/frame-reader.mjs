// Only called synchronously inside a registered native callback; no native address leaves this module.
export class TeslasuitStreamError extends Error{
 constructor(code,getter,nativeStatus){super('Teslasuit experimental stream: '+code);this.name='TeslasuitStreamError';this.code=code;if(getter!==undefined)this.getter=getter;if(nativeStatus!==undefined)this.nativeStatus=nativeStatus;}
}
export const fail=code=>{throw new TeslasuitStreamError(code);};
const widths={uint8_t:1,uint32_t:4,int32_t:4,uint64_t:8,int64_t:8,float:4,bool:1};
/** One reused native arena. Every decode produces owned JS data before the callback returns. */
export function createFrameReader(sdk,ffi,options){
 const {api,types}=sdk,{limits,selection,initializedOutputStatuses}=options;
 const initialized=new Set(initializedOutputStatuses),arena=ffi.alloc('uint8_t',limits.maxFrameBytes);
 let used=0,calls=0,freed=false;
 function reserve(type,count=1){
  if(!Number.isSafeInteger(count)||count<0||count>limits.maxElements)fail('capacity');
  const size=widths[type]??ffi.sizeof(types[type]),offset=Math.ceil(used/8)*8;
  if(offset+size*count>limits.maxFrameBytes)fail('capacity');used=offset+size*count;return arena+BigInt(offset);
 }
 function invoke(name,args){if(++calls>limits.maxNativeCalls)fail('capacity');return api[name](...args);}
 function read(type,pointer,count){
  const value=ffi.decode(pointer,types[type]??type,...(count===undefined?[]:[count]));
  if(count!==undefined){
   if(type==='uint64_t')return BigUint64Array.from(value,BigInt);
   if(type==='int64_t')return BigInt64Array.from(value,BigInt);
   if(type==='uint8_t')return Uint8Array.from(value);
   if(type==='uint32_t')return Uint32Array.from(value);
  }
  if(type==='uint64_t'||type==='int64_t')return BigInt(value);
  if(type==='TsMocapSensor')value.timestamp=BigInt(value.timestamp);
  return value;
 }
 function output(name,type,args,tail=[],count){
  const pointer=reserve(type,count??1),status=invoke(name,[...args,pointer,...tail]);
  return initialized.has(status)?{status,available:true,value:count===0?({uint8_t:new Uint8Array(),uint32_t:new Uint32Array(),uint64_t:new BigUint64Array(),int64_t:new BigInt64Array()})[type]:read(type,pointer,count)}:{status,available:false,value:null};
 }
 function number(value,getter){
  if(!value.available)throw new TeslasuitStreamError('unavailable',getter,value.status);
  const n=Number(value.value);if(!Number.isSafeInteger(n)||n<0||n>limits.maxElements)fail('capacity');return n;
 }
 function unique(value){if(value.available&&new Set(value.value).size!==value.value.length)fail('format');return value;}
 function indexArray(container,countName,indexName,type='uint8_t',countType='uint8_t',node,distinct=true){
  const args=node===undefined?[container]:[container,node],count=output(countName,countType,args),n=number(count,countName);
  const indexes=output(indexName,type,args,[countType==='uint64_t'?BigInt(n):n],n);
  if(distinct)unique(indexes);
  return {count,indexes,values:indexes.available?Array.from(indexes.value):[]};
 }
 function channelArray(name,container,node,size,type='uint64_t',channel){
  const n=number(size,name+':size-prerequisite');return output(name,type,[container,node,...(channel===undefined?[]:[channel])],[BigInt(n)],n);
 }
 // Missing count/size output rejects this frame with its actual prerequisite status.
 // Never invent a result/status for a dependent getter that was not called.
 function copy(kind,p){
  if(kind==='mocapSensors')return {sensors:selection.mocapSensorIndexes.map(index=>({index,sensor:output('ts_mocap_sensor_skeleton_get_bone','TsMocapSensor',[p,index])}))};
  if(kind==='mocapSkeleton'){
   const bones=selection.skeletonBoneIndexes.map(index=>({index,bone:output('ts_mocap_skeleton_get_bone','TsMocapBone',[p,index])}));
   const biomechanical_angles=selection.biomechanicalIndexes.map(index=>({index,angle:output('ts_mocap_skeleton_get_biomechanical_angle','float',[p,index])}));
   const left=reserve('int32_t'),right=reserve('int32_t'),status=invoke('ts_mocap_skeleton_get_foot_contacts',[p,left,right]);
   const foot_contacts=initialized.has(status)?{status,available:true,value:{left_foot:read('int32_t',left),right_foot:read('int32_t',right)}}:{status,available:false,value:null};
   return {bones,biomechanical_angles,foot_contacts};
  }
  if(kind==='hrv')return {hrv:output('ts_hrv_get_data','TsHrv',[p])};
  if(kind==='forcePositions')return {joints:selection.forceJointIndexes.map(index=>({index,flexion_angle:output('ts_force_feedback_get_flexion_angle','float',[p,index]),abduction_angle:output('ts_force_feedback_get_abduction_angle','float',[p,index])}))};
  if(kind==='ppg'||kind==='rawPpg'||kind==='emg'){
   const prefix=kind==='rawPpg'?'ts_ppg_raw':kind==='emg'?'ts_emg':'ts_ppg';
   const a=indexArray(p,prefix+'_get_number_of_nodes',prefix+'_get_node_indexes');
   const nodes=a.values.map(node_index=>{
    if(kind==='ppg')return {node_index,heart_rate:output('ts_ppg_get_heart_rate','uint32_t',[p,node_index]),is_heart_rate_valid:output('ts_ppg_is_heart_rate_valid','bool',[p,node_index]),timestamp:output('ts_ppg_get_timestamp','uint64_t',[p,node_index])};
    if(kind==='rawPpg'){
     const data_size=output(prefix+'_get_data_size','uint64_t',[p,node_index]),row={node_index,data_size};
     for(const channel of ['infrared','red','blue','green'])row[channel+'_data']=channelArray(prefix+'_get_'+channel+'_data',p,node_index,data_size);
     row.timestamp=output(prefix+'_get_timestamp','uint64_t',[p,node_index]);return row;
    }
    const number_of_channels=output(prefix+'_get_number_of_channels','uint64_t',[p,node_index]),channel_data_size=output(prefix+'_get_channel_data_size','uint64_t',[p,node_index]);
    const n=number(number_of_channels,prefix+'_get_number_of_channels'),indexes=selection.emgChannelIndexesByNode[node_index],channels=[];
    if(!indexes||indexes.length!==n)fail('selection');
    for(const channel_index of indexes)channels.push({channel_index,channel_data:channelArray(prefix+'_get_channel_data',p,node_index,channel_data_size,'int64_t',channel_index)});
    const number_of_timestamps=output(prefix+'_get_number_of_node_timestamps','uint64_t',[p,node_index]);
    const timestamps=channelArray(prefix+'_get_node_timestamps',p,node_index,number_of_timestamps);
    return {node_index,number_of_channels,channel_data_size,channels,number_of_timestamps,timestamps};
   });
   return {...(kind==='emg'?{options:output('ts_emg_get_options','TsEmgOptions',[p])}:{}),number_of_nodes:a.count,node_indexes:a.indexes,nodes};
  }
  if(kind==='bia'){
   const a=indexArray(p,'ts_bia_get_number_of_channels','ts_bia_get_channels_indexes','uint32_t','uint64_t');
   const channels=a.values.map(channel_index=>{
    const f=indexArray(p,'ts_bia_get_channel_number_of_frequencies','ts_bia_get_channel_frequencies','uint32_t','uint64_t',channel_index,false);
    return {channel_index,number_of_frequencies:f.count,frequencies:f.indexes,measurements:f.values.map(frequency_value=>({frequency_value,complex_value:output('ts_bia_get_channel_frequency_complex_value','TsComplex',[p,channel_index,frequency_value])}))};
   });
   return {number_of_channels:a.count,channels_indexes:a.indexes,channels};
  }
  if(kind==='currentFeedback'){
   const a=indexArray(p,'ts_current_feedback_get_number_of_nodes','ts_current_feedback_get_nodes_indexes','uint8_t','uint64_t');
   return {number_of_nodes:a.count,nodes_indexes:a.indexes,nodes:a.values.map(node_index=>{
    const c=indexArray(p,'ts_current_feedback_get_number_of_node_channels','ts_current_feedback_get_channels_indexes','uint32_t','uint64_t',node_index);
    return {node_index,number_of_channels:c.count,channels_indexes:c.indexes,channels:c.values.map(channel_index=>({channel_index,channel_value:output('ts_current_feedback_get_channel_value','uint32_t',[p,node_index,channel_index])}))};
   })};
  }
  fail('input');
 }
 return {
  copy(kind,pointer){if(freed)fail('closed');used=0;calls=0;const data=copy(kind,pointer);return {data,chargedBytes:used+256+calls*64,nativeCalls:calls};},
  free(){if(!freed){freed=true;ffi.free(arena);}},
 };
}
