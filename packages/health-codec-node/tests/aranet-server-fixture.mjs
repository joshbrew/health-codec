import{aranetDevice}from'health-codec/local/aranet';import{aranetFixture}from'../../health-codec/tests/aranet-fixture.mjs';
import{aranetHistoryFixture,aranetHistoryPacket}from'../../health-codec/tests/aranet-history-fixture.mjs';
import{aranetControlFixture}from'../../health-codec/tests/aranet-control-fixture.mjs';
export function createDevices(){const devices=Object.fromEntries([['room','aranet4'],['radon','radon-plus']].map(([id,model])=>{const{model:_model,...options}=aranetFixture(model).options;return[id,{setup:{},device:aranetDevice(model,options)}];}));
  const{model,...options}=aranetHistoryFixture('radiation',[aranetHistoryPacket('doseTotal',[9007199254740993n,0n])]).options,base=aranetDevice(model,options);
  // Application-owned fixed-parameter/fixed-bound command through the existing server coordinator.
  // Remote callers receive no arbitrary GATT/API access or policy override.
  devices.dose={setup:{},commands:['history'],device:{...base,commands:{history:async(_request,context)=>{const it=base.api.connection().history('doseTotal',{maxRecords:2,maxPages:2,timeoutMs:1000,signal:context.signal});try{return(await it.next()).value;}finally{await it.return();}}}}};
  const{model:notificationModel,...notificationOptions}=aranetControlFixture('aranet4',[450,0]).options,notifications=aranetDevice(notificationModel,{...notificationOptions,notificationHistory:true});devices.notifications={setup:{},commands:['history'],device:{...notifications,commands:{history:async(_request,context)=>{const it=notifications.api.connection().notificationHistory('co2',{maxRecords:2,windowRecords:2,maxPackets:4,timeoutMs:1000,signal:context.signal});try{return(await it.next()).value;}finally{await it.return();}}}}};return devices;
}
