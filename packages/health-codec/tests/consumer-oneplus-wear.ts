import {createHealthApi,consumeHealthStream} from 'health-codec/api';
import {createWearClient,type WearBridge,type WearBatch} from 'health-codec/local/wear';
import {wearDevice} from 'health-codec/local/wear/device';
declare const bridge:WearBridge;
async function hints(){
  const native=createWearClient(bridge),nodes=await native.devices(),nodeId=nodes[0].id,capabilities=await native.capabilities(nodeId);void capabilities;
  const live=createHealthApi({live:wearDevice(native,{accelerometer:['android.accelerometer']})}).device('live');
  await live.start({nodeId,streams:['android.accelerometer'],source:{targetUserId:'owner',deviceId:nodeId,connectionId:'live',transport:'wear-data-layer'},androidPeriodUs:20000});
  await consumeHealthStream(live.stream('accelerometer',{}),async result=>{if(result.status==='ok'){const batch:WearBatch=result.data.accelerometer;const tick:bigint|undefined=batch.timestamps[0];void tick;await Promise.resolve();}return false;});
  const connection=live.api.connection();const batch=await connection?.read();void batch;await live.disconnect();
}
void hints;
