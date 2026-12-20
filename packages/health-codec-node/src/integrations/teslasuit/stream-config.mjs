import {fail} from './frame-reader.mjs';
export const streamRoutes=Object.freeze({
 mocapSensors:['mocap','ts_mocap_set_sensor_skeleton_update_callback'],
 mocapSkeleton:['mocap','ts_mocap_set_skeleton_update_callback'],
 ppg:['ppg','ts_ppg_set_update_callback'],hrv:['ppg','ts_hrv_set_update_callback'],
 rawPpg:['rawPpg','ts_ppg_raw_set_update_callback'],emg:['emg','ts_emg_set_update_callback'],
 bia:['bia','ts_bia_set_update_callback'],currentFeedback:['currentFeedback','ts_current_feedback_set_update_callback'],
 forcePositions:['forcePositions','ts_force_feedback_set_position_update_callback'],
});
function own(value,allowed){
 if(!value||typeof value!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(value)))fail('input');
 const copy=Object.create(null);for(const key of Reflect.ownKeys(value)){
  const d=Object.getOwnPropertyDescriptor(value,key);if(typeof key!=='string'||!allowed.includes(key)||!d.enumerable||!('value'in d))fail('input');copy[key]=d.value;
 }return copy;
}
function integer(value,min,max){if(!Number.isSafeInteger(value)||value<min||value>max)fail('input');return value;}
function indexes(value,min,max){
 if(!Array.isArray(value)||value.length>4096||Reflect.ownKeys(value).length!==value.length+1)fail('input');
 const copy=[];for(let i=0;i<value.length;i++){const d=Object.getOwnPropertyDescriptor(value,String(i));if(!d||!('value'in d))fail('input');copy.push(integer(d.value,min,max));}
 if(new Set(copy).size!==copy.length)fail('input');return Object.freeze(copy);
}
function statuses(value){const list=indexes(value,-2147483648,4294967295);if(!list.length||list.some(n=>(n>>>0)>=2147483648))fail('input');return list;}
export function prepareStreamOptions(input){
 const o=own(input,['device','streams','selection','initializedOutputStatuses','successfulCommandStatuses','limits','onFrame','onError','signal']);
 if(typeof o.device!=='bigint'||o.device<=0n||o.device>18446744073709551615n||typeof o.onFrame!=='function'||(o.onError!==undefined&&typeof o.onError!=='function')||(o.signal!==undefined&&!(o.signal instanceof AbortSignal)))fail('input');
 const streams=own(o.streams,Object.keys(streamRoutes)),groups=new Map();if(!Object.keys(streams).length)fail('input');
 for(const[k,mode]of Object.entries(streams)){
  if(!['owned','attached'].includes(mode)||(k==='bia'&&mode!=='attached'))fail('input');
  const group=streamRoutes[k][0];if(groups.has(group)&&groups.get(group)!==mode)fail('input');groups.set(group,mode);
 }
 const selected=own(o.selection??{},['mocapSensorIndexes','skeletonBoneIndexes','biomechanicalIndexes','forceJointIndexes','emgChannelIndexesByNode']),selection=Object.create(null);
 for(const key of ['mocapSensorIndexes','skeletonBoneIndexes','biomechanicalIndexes','forceJointIndexes']){
  const needed=key==='mocapSensorIndexes'?streams.mocapSensors:key==='forceJointIndexes'?streams.forcePositions:streams.mocapSkeleton;
  if(needed&&selected[key]===undefined)fail('input');selection[key]=indexes(selected[key]??[],-2147483648,2147483647);
 }
 const emg=own(selected.emgChannelIndexesByNode??{},Array.from({length:256},(_,i)=>String(i)));
 if(streams.emg&&selected.emgChannelIndexesByNode===undefined)fail('input');
 selection.emgChannelIndexesByNode=Object.freeze(Object.fromEntries(Object.entries(emg).map(([k,v])=>[k,indexes(v,0,4294967295)])));
 const l=own(o.limits??{},['maxFrameBytes','maxElements','maxNativeCalls','maxQueuedFrames','maxQueuedBytes']);
 const limits=Object.freeze({maxFrameBytes:integer(l.maxFrameBytes??4194304,256,67108864),maxElements:integer(l.maxElements??65536,1,1048576),maxNativeCalls:integer(l.maxNativeCalls??1024,1,16384),maxQueuedFrames:integer(l.maxQueuedFrames??8,1,256),maxQueuedBytes:integer(l.maxQueuedBytes??16777216,256,268435456)});
 return {...o,streams:Object.freeze(streams),selection:Object.freeze(selection),groups,limits,initializedOutputStatuses:statuses(o.initializedOutputStatuses),successfulCommandStatuses:statuses(o.successfulCommandStatuses)};
}
