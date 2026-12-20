import {ThinkGearError,thinkGearBands,type ThinkGearPacket,type ThinkGearRow,type ThinkGearPowers,type ThinkGearDecoderStats} from './models.js';
export const thinkGearInteger=(n:number,min:number,max:number)=>{if(!Number.isSafeInteger(n)||n<min||n>max)throw new ThinkGearError('input');return n;};
export function thinkGearBytes(bytes:Uint8Array,max=65536){if(!(bytes instanceof Uint8Array)||!(bytes.buffer instanceof ArrayBuffer)||bytes.length>max)throw new ThinkGearError('capacity');}
const single={1:'battery',2:'poorSignal',3:'heartRate',4:'attention',5:'meditation',6:'raw8',7:'rawMarker'} as const;
/** Exact checksum-checked frame. Unknown/extended rows stay opaque; recognized rows must have their documented length. */
export function decodeThinkGearPacket(input:Uint8Array):ThinkGearPacket {
  thinkGearBytes(input,173);if(input.length<4||input[0]!==0xaa||input[1]!==0xaa||input[2]>169||input.length!==input[2]+4)throw new ThinkGearError('format');
  const raw=input.slice(),payload=raw.subarray(3,-1),checksum=raw[raw.length-1];let sum=0;for(const byte of payload)sum+=byte;if(((~sum)&255)!==checksum)throw new ThinkGearError('checksum');
  const rows:ThinkGearRow[]=[];let offset=0;
  while(offset<payload.length){let extended=0;while(payload[offset]===0x55){extended++;offset++;}if(offset>=payload.length)throw new ThinkGearError('format');const code=payload[offset++];if(code===0xaa)throw new ThinkGearError('format');const length=code<0x80?1:payload[offset++];if(length===undefined||offset+length>payload.length)throw new ThinkGearError('format');const bytes=payload.subarray(offset,offset+length);offset+=length;
    if(extended){rows.push({kind:'unknown',extendedCodeLevel:extended,code,bytes});continue;}
    const base={extendedCodeLevel:0 as const,bytes};
    if(Object.hasOwn(single,code)){rows.push({...base,code,kind:single[code as keyof typeof single],value:bytes[0]} as ThinkGearRow);continue;}
    if(code===0x80||code===0x86){if(length!==2)throw new ThinkGearError('format');const view=new DataView(bytes.buffer,bytes.byteOffset,2);rows.push(code===0x80?{...base,code,kind:'raw16',value:view.getInt16(0,false)}:{...base,code,kind:'rrInterval',value:view.getUint16(0,false)});}
    else if(code===0x81||code===0x83){if(length!==(code===0x81?32:24))throw new ThinkGearError('format');const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),values=thinkGearBands.map((_,i)=>code===0x81?view.getFloat32(i*4,false):bytes[i*3]*65536+bytes[i*3+1]*256+bytes[i*3+2]),value=Object.freeze(Object.fromEntries(thinkGearBands.map((key,i)=>[key,values[i]]))) as ThinkGearPowers;rows.push({...base,code,kind:code===0x81?'powerFloat':'powerAsic',value} as ThinkGearRow);}
    else rows.push({kind:'unknown',extendedCodeLevel:0,code,bytes});
  }
  return {raw,payload,checksum,rows};
}
/** Fixed173-byte scratch state. feed returns consumed bytes; returning false from onPacket preserves the unconsumed transport suffix for the caller. */
export function createThinkGearDecoder(options:{readonly corruption?:'fail'|'resync';readonly maxSyncBytes?:number}={}){
  if(options.corruption!==undefined&&!['fail','resync'].includes(options.corruption))throw new ThinkGearError('input');const maxSync=thinkGearInteger(options.maxSyncBytes??65536,173,1048576),scratch=new Uint8Array(173);
  let used=0,total=0,validPackets=0,checksumFailures=0,headerFailures=0,payloadFailures=0,discardedBytes=0,sinceValid=0;
  const stats=():ThinkGearDecoderStats=>({validPackets,checksumFailures,headerFailures,payloadFailures,discardedBytes,pendingBytes:used});
  return Object.freeze({stats,reset(){used=0;total=0;sinceValid=0;},
    feed(input:Uint8Array,onPacket:(packet:ThinkGearPacket)=>boolean|void):number{
      thinkGearBytes(input);if(typeof onPacket!=='function')throw new ThinkGearError('input');
      for(let i=0;i<input.length;i++){const byte=input[i];if(++sinceValid>maxSync)throw new ThinkGearError('capacity');
        if(used===0){if(byte===0xaa)scratch[used++]=byte;else discardedBytes++;continue;}
        if(used===1){if(byte===0xaa)scratch[used++]=byte;else{discardedBytes+=2;used=0;}continue;}
        if(used===2){if(byte===0xaa){discardedBytes++;continue;}if(byte>169){headerFailures++;discardedBytes+=3;used=0;if(options.corruption!=='resync')throw new ThinkGearError('format');continue;}scratch[used++]=byte;total=byte+4;continue;}
        scratch[used++]=byte;if(used!==total)continue;let packet:ThinkGearPacket;
        try{packet=decodeThinkGearPacket(scratch.subarray(0,total));}catch(e){used=0;discardedBytes+=total;if(e instanceof ThinkGearError&&e.code==='checksum')checksumFailures++;else payloadFailures++;if(options.corruption!=='resync')throw e;continue;}
        used=0;sinceValid=0;validPackets++;if(onPacket(packet)===false)return i+1;
      }return input.length;
    },
  });
}
