import {parseBoundedJson} from '../../files/json.js';
import {utf8Length} from '../../files/binary.js';
import {SensoError} from './error.js';
import {decodeOptions,mac,byteView} from './options.js';
import type {SensoDecodeOptions,SensoFrame,SensoProtocol} from './types.js';
const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}),encoder=new TextEncoder();
const bad=():never=>{throw new SensoError('format');};
function object(v:unknown):Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v))return bad();return v as Record<string,unknown>;}
function number(v:unknown){if(typeof v!=='number'||!Number.isFinite(v))return bad();return v;}
function integer(v:unknown){number(v);if(!Number.isSafeInteger(v))return bad();}
function string(v:unknown){if(typeof v!=='string')return bad();return v;}
function hand(v:unknown){if(v!=='lh'&&v!=='rh')return bad();}
function vector(v:unknown,n?:number){if(!Array.isArray(v)||(n!==undefined&&v.length!==n))return bad();for(const x of v)number(x);}
function optional(o:Record<string,unknown>,keys:readonly string[],check:(v:unknown)=>unknown){for(const k of keys)if(Object.hasOwn(o,k))check(o[k]);}
function sensor(v:unknown,palm=false){const o=object(v);vector(o.quat,4);if(palm)vector(o.pos,3);optional(o,['pos','spd','acc','grv','lia'],v=>vector(v,3));optional(o,['delta','tilt'],number);}
function frameKind(packet:Record<string,unknown>,p:SensoProtocol){
 if(typeof packet.type!=='string'||!packet.type.length||packet.type.length>256)return bad();
 if(!['position',...(p==='dk3'?['raw_data','state']:['gesture'])].includes(packet.type))return 'unknown';
 if(!mac(packet.src))return bad();optional(packet,['version','fullname','name'],string);
 if(packet.type==='position'){
  string(packet.name);const d=object(packet.data);hand(d.type);sensor(d.palm,true);optional(d,['wrist','shoulder'],v=>sensor(v));
  if(!Array.isArray(d.fingers)||d.fingers.length!==5)return bad();
  for(const f of d.fingers){const o=object(f);vector(o.ang,2);optional(o,['quat','q','quat2'],v=>vector(v,4));optional(o,['pos','grv','lia','grv2','lia2'],v=>vector(v,3));optional(o,['bend','spd'],number);}
  optional(d,['m0','m1','m2'],v=>vector(v,3));optional(d,['gests'],v=>vector(v));
  optional(d,['ts'],v=>{if(!/^\d+$/.test(string(v)))bad();});
  optional(d,['bones'],v=>{for(const[k,x]of Object.entries(object(v))){if(!/^bone_(0|[1-9]\d*)$/.test(k))bad();vector(x,4);}});
  optional(d,['battery','temperature'],v=>{if(Array.isArray(v))v.forEach(integer);else integer(v);});optional(d,['h_rssi','h_gain','g_rssi','g_gain'],number);
 }else if(packet.type==='gesture'){
  const d=object(packet.data);hand(d.hand);string(d.name);if(!Array.isArray(d.fingers)||d.fingers.length>5)return bad();for(const n of d.fingers)if(!Number.isInteger(n)||n<0||n>4)bad();
 }else if(packet.type==='raw_data'){
  string(packet.version);string(packet.name);hand(packet.glove);for(const[k,v]of Object.entries(object(packet.data))){if(/^imu_(0|[1-9]\d*)$/.test(k))vector(v,8);}
 }else{
  string(packet.version);hand(packet.glove);optional(packet,['mode','frames_rx','frames_tx','battery','v_b','v_p'],integer);optional(packet,['calibrated','temperature'],number);optional(packet,['hw_info'],string);
 }
 return packet.type;
}
/** Internal owned-byte boundary also used by the newline framer. */
export function decodeOwnedSensoMessage<P extends SensoProtocol>(bytes:Uint8Array,options:SensoDecodeOptions<P>):SensoFrame<P>{
 const c=decodeOptions(options);if(!bytes.byteLength)throw new SensoError('format');if(bytes.byteLength>c.maxFrameBytes)throw new SensoError('capacity');
 let text:string;try{text=decoder.decode(bytes);}catch{throw new SensoError('format');}
 const packet=object(parseBoundedJson(text,c.maxValues,c.maxDepth,code=>new SensoError(code))),kind=frameKind(packet,c.protocol);
 return Object.freeze({protocol:c.protocol,kind,packet,raw:Object.freeze({bytes,text})}) as SensoFrame<P>;
}
/** Decode one complete JSON packet. Original UTF8 bytes/text and unknown source fields survive;unsafe integers/duplicate keys reject. */
export function decodeSensoMessage<const P extends SensoProtocol>(input:string|Uint8Array,options:SensoDecodeOptions<P>):SensoFrame<P>{
 const c=decodeOptions(options);let bytes:Uint8Array;
 if(typeof input==='string'){let n:number;try{n=utf8Length(input);}catch{throw new SensoError('format');}if(n>c.maxFrameBytes)throw new SensoError('capacity');bytes=encoder.encode(input);}
 else {const view=byteView(input);if(view.byteLength>c.maxFrameBytes)throw new SensoError('capacity');bytes=new Uint8Array(view);}
 return decodeOwnedSensoMessage(bytes,{protocol:c.protocol as P,maxFrameBytes:c.maxFrameBytes,maxValues:c.maxValues,maxDepth:c.maxDepth});
}
