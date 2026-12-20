import {teslasuitRecords} from './teslasuit.mjs';
export const good=value=>({status:0,available:true,value});
export const unavailable=(status=-2147483648)=>({status,available:false,value:null});
export const selected={device:{uuid:Uint8Array.from({length:16},(_,i)=>i)},productType:1,deviceSide:0};
export const sdkVersion={major:2,minor:5,patch:1,build:7};
export const allStreams={mocapSensors:'owned',mocapSkeleton:'owned',ppg:'owned',hrv:'owned',rawPpg:'owned',emg:'owned',bia:'attached',currentFeedback:'attached',forcePositions:'owned'};
const groups={mocapSensors:'mocap',mocapSkeleton:'mocap',ppg:'ppg',hrv:'ppg',rawPpg:'rawPpg',emg:'emg',bia:'bia',currentFeedback:'currentFeedback',forcePositions:'forcePositions'};
export function streamFixture(kind){
 const r=teslasuitRecords(),ids=good(new Uint8Array([3])),count=good(1),count64=good(1n),channelIds=good(new Uint32Array([9]));
 return{
  deviceEvent:{event:1},
  mocapSensors:{sensors:[{index:7,sensor:good(r.TsMocapSensor)}]},
  mocapSkeleton:{bones:[{index:7,bone:good(r.TsMocapBone)}],biomechanical_angles:[{index:1,angle:good(-0)}],foot_contacts:good({left_foot:0,right_foot:2})},
  ppg:{number_of_nodes:count,node_indexes:ids,nodes:[{node_index:3,heart_rate:good(72),is_heart_rate_valid:good(false),timestamp:good(18446744073709551615n)}]},
  rawPpg:{number_of_nodes:count,node_indexes:ids,nodes:[{node_index:3,data_size:good(2n),infrared_data:good(new BigUint64Array([0n,18446744073709551615n])),red_data:good(new BigUint64Array([1n,2n])),blue_data:unavailable(),green_data:good(new BigUint64Array([3n,4n])),timestamp:good(99n)}]},
  hrv:{hrv:good(r.TsHrv)},
  emg:{options:good(r.TsEmgOptions),number_of_nodes:count,node_indexes:ids,nodes:[{node_index:3,number_of_channels:count64,channel_data_size:good(2n),channels:[{channel_index:9,channel_data:good(new BigInt64Array([-9223372036854775808n,9223372036854775807n]))}],number_of_timestamps:good(1n),timestamps:good(new BigUint64Array([99n]))}]},
  bia:{number_of_channels:count64,channels_indexes:channelIds,channels:[{channel_index:9,number_of_frequencies:count64,frequencies:good(new Uint32Array([1000])),measurements:[{frequency_value:1000,complex_value:good(r.TsComplex)}]}]},
  currentFeedback:{number_of_nodes:count64,nodes_indexes:ids,nodes:[{node_index:3,number_of_channels:count64,channels_indexes:channelIds,channels:[{channel_index:9,channel_value:good(4294967295)}]}]},
  forcePositions:{joints:[{index:18,flexion_angle:good(1.5),abduction_angle:good(-0)}]},
 }[kind];
}
export function teslasuitHostFixture(options={}){
 const state={opens:0,closes:0,sequence:0,clock:0n};
 const host={api:{inspect:()=>({original:true})},async open(request,callbacks,signal){
  state.opens++;state.request=request;state.callbacks=callbacks;state.signal=signal;state.sequence=0;state.clock=0n;
  if(options.openError)throw options.openError;
  const descriptor={sourceId:request.sourceId,sessionId:'ts-session-'+state.opens,handleId:'handle-'+state.opens,sdkVersion:request.expectedSdkVersion,device:request.selection.device,productType:request.selection.productType,deviceSide:request.selection.deviceSide,serial:'selected-serial',name:'fixture-native',streams:request.streams,attached:true,driver:{version:'simulated'}};
  options.describe?.(descriptor);let closed=false;
  const native={descriptor,get closed(){return closed;},nativeMethod:()=>({exact:true}),async close(){
   state.closes++;closed=true;if(options.closeWait)await options.closeWait;if(options.closeError)throw options.closeError;
   return options.closeReceipt??{sourceId:request.sourceId,sessionId:descriptor.sessionId,device:request.selection.device,handleId:descriptor.handleId,streams:[...new Map(Object.entries(request.streams).map(([k,v])=>[groups[k],v]))].map(([subsystem,mode])=>({subsystem,mode,callbacksDrained:true,ownedStreamingStopped:mode==='owned'?true:null})),callbacksDrained:true,deviceEventCallbackReleased:true,deviceHandleClosed:true,sdkReleased:true,forced:false,driverReceipt:'original'};
  }};
  state.connection=native;options.native?.(native);await options.beforeOpen?.(state);return native;
 }};
 const envelope=(kind='deviceEvent',extra={})=>({sourceId:state.request.sourceId,sessionId:state.connection.descriptor.sessionId,device:state.request.selection.device,sequence:++state.sequence,receivedMonotonicNs:++state.clock,kind,data:streamFixture(kind),...extra});
 return{host,state,envelope,emit:(kind,extra)=>state.callbacks.push(envelope(kind,extra))};
}
