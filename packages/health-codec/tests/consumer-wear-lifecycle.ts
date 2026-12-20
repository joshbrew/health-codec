import {createWearClient,type WearBridge,type WearBatch,type WearSamsungUserProfile}from 'health-codec/local/wear';
import {createHealthApi}from 'health-codec/api';
import {wearDevice}from 'health-codec/api/local-sources';
declare const bridge:WearBridge;declare const signal:AbortSignal;
const source={targetUserId:'owner',connectionId:'session',deviceId:'watch',transport:'wear-data-layer'};
const profile:WearSamsungUserProfile={heightCm:170,weightKg:65,age:30,gender:0};
async function hints(){
 const client=createWearClient(bridge,{timeoutMs:8000,cleanupTimeoutMs:4000});
 const watch=createHealthApi({watch:wearDevice(client,{bodyComposition:['samsung.mf-bia']})}).device('watch');
 await watch.start({nodeId:'watch',source,streams:['samsung.mf-bia'],samsungUserProfile:profile,signal});
 const result=await watch.getBodyComposition({signal});
 if(result.status==='ok'){const raw:WearBatch=result.raw;const timestamp:bigint=raw.timestamps[0];const values:Float64Array=raw.channels[0].values;void timestamp;void values;}
 await client.devices({signal});await client.capabilities('watch',{signal});
 const native=await client.start({nodeId:'watch',source,streams:['samsung.spo2'],signal});await native.read({signal});
 const stopped=await native.stop();const discarded:number=stopped.discardedQueuedSamples;void discarded;
 // @ts-expect-error Native gender enum is not a free-form identity string.
 client.start({nodeId:'watch',source,streams:['samsung.bia'],samsungUserProfile:{...profile,gender:'female'}});
 // @ts-expect-error BIA profile has explicit units,not a heightMeters alias.
 const invalid:WearSamsungUserProfile={heightMeters:1.7,weightKg:65,age:30,gender:0};void invalid;
 // @ts-expect-error The definition exposes only explicitly mapped generic getters.
 watch.getEeg();
 await watch.disconnect();
}
void hints;
