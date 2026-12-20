import{pc80frame,pc80crc,pc80continuous,pc80fast,pc80transfer}from"./viatom-pc80.mjs";
export const nativeInfo=Uint8Array.of(1,2,3,4,0x12,0x34);
export const nativeSerial=new TextEncoder().encode("SYNTHETIC123");
export const nativeCalendar={year:2026,month:10,day:28,hour:12,minute:34,second:56,weekday:4};
export function pc80native({fragment=3,sendTransfer=true,info=nativeInfo,transfer=pc80transfer(),live=false,
  holdInfo=false,replyHeartbeat=true,maxWriteBytes=20,closeForced=false,respond}={}){
 const state={writes:[],commands:[],closes:0,closed:false,receive:undefined,held:undefined};let pending=[],infoRequests=0;
 const emit=(command,payload)=>{const raw=pc80frame(command,payload);for(let i=0;i<raw.length;i+=fragment)state.receive?.(raw.slice(i,i+fragment));};
 const link={id:"pc80-selected",maxWriteBytes,ready:Promise.resolve(),get closed(){return state.closed;},
   async subscribe(fn){state.receive=fn;},
   async write(bytes){state.writes.push(bytes.slice());pending.push(...bytes);
     if(pending.length<4||pending.length<4+pending[2])return;
     const raw=Uint8Array.from(pending.splice(0));if(pc80crc(raw.slice(0,-1))!==raw.at(-1))throw Error("synthetic request CRC");
     const command=raw[1],payload=raw.slice(3,-1);state.commands.push({command,payload,raw});
     if(respond?.({command,payload,emit,state})===true)return;
     if(command===17){const send=()=>{emit(17,info);if(++infoRequests===1&&sendTransfer)emit(85,transfer);};if(holdInfo)state.held=send;else send();}
     if(command===85&&payload[0]===0&&live){emit(170,pc80continuous());emit(221,pc80fast());emit(221,pc80fast(2));emit(170,Uint8Array.of(0));}
     if(command===255&&replyHeartbeat)emit(255,Uint8Array.of(2));
   },async read(){return new Uint8Array();},async close(){state.closes++;state.closed=true;return{forced:closeForced};}};
 return{link,state,emit,options:{profile:"pc80b-150hz-v1",session:"native",source:{targetUserId:"fixture-owner",deviceId:link.id,connectionId:"pc80-native",transport:"ble"},
   expectedDeviceId:link.id,expectedInfoBytes:nativeInfo.slice(),expectedSerialBytes:nativeSerial.slice(),expectedDeviceType:11,expectedFilterMode:1,openLink:()=>link}};
}
export function pc80nativeGatt(protocol,options={}){
 const f=options.peer??pc80native(options),device=new EventTarget(),response=new EventTarget(),requested=[];let connected=false;
 Object.assign(response,{async startNotifications(){await f.link.subscribe(bytes=>{response.value=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);response.dispatchEvent(new Event("characteristicvaluechanged"));});},async stopNotifications(){},async readValue(){return new DataView(new ArrayBuffer(0));}});
 const command={writeValueWithoutResponse:b=>f.link.write(b),writeValueWithResponse:b=>f.link.write(b)};
 const gatt={get connected(){return connected;},async connect(){connected=true;return gatt;},disconnect(){connected=false;},
   async getPrimaryService(uuid){requested.push(uuid);if(uuid!==protocol.service)throw Error("service");return{async getCharacteristic(id){requested.push(id);if(id===protocol.command)return command;if(id===protocol.response)return response;throw Error("characteristic");}};}};
 Object.assign(device,{id:f.link.id,transport:"capacitor-bluetooth-le",gatt});const{openLink,...rest}=f.options;
 return{...f,device,requested,options:{...rest,device}};
}
