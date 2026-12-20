import type{SourceIdentity}from"../../../core/index.js";
import{pullDevice,type PullRoute}from"../../../api/pull.js";
import{ViatomError}from"../types.js";
import{viatomBound}from"../codec.js";
import{prepareClassicAcquisition}from"../checkme/acquire.js";
import{openViatomCheckmeProRecording,openViatomCheckmeProSleep,proRecordingPolicy,proSleepPolicy}from"./recording.js";
import type{ViatomCheckmeProAcquisition}from"./native-types.js";
import type{ViatomCheckmeProRecordingOptions,ViatomCheckmeProRecordingSourceOptions,ViatomCheckmeProRecording,ViatomCheckmeProRecordingHeader,ViatomCheckmeProSampleBlock,ViatomCheckmeProRecordedEcg,ViatomCheckmeProRecordedHeartRate,ViatomCheckmeProSleepOptions,ViatomCheckmeProSleep,ViatomCheckmeProSleepHeader,ViatomCheckmeProSleepPoints}from"./recording-types.js";
type Keys<M>={[K in keyof M]-?:undefined extends M[K]?never:K}[keyof M];
export type ViatomCheckmeProRecordingDeviceOptions=ViatomCheckmeProRecordingOptions&ViatomCheckmeProRecordingSourceOptions&{readonly batchSamples?:number};
export type ViatomCheckmeProRecordingReading={readonly kind:"checkme-pro-ecg";readonly source:SourceIdentity;readonly metadata:ViatomCheckmeProRecordingHeader;readonly block:ViatomCheckmeProSampleBlock<ViatomCheckmeProRecordedEcg>}|{readonly kind:"checkme-pro-heart-rate";readonly source:SourceIdentity;readonly metadata:ViatomCheckmeProRecordingHeader;readonly block:ViatomCheckmeProSampleBlock<ViatomCheckmeProRecordedHeartRate>}|{readonly kind:"checkme-pro-recording-profile";readonly source:SourceIdentity;readonly metadata:ViatomCheckmeProRecordingHeader};
export interface ViatomCheckmeProRecordingConnection extends ViatomCheckmeProRecording{
 acquisition():ViatomCheckmeProAcquisition|null;
 read(metric:"ecg"|"heartRate"):Promise<ViatomCheckmeProRecordingReading>;
}
type EcgMapping={readonly ecg?:true;readonly heartRate?:true;readonly profile?:true};
type EcgRoutes<M>={readonly[K in Keys<M>]:PullRoute<ViatomCheckmeProRecordingConnection,ViatomCheckmeProRecordingReading>&{select(r:ViatomCheckmeProRecordingReading):(K extends "profile"?ViatomCheckmeProRecordingHeader:K extends "ecg"?ViatomCheckmeProRecordedEcg:ViatomCheckmeProRecordedHeartRate)|undefined}};
function mapping(value:object,allowed:readonly string[]){if(!value||!Object.keys(value).length||Object.entries(value).some(([k,v])=>!allowed.includes(k)||v!==true))throw new ViatomError("input");}
/** Selected stored ECG500Hz and native HR words,with independent finite cursors/leases. Native download/END/close precedes reader publication. */
export function viatomCheckmeProRecordingDevice<const M extends EcgMapping>(selected:M&Record<Exclude<keyof M,keyof EcgMapping>,never>,input:ViatomCheckmeProRecordingDeviceOptions){
 mapping(selected,["ecg","heartRate","profile"]);const policy=proRecordingPolicy(input),acquire=prepareClassicAcquisition(input,policy.maxBytes,input.native?.fileName??"","checkme-pro-classic-v1"),batch=viatomBound(input.batchSamples??256,1,4096),source=acquire.source;
 const routes=Object.fromEntries(Object.keys(selected).map(k=>[k,{readerKey:k,read:async(c:ViatomCheckmeProRecordingConnection):Promise<ViatomCheckmeProRecordingReading>=>k==="profile"?{kind:"checkme-pro-recording-profile",source,metadata:c.metadata()}:c.read(k as "ecg"|"heartRate"),select:(r:ViatomCheckmeProRecordingReading)=>k==="profile"?r.metadata:r.kind==="checkme-pro-ecg"&&k==="ecg"&&r.block.count?r.block.data:r.kind==="checkme-pro-heart-rate"&&k==="heartRate"&&r.block.count?r.block.data:undefined}]))as EcgRoutes<M>;
 return pullDevice<Record<string,never>,ViatomCheckmeProRecordingConnection,ViatomCheckmeProRecordingReading,EcgRoutes<M>>({id:"viatom:checkme-pro-recording",transport:source.transport,routes,connect:async(_input,signal)=>{
  const{bytes,receipt}=await acquire.open(signal);if(signal.aborted)throw new ViatomError("aborted");const r=openViatomCheckmeProRecording(bytes,policy);
  return{get closed(){return r.closed;},metadata:()=>r.metadata(),bytes:()=>r.bytes(),readBlock:n=>r.readBlock(n),readHeartRateBlock:n=>r.readHeartRateBlock(n),acquisition:()=>receipt?structuredClone(receipt):null,close:()=>r.close(),read:async metric=>{if(metric!=="ecg"&&metric!=="heartRate")throw new ViatomError("input");return metric==="ecg"?{kind:"checkme-pro-ecg",source,metadata:r.metadata(),block:r.readBlock(batch)}:{kind:"checkme-pro-heart-rate",source,metadata:r.metadata(),block:r.readHeartRateBlock(batch)};}};
 },isDone:r=>r.kind!=="checkme-pro-recording-profile"&&r.block.done});
}
export type ViatomCheckmeProSleepDeviceOptions=ViatomCheckmeProSleepOptions&ViatomCheckmeProRecordingSourceOptions&{readonly batchPoints?:number};
export type ViatomCheckmeProSleepReading={readonly kind:"checkme-pro-sleep-points";readonly source:SourceIdentity;readonly metadata:ViatomCheckmeProSleepHeader;readonly block:ViatomCheckmeProSampleBlock<ViatomCheckmeProSleepPoints>}|{readonly kind:"checkme-pro-sleep-profile";readonly source:SourceIdentity;readonly metadata:ViatomCheckmeProSleepHeader};
export interface ViatomCheckmeProSleepConnection extends ViatomCheckmeProSleep{acquisition():ViatomCheckmeProAcquisition|null;read():Promise<ViatomCheckmeProSleepReading>}
type SleepMapping={readonly sleep?:true;readonly heartRate?:true;readonly oxygenSaturation?:true;readonly profile?:true};
export interface ViatomCheckmeProSleepMetric<R>{readonly values:Uint8Array;readonly unit:R extends "heartRate"?"bpm":"%";readonly startPoint:number;readonly pointIntervalSeconds:2;readonly sampleRateHz:0.5;readonly clockBasis:"point-index";readonly validity:"not-specified"}
type SleepRoutes<M>={readonly[K in Keys<M>]:PullRoute<ViatomCheckmeProSleepConnection,ViatomCheckmeProSleepReading>&{select(r:ViatomCheckmeProSleepReading):(K extends "profile"?ViatomCheckmeProSleepHeader:K extends "sleep"?ViatomCheckmeProSleepPoints:ViatomCheckmeProSleepMetric<K>)|undefined}};
/** Paired native oxygen/pulse points every2s,not stages. Sleep/HR/oxygen routes share one exclusive point cursor;profile is nonconsuming. */
export function viatomCheckmeProSleepDevice<const M extends SleepMapping>(selected:M&Record<Exclude<keyof M,keyof SleepMapping>,never>,input:ViatomCheckmeProSleepDeviceOptions){
 mapping(selected,["sleep","heartRate","oxygenSaturation","profile"]);const policy=proSleepPolicy(input),acquire=prepareClassicAcquisition(input,policy.maxBytes,input.native?.fileName??"","checkme-pro-classic-v1"),batch=viatomBound(input.batchPoints??256,1,4096),source=acquire.source;
 const routes=Object.fromEntries(Object.keys(selected).map(k=>[k,{read:async(c:ViatomCheckmeProSleepConnection):Promise<ViatomCheckmeProSleepReading>=>k==="profile"?{kind:"checkme-pro-sleep-profile",source,metadata:c.metadata()}:c.read(),select:(r:ViatomCheckmeProSleepReading):unknown=>{
  if(k==="profile")return r.metadata;if(r.kind!=="checkme-pro-sleep-points"||!r.block.count)return;const p=r.block.data;if(k==="sleep")return p;
  return{values:k==="heartRate"?p.pulseRate:p.oxygenSaturation,unit:k==="heartRate"?"bpm":"%",startPoint:p.startPoint,pointIntervalSeconds:2,sampleRateHz:0.5,clockBasis:"point-index",validity:"not-specified"};
 }}]))as SleepRoutes<M>;
 return pullDevice<Record<string,never>,ViatomCheckmeProSleepConnection,ViatomCheckmeProSleepReading,SleepRoutes<M>>({id:"viatom:checkme-pro-sleep",transport:source.transport,routes,connect:async(_input,signal)=>{
  const{bytes,receipt}=await acquire.open(signal);if(signal.aborted)throw new ViatomError("aborted");const r=openViatomCheckmeProSleep(bytes,policy);return{get closed(){return r.closed;},metadata:()=>r.metadata(),bytes:()=>r.bytes(),readBlock:n=>r.readBlock(n),acquisition:()=>receipt?structuredClone(receipt):null,close:()=>r.close(),read:async()=>({kind:"checkme-pro-sleep-points",source,metadata:r.metadata(),block:r.readBlock(batch)})};
 },isDone:r=>r.kind==="checkme-pro-sleep-points"&&r.block.done});
}
