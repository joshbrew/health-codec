// Independent MSB-first polynomial31 fixture with reflected input/output.
const reverse=n=>parseInt(n.toString(2).padStart(8,"0").split("").reverse().join(""),2);
export function pc80crc(bytes){let c=0;for(const b of bytes){c^=reverse(b);for(let i=0;i<8;i++)c=(c&128)?((c<<1)^0x31)&255:(c<<1)&255;}return reverse(c);}
export function pc80frame(command,payload=new Uint8Array()){
  const b=new Uint8Array(payload.length+4);b.set([165,command,payload.length]);b.set(payload,3);b[b.length-1]=pc80crc(b.slice(0,-1));return b;
}
export function pc80wave(){const b=new Uint8Array(50),d=new DataView(b.buffer);for(let i=0;i<25;i++)d.setUint16(2*i,[65535,32768,2048,0,4095][i%5],true);return b;}
export function pc80continuous(){const b=new Uint8Array(54);b[0]=255;b.set(pc80wave(),1);b[51]=65;b[52]=0x34;b[53]=0xf2;return b;}
export function pc80fast(structure=1){const b=new Uint8Array(6+(structure===1?50:structure===2?9:0));b.set([7,231,0x40,0xa2,70,128|structure]);
 if(structure===1)b.set(pc80wave(),6);if(structure===2)b.set([0x20,0x26,0x10,0x29,0x12,0x34,0x56,90,16],6);return b;}
export function pc80transfer(mode=0){return Uint8Array.from([11,128|mode,...new TextEncoder().encode("SYNTHETIC123")]);}
export function pc80fixture({frames,fragment=16384,closeForced=false}={}){
 frames??=[pc80frame(0x55,pc80transfer()),pc80frame(0x11,Uint8Array.of(1,2,3,4,0x12,0x34)),
   pc80frame(0xaa,pc80continuous()),pc80frame(0xdd,pc80fast()),pc80frame(0xdd,pc80fast(2)),pc80frame(0xaa,Uint8Array.of(0))];
 const all=Uint8Array.from(frames.flatMap(b=>Array.from(b))),chunks=[];
 for(let p=0;p<all.length;p+=fragment)chunks.push({bytes:all.slice(p,p+fragment),receivedTimeMs:1000+p});
 const state={reads:0,closes:0,closed:false};let cursor=0;
 const feed={id:"pc80-selected",get closed(){return state.closed;},async read(){state.reads++;return chunks[cursor++]??null;},
   async close(){state.closes++;state.closed=true;return{forced:closeForced};}};
 return{feed,state,chunks,options:{profile:"pc80b-150hz-v1",source:{targetUserId:"fixture-owner",deviceId:feed.id,connectionId:"pc80-feed",transport:"host-ble"},expectedDeviceId:feed.id,open:()=>feed}};
}
