import {hapticsFields} from '../../local/haptics-request.js';
import {SensoError} from './error.js';
import type {SensoProtocol} from './types.js';
export const fields=(v:unknown,keys:readonly string[])=>hapticsFields(v,keys,()=>new SensoError('input'));
export const limit=(v:unknown,def:number,max:number)=>{const n=v===undefined?def:v;if(typeof n!=='number'||!Number.isSafeInteger(n)||n<1||n>max)throw new SensoError('input');return n;};
export function protocol(v:unknown):SensoProtocol{if(v!=='dk3'&&v!=='driver')throw new SensoError('input');return v;}
export function decodeOptions(input:unknown,extra:readonly string[]=[]):Record<string,unknown>&{protocol:SensoProtocol;maxFrameBytes:number;maxValues:number;maxDepth:number}{
 const o=fields(input,['protocol','maxFrameBytes','maxValues','maxDepth',...extra]);
 return{...o,protocol:protocol(o.protocol),maxFrameBytes:limit(o.maxFrameBytes,1048576,16777216),maxValues:limit(o.maxValues,65536,1048576),maxDepth:limit(o.maxDepth,32,128)};
}
export const mac=(v:unknown)=>typeof v==='string'&&/^(?:[\da-fA-F]{2}:){5}[\da-fA-F]{2}$/.test(v);
const typed=Object.getPrototypeOf(Uint8Array.prototype),get=(k:string|symbol)=>Object.getOwnPropertyDescriptor(typed,k)!.get!,tag=get(Symbol.toStringTag),buffer=get('buffer'),offset=get('byteOffset'),length=get('byteLength');
/** Borrowed view with intrinsic typed-array accessors;no input iterator,constructor,slice or property getter executes. */
export function byteView(input:unknown):Uint8Array{
 try{if(tag.call(input)!=='Uint8Array')throw new SensoError('input');const b=buffer.call(input);if(!(b instanceof ArrayBuffer))throw new SensoError('input');return new Uint8Array(b,offset.call(input),length.call(input));}
 catch{throw new SensoError('input');}
}
