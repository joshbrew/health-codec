import{readFileSync}from'node:fs';
import{createWearClient}from'health-codec/local/wear';
import{wearDevice}from'health-codec/api/local-sources';
export function createDevices(){
 const page=JSON.parse(readFileSync(new URL('../../health-codec/tests/fixtures/wear-samsung-native.json',import.meta.url),'utf8')).pages.find(p=>p.stream==='samsung.bia');
 const client=createWearClient({nodes:async()=>({nodes:[]}),exchange:async({request})=>({version:1,ok:true,sessionId:request.sessionId,readIndex:request.readIndex,batch:{...page,sessionId:request.sessionId},discardedQueuedSamples:0,unacknowledgedSamples:0})});
 return {watch:{device:wearDevice(client,{bodyComposition:['samsung.bia']}),setup:{nodeId:'watch',source:{targetUserId:'synthetic-owner',connectionId:'fixture-session',deviceId:'watch',transport:'wear-data-layer'},streams:['samsung.bia'],samsungUserProfile:{heightCm:172.5,weightKg:65.25,age:30,gender:0}}}};
}
