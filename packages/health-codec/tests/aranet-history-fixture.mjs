import{aranetFixture}from'./aranet-fixture.mjs';
/** Independently assembled synthetic v2 history values;not physical Aranet captures. */
export function aranetHistoryPacket(parameter,words,{start=1,total=words.length,interval=60,age=0,tail=[]}={}){
  const spec={temperature:[1,2],humidity:[2,1],pressure:[3,2],co2:[4,2],humidity2:[5,2],doseRate:[8,3],doseTotal:[9,8],radon:[10,4]}[parameter],b=new Uint8Array(10+words.length*spec[1]+tail.length),v=new DataView(b.buffer);b[0]=spec[0];v.setUint16(1,interval,true);v.setUint16(3,total,true);v.setUint16(5,age,true);v.setUint16(7,start,true);b[9]=words.length;
  for(let i=0;i<words.length;i++){const o=10+i*spec[1];if(spec[1]===1)b[o]=words[i];else if(spec[1]===8)v.setBigUint64(o,BigInt(words[i]),true);else if(spec[1]===4)v.setUint32(o,words[i],true);else{v.setUint16(o,words[i],true);if(spec[1]===3)b[o+2]=0xa5;}}b.set(tail,10+words.length*spec[1]);return b;
}
export function aranetHistoryFixture(model='aranet4',pages=[]){
  const f=aranetFixture(model),writes=[];let reads=0;const command=Object.assign(new EventTarget(),{writeValueWithResponse:async bytes=>{writes.push(bytes.slice());}}),history=Object.assign(new EventTarget(),{readValue:async()=>{reads++;const bytes=pages.shift();if(!bytes)throw Error('Synthetic history exhausted');return new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);}}),service=f.gatt.getPrimaryService;
  f.gatt.getPrimaryService=async uuid=>{const base=await service(uuid);return{getCharacteristic:async characteristic=>characteristic==='f0cd1402-95da-4f4b-9ac8-aa55d312af0c'?command:characteristic==='f0cd2005-95da-4f4b-9ac8-aa55d312af0c'?history:base.getCharacteristic(characteristic)};};
  return{...f,writes,history,get historyReads(){return reads;}};
}
export function aranetAdvertisementPacket(model,{enabled=true}={}){
  const b=new Uint8Array(model==='aranet4'?22:24),v=new DataView(b.buffer),u=(o,n)=>v.setUint16(o,n,true),offset=model==='aranet4'?0:1;if(offset)b[0]=model==='aranet2'?1:model==='radiation'?2:3;b[offset]=(enabled?0x20:0)|0x19;b.set([7,2,1,0],offset+1);
  if(model==='aranet4'){u(8,450);u(10,421);u(12,10123);b[14]=0;b[15]=80;b[16]=2;u(17,60);u(19,0);b[21]=7;}
  else{b[17]=80;b[18]=9;u(19,60);u(21,0);b[23]=7;if(model==='radiation'){v.setUint32(6,0xffffffff,true);v.setUint32(10,0x12345678,true);u(14,123);}else{u(8,model==='aranet2'?0:321);u(10,0);u(12,10123);u(14,0);}}
  return b;
}
