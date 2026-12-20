import{AirthingsError}from'./error.js';import type{AirthingsAtomValue}from'./atom-types.js';
/** Internal Atom decoder:bounded definite values,no tags/indefinite containers/trailing data. */
export function decodeAtomCbor(bytes:Uint8Array):AirthingsAtomValue{
  if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>8192)throw new AirthingsError('format');const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let at=0,nodes=0;
  const fail=():never=>{throw new AirthingsError('format');},take=(n:number)=>{if(!Number.isSafeInteger(n)||n<0||at+n>bytes.length)fail();const start=at;at+=n;return start;};
  function argument(ai:number):number|bigint{if(ai<24)return ai;if(ai===24)return v.getUint8(take(1));if(ai===25)return v.getUint16(take(2));if(ai===26)return v.getUint32(take(4));if(ai===27){const x=v.getBigUint64(take(8));return x<=BigInt(Number.MAX_SAFE_INTEGER)?Number(x):x;}return fail();}
  function item(depth:number):AirthingsAtomValue{if(depth>16||++nodes>2048)throw new AirthingsError('capacity');const head=v.getUint8(take(1)),major=head>>>5,ai=head&31;
    if(major===7){if(ai===20)return false;if(ai===21)return true;if(ai===22)return null;let x:number;if(ai===25){const h=v.getUint16(take(2)),e=h>>>10&31,f=h&1023;x=(h&32768?-1:1)*(e===0?2**-14*f/1024:e===31?f?NaN:Infinity:2**(e-15)*(1+f/1024));}else if(ai===26)x=v.getFloat32(take(4));else if(ai===27)x=v.getFloat64(take(8));else return fail();if(!Number.isFinite(x))return fail();return x;}
    const arg=argument(ai);if(major===0)return arg;if(major===1)return typeof arg==='bigint'?-1n-arg:-1-arg;if(typeof arg!=='number'||arg>8192)return fail();
    if(major===2||major===3){const start=take(arg),raw=bytes.slice(start,start+arg);if(major===2)return raw;try{return new TextDecoder('utf-8',{fatal:true}).decode(raw);}catch{return fail();}}
    if(major===4){const out:AirthingsAtomValue[]=[];for(let i=0;i<arg;i++)out.push(item(depth+1));return out;}
    if(major===5){const out=new Map<AirthingsAtomValue,AirthingsAtomValue>();for(let i=0;i<arg;i++){const key=item(depth+1);if(typeof key!=='string'&&typeof key!=='number'&&typeof key!=='bigint')return fail();if(out.has(key))return fail();out.set(key,item(depth+1));}return out;}return fail();
  }
  const result=item(0);if(at!==bytes.length)fail();return result;
}
