import {HaplyError} from './error.js';
import {fields,limits,identifier} from './input.js';
import {haplyProbe} from './ws.js';
import {assertHapticsSignal} from '../../local/haptics-request.js';
import type {HaplyErrorCode} from './error.js';
import type {HaplyMonitoringOptions,HaplyEventsOptions,HaplyFamily,HaplyConnectionLimits} from './connection-types.js';
const bad=(code:HaplyErrorCode):never=>{throw new HaplyError(code);};
const number=(v:unknown,d:number,min:number,max:number)=>{const n=v===undefined?d:v;return typeof n==='number'&&Number.isSafeInteger(n)&&n>=min&&n<=max?n:bad('input');};
function endpoint(input:unknown,protocols:string[]){
  if(typeof input!=='string')return bad('input');let url:URL;try{url=new URL(input);}catch{return bad('input');}
  if(!protocols.includes(url.protocol)||!url.hostname||url.username||url.password||url.search||url.hash||url.pathname!=='/')return bad('input');return url;
}
const baseKeys=['url','expectedServiceVersion','fetch','socketFactory','signal','timeoutMs','closeTimeoutMs','maxVersionBytes','maxSendBytes','maxBytes','maxValues','maxDepth','maxValidationSteps','onObservation'];
/** Inert validation/snapshot also used by the common factories;does not inspect platform globals or perform I/O. */
export function snapshotHaplyOptions<const F extends HaplyFamily>(input:HaplyMonitoringOptions<F>|HaplyEventsOptions,mode:'state'|'events'){
  const o=fields(input,[...baseKeys,...(mode==='state'?['selection','endpointAccess','configurationPolicy']:['serviceUrl','serviceWideAccess','maxQueuedEvents','maxQueuedEventBytes'])]),url=endpoint(o.url,['ws:','wss:']);
  if(typeof o.expectedServiceVersion!=='string'||!/^3\.5\.(?:0|[1-9]\d*)(?:-[\da-zA-Z.-]+)?(?:\+[\da-zA-Z.-]+)?$/.test(o.expectedServiceVersion))return bad('input');
  for(const key of ['fetch','socketFactory','onObservation'])if(o[key]!==undefined&&typeof o[key]!=='function')return bad('input');
  assertHapticsSignal(o.signal,()=>new HaplyError('input'));
  const decode=limits(Object.fromEntries(['maxBytes','maxValues','maxDepth','maxValidationSteps'].filter(k=>o[k]!==undefined).map(k=>[k,o[k]])));
  let service:URL,selection:Readonly<{family:HaplyFamily;deviceId:string}>|undefined;
  if(mode==='state'){
    if(o.endpointAccess!==true||o.configurationPolicy!==undefined&&!['pin','follow'].includes(o.configurationPolicy as string))return bad('input');
    const s=fields(o.selection,['family','deviceId']);haplyProbe(s as unknown as HaplyMonitoringOptions['selection']);selection=Object.freeze({family:s.family as HaplyFamily,deviceId:identifier(s.deviceId)});
    service=new URL(url);service.protocol=url.protocol==='wss:'?'https:':'http:';
  }else{
    if(o.serviceWideAccess!==true)return bad('input');service=endpoint(o.serviceUrl,['http:','https:']);
    if(service.hostname!==url.hostname||(service.protocol==='https:')!==(url.protocol==='wss:'))return bad('input');
  }
  return Object.freeze({mode,url:url.href,serviceUrl:service.href,versionUrl:new URL('version',service).href,expectedServiceVersion:o.expectedServiceVersion,
    fetch:o.fetch as HaplyConnectionLimits['fetch'],socketFactory:o.socketFactory as HaplyConnectionLimits['socketFactory'],signal:o.signal as AbortSignal|undefined,
    observer:o.onObservation as ((r:unknown,c:{readonly signal:AbortSignal})=>unknown)|undefined,selection,configurationPolicy:(o.configurationPolicy??'pin') as 'pin'|'follow',decode,
    timeoutMs:number(o.timeoutMs,10000,1,300000),closeTimeoutMs:number(o.closeTimeoutMs,2000,1,30000),maxVersionBytes:number(o.maxVersionBytes,16384,256,1048576),maxSendBytes:number(o.maxSendBytes,65536,128,1048576),
    maxQueuedEvents:mode==='events'?number(o.maxQueuedEvents,32,1,4096):1,maxQueuedEventBytes:mode==='events'?number(o.maxQueuedEventBytes,1048576,32,33554432):decode.maxBytes});
}
export type HaplyConnectionConfig=ReturnType<typeof snapshotHaplyOptions>;
