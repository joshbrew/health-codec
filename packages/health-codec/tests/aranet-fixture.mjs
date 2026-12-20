/** Independently assembled synthetic wire vectors,not a device capture. No imports/backend. */
export function aranetPacket(model,format='extended'){
  const bytes=new Uint8Array(model==='aranet4'?format==='basic'?9:13:model==='aranet2'?12:model==='radiation'?28:47),v=new DataView(bytes.buffer),u=(o,n)=>v.setUint16(o,n,true);
  if(model==='aranet4'){u(0,450);u(2,421);u(4,10123);bytes[6]=0;bytes[7]=82;bytes[8]=2;if(format==='extended'){u(9,60);u(11,0);}return bytes;}
  u(0,model==='aranet2'?2:model==='radiation'?4:3);u(2,60);u(4,0);bytes[6]=82;
  if(model==='aranet2'){u(7,0);u(9,455);bytes[11]=9;}
  else if(model==='radiation'){v.setUint32(7,1234,true);v.setBigUint64(11,18446744073709551614n,true);v.setBigUint64(19,9007199254740993n,true);bytes[27]=0xa5;}
  else{u(7,0);u(9,10123);u(11,0);v.setUint32(13,0,true);bytes[17]=1;for(const[o,t,n]of[[18,86400,0],[26,604800,0xff000032],[34,2592000,123]]){v.setUint32(o,t,true);v.setUint32(o+4,n,true);}v.setUint32(42,0x12345678,true);bytes[46]=0x80;}
  return bytes;
}
export function aranetFixture(model='aranet4',format='extended'){
  const calls=[],packet=aranetPacket(model,format);let connected=false;
  const current=new EventTarget();Object.assign(current,{readValue:async()=>{calls.push(['read-current']);return new DataView(packet.buffer,packet.byteOffset,packet.byteLength);},writeValueWithResponse:async()=>{calls.push(['write']);},startNotifications:async()=>{calls.push(['subscribe']);},stopNotifications:async()=>{calls.push(['unsubscribe']);}});
  const information=Object.assign(new EventTarget(),{readValue:async()=>{calls.push(['read-information']);const b=new TextEncoder().encode('synthetic-version');return new DataView(b.buffer);}});
  const gatt={get connected(){return connected;},connect:async()=>{calls.push(['connect']);connected=true;return gatt;},disconnect:()=>{calls.push(['disconnect']);connected=false;},getPrimaryService:async service=>{calls.push(['service',service]);return{getCharacteristic:async uuid=>{calls.push(['characteristic',uuid]);return service==='0000180a-0000-1000-8000-00805f9b34fb'?information:current;}};}};
  const device=Object.assign(new EventTarget(),{id:`synthetic-${model}`,name:'not-hardware-evidence',gatt});
  const bluetooth={transport:'synthetic-ble',requestDevice:async q=>{calls.push(['chooser',q]);return device;}};
  return{calls,packet,current,information,gatt,device,bluetooth,options:{model,aranet4Format:format,targetUserId:'synthetic-owner',connectionId:'synthetic-session',bluetooth,smartHomeEnabled:true,minReadIntervalMs:0,operationTimeoutMs:100,clock:()=>0}};
}
