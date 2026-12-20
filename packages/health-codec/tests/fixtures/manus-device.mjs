import {landscape,ergonomics,rawDevice,tracker,transform,timestamp,version} from './manus.mjs';
export const copy=v=>structuredClone(v);
export const connection={sdkVersion:'3.2.1',coreVersion:'3.2.1',sessionId:17,compatible:true,host:{hostName:'fixture',ipAddress:'127.0.0.1',manusCoreVersion:version}};
export const closed={forced:false,initialized:true,callbacksDrained:true,disconnectAttempted:true,shutdownAttempted:true,initializeCode:0,disconnectCode:0,shutdownCode:0,physicalConfirmation:'not-reported'};
export const selection={gloves:[{id:42,familyType:9,side:1}]};
export function record(stream,sequence=1){
 const info={publishTime:timestamp};let payload;
 switch(stream){
 case 'connected':case 'disconnected':payload=connection.host;break;
 case 'landscape':payload={landscape};break;
 case 'ergonomics':payload=ergonomics;break;
 case 'rawDevices':payload={info:{...info,rawDeviceDataCount:1},devices:[rawDevice]};break;
 case 'rawSkeletons':payload={info:{...info,skeletonsCount:1},skeletons:[{info:{...info,gloveId:42,nodesCount:1},nodes:[{id:9,transform}],nodeInfo:[{nodeId:9,parentId:0,chainType:1,side:1,fingerJointType:1}]}]};break;
 case 'skeletons':payload={info:{...info,skeletonsCount:1},skeletons:[{info:{...info,id:87,nodesCount:1},nodes:[{id:9,transform}]}]};break;
 case 'trackers':payload={info:{...info,trackerCount:1},trackers:[tracker]};break;
 case 'gestures':payload={info:{...info,gestureProbabilitiesCount:2},sets:[false,true].map((isUserID,sourceIndex)=>({sourceIndex,chunks:[{id:42,isUserID,totalGestureCount:65,gestureData:Array.from({length:64},(_,id)=>({id,percent:id/7})),gestureCount:64},{id:42,isUserID,totalGestureCount:65,gestureData:[{id:64,percent:NaN}],gestureCount:1}]}))};break;
 case 'system':payload={type:0,infoUInt:3,infoString:'fixture'};break;
 case 'log':payload={severity:1,length:4,bytes:new Uint8Array([0,120,255,10])};break;
 default:throw Error('fixture stream');
 }
 return copy({stream,sequence,receivedMonotonicNs:100n+BigInt(sequence),payload,sourceExtension:{retain:'native'}});
}
export function fixture(options={}){
 const state={opens:0,reads:0,closes:0,records:[record('landscape'),...(options.records??[record('ergonomics',2),record('rawDevices',3)])]};
 const host={api:{inspect:async()=>({native:true})},async open(){state.opens++;return copy({connection,streams:['landscape','ergonomics','rawDevices','rawSkeletons','gestures','trackers','skeletons','log','system']});},async read(){state.reads++;return state.records.shift()??null;},async close(){state.closes++;return copy(closed);}};
 return {host,state};
}
