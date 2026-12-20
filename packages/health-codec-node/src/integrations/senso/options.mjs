import {isIP} from 'node:net';
import {nativeObject,nativeInteger} from '../../transports/process/native-validation.mjs';
export class SensoConnectionError extends Error {
 constructor(code){super('Senso connection: '+code);this.name='SensoConnectionError';this.code=code;}
}
const codes=new Set(['input','unsupported','busy','aborted','deadline','identity','scope','format','capacity','truncated','transport','closed','quarantined','stale']);
export const failure=code=>new SensoConnectionError(codes.has(code)?code:'transport');
export const fields=(v,keys)=>nativeObject(v,keys,SensoConnectionError);
const integer=(v,def,min,max)=>nativeInteger(v===undefined?def:v,min,max,SensoConnectionError);
export function address(v){
 if(typeof v!=='string'||!isIP(v)||v.includes('%'))throw failure('input');
 let a=isIP(v)===6?new URL('http://['+v+']/').hostname.slice(1,-1):v;
 const mapped=/^::ffff:([\da-f]{1,4}):([\da-f]{1,4})$/.exec(a);
 if(mapped){const h=parseInt(mapped[1],16),l=parseInt(mapped[2],16);a=[h>>>8,h&255,l>>>8,l&255].join('.');}
 if(a==='0.0.0.0'||a==='::'||a==='255.255.255.255'||isIP(a)===4&&Number(a.split('.')[0])>=224||isIP(a)===6&&a.startsWith('ff'))throw failure('input');
 return a;
}
const text=v=>typeof v==='string'&&v.length>0&&v.length<=256&&!/[\x00-\x1f\x7f]/.test(v)&&Buffer.from(v).toString('utf8')===v;
export function snapshotOptions(input){
 const o=fields(input,['protocol','transport','remote','local','selection','source','signal','endpointMetadata','keepalive','connectTimeoutMs','identityTimeoutMs','readTimeoutMs','frameTimeoutMs','writeTimeoutMs','statusTimeoutMs','closeTimeoutMs','maxFrameBytes','maxValues','maxDepth','maxChunkBytes','maxBufferedBytes','maxFramesPerChunk','maxQueuedReadings','maxQueuedWireBytes','maxRawDatagrams','maxRawBytes','output']);
 if(!['driver','dk3'].includes(o.protocol)||!['tcp','udp'].includes(o.transport))throw failure('input');
 if(o.protocol==='driver'&&o.transport!=='tcp')throw failure('unsupported');
 const r=fields(o.remote,['address','port']),remote=Object.freeze({address:address(r.address),port:integer(r.port,undefined,1,65535)});
 const s=fields(o.selection,['mac','hand','version']);if(typeof s.mac!=='string'||!/^(?:[\da-fA-F]{2}:){5}[\da-fA-F]{2}$/.test(s.mac)||!['lh','rh'].includes(s.hand)||s.version!==undefined&&!text(s.version))throw failure('input');
 const selection=Object.freeze({...s,mac:s.mac.toLowerCase()}),source=fields(o.source,['targetUserId','connectionId','deviceId']);
 for(const k of ['targetUserId','connectionId','deviceId'])if(!text(source[k]))throw failure('input');
 if(o.signal!==undefined&&!(o.signal instanceof AbortSignal)||o.endpointMetadata!==undefined&&typeof o.endpointMetadata!=='boolean')throw failure('input');
 let local,keepalive,output;
 if(o.output!==undefined){if(o.protocol!=='driver')throw failure('unsupported');const p=fields(o.output,['maxDurationMs','maxStrength','maxSourceAgeMs','stopTimeoutMs']);output=Object.freeze({maxDurationMs:integer(p.maxDurationMs,undefined,1,65536),maxStrength:integer(p.maxStrength,undefined,1,10),maxSourceAgeMs:integer(p.maxSourceAgeMs,undefined,1,300000),stopTimeoutMs:integer(p.stopTimeoutMs,1000,1,5000)});}
 if(o.transport==='udp'){
  const l=fields(o.local,['address','port']);local=Object.freeze({address:address(l.address),port:integer(l.port,undefined,0,65535)});
  if(isIP(local.address)!==isIP(remote.address))throw failure('input');
  if(o.keepalive!==undefined){const k=fields(o.keepalive,['intervalMs']);keepalive=Object.freeze({intervalMs:integer(k.intervalMs,undefined,20,300000)});}
  if(local.port===0&&!keepalive)throw failure('input');
 }else if(o.local!==undefined||o.keepalive!==undefined)throw failure('input');
 const maxFrameBytes=integer(o.maxFrameBytes,o.transport==='udp'?65507:1048576,32,o.transport==='udp'?65507:16777216),maxChunkBytes=integer(o.maxChunkBytes,16384,32,1048576),maxBufferedBytes=integer(o.maxBufferedBytes,1048576,65536,16777216),maxQueuedReadings=integer(o.maxQueuedReadings,1024,1,16384),maxFramesPerChunk=integer(o.maxFramesPerChunk,Math.min(1024,maxQueuedReadings),1,16384);
 if(maxChunkBytes>maxBufferedBytes||maxFramesPerChunk>maxQueuedReadings)throw failure('input');
 return Object.freeze({protocol:o.protocol,transport:o.transport,remote,selection,source:Object.freeze(source),signal:o.signal,endpointMetadata:o.endpointMetadata??false,...(local?{local}:{}),...(keepalive?{keepalive}:{}),...(output?{output}:{}),
  connectTimeoutMs:integer(o.connectTimeoutMs,10000,1,300000),identityTimeoutMs:integer(o.identityTimeoutMs,10000,1,300000),readTimeoutMs:integer(o.readTimeoutMs,15000,1,300000),frameTimeoutMs:integer(o.frameTimeoutMs,5000,1,300000),writeTimeoutMs:integer(o.writeTimeoutMs,5000,1,300000),statusTimeoutMs:integer(o.statusTimeoutMs,2000,1,30000),closeTimeoutMs:integer(o.closeTimeoutMs,2000,100,30000),
  maxFrameBytes,maxChunkBytes,maxBufferedBytes,maxFramesPerChunk,maxQueuedReadings,maxValues:integer(o.maxValues,65536,1,1048576),maxDepth:integer(o.maxDepth,32,1,128),maxQueuedWireBytes:integer(o.maxQueuedWireBytes,1048576,32,16777216),maxRawDatagrams:integer(o.maxRawDatagrams,256,1,4096),maxRawBytes:integer(o.maxRawBytes,1048576,32,16777216)});
}
export function query(input,options){
 const q=fields(input,['type']);if(options.protocol!=='dk3'||!['ping','adapters','scan'].includes(q.type))throw failure('unsupported');
 if(q.type!=='ping'&&!options.endpointMetadata)throw failure('scope');return Object.freeze({type:q.type});
}
export function vibration(input,options){
 if(options.protocol!=='driver'||!options.output)throw failure('unsupported');const r=fields(input,['motor','durationMs','strength']);
 if(!['thumb','index','middle','third','little'].includes(r.motor))throw failure('input');
 return Object.freeze({motor:r.motor,durationMs:integer(r.durationMs,undefined,1,options.output.maxDurationMs),strength:integer(r.strength,undefined,1,options.output.maxStrength)});
}
export function freeze(value){if(!value||typeof value!=='object'||ArrayBuffer.isView(value)||Object.isFrozen(value))return value;for(const v of Object.values(value))freeze(v);return Object.freeze(value);}
const leases=new Map();
export function reserve(o){
 const key=o.transport+':'+o.remote.address+':'+o.remote.port+':'+o.selection.mac;
 if(leases.has(key))throw failure(leases.get(key)==='quarantined'?'quarantined':'busy');leases.set(key,'owned');
 return receipt=>{if(receipt.forced)leases.set(key,'quarantined');else leases.delete(key);};
}
