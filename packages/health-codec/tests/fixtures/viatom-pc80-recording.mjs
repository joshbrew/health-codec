import{pc80native}from"./viatom-pc80-native.mjs";
import{pc80transfer}from"./viatom-pc80.mjs";
const sections=[[0,6,76],[1,82,32],[2,114,30],[3,144,28],[6,172,9024],[9,9196,600]];
const table=Array.from({length:256},(_,b)=>{let c=b*256;for(let j=0;j<8;j++)c=(c&32768)?((c*2)^0x1021)&65535:(c*2)&65535;return c;});
export function scpCrc(bytes){let c=65535;for(const b of bytes)c=((c<<8)^table[(c>>>8)^b])&65535;return c;}
export function fixScp(b){const d=new DataView(b.buffer,b.byteOffset,b.length);for(const[,p,n]of sections)d.setUint16(p,scpCrc(b.subarray(p+2,p+n)),true);d.setUint16(0,scpCrc(b.subarray(2)),true);return b;}
export const scpOptions={profile:"pc80b-scp-fixed-9796-v1",waveCodec:"raw12le-centered2048"};
export function scpFile({startWord=0,amplitude=805,interval=6666}={}){
 const b=new Uint8Array(9796),d=new DataView(b.buffer);d.setUint32(2,9796,true);
 for(const[id,p,n]of sections){d.setUint16(p+2,id,true);d.setUint32(p+4,n,true);b[p+8]=0x14;b[p+9]=0x14;}
 b.set(new TextEncoder().encode("SCPECG"),16);sections.forEach(([id,p,n],i)=>{const a=22+10*i;d.setUint16(a,id,true);d.setUint32(a+2,n,true);d.setUint32(a+6,p+1,true);});
 d.setUint16(101,2026,true);b.set([10,28],103);b.set([12,34,56],108);b[160]=1;d.setUint32(162,1,true);d.setUint32(166,4500,true);b[170]=1;
 d.setUint16(188,amplitude,true);d.setUint16(190,interval,true);d.setUint16(194,9000,true);
 for(let i=0;i<4500;i++)d.setUint16(196+2*i,(startWord+i)&65535,true);
 d.setUint16(9215,65535,true);b[9220]=7;b[9224]=16;b[9283]=255;b[9795]=123;
 return fixScp(b);
}
export function pc80recordnative({bytes=scpFile(),chunkSize=254,hold=false,terminal=true,extra=0,...other}={}){
 let offset=0,sequence=0,started=false;const record=extra?Uint8Array.from([...bytes,...new Uint8Array(extra)]):bytes;
 let next;
 const f=pc80native({...other,transfer:pc80transfer(1),respond:({command,payload,emit})=>{
  next=()=>{if(offset<record.length){const data=record.slice(offset,offset+chunkSize);offset+=data.length;emit(170,Uint8Array.from([sequence++&255,...data]));}
   else if(terminal&&!started){started=true;emit(170,Uint8Array.of(sequence++&255));}};
  if((command===85&&payload[0]===0)||(command===170&&payload[1]===0)){if(!hold)next();return true;}
 }});
 return{...f,next:()=>next(),options:{...f.options,recording:{...scpOptions,checksum:"require"}}};
}
