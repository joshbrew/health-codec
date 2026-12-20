import{createWearClient,samsungRunningDevice,type SamsungRunningSetup,type WearSweatBatch}from'health-codec/local/samsung/running';
import type{WearBridge}from'health-codec/local/wear';import{createHealthApi}from'health-codec/api';
declare const bridge:WearBridge;declare const setup:SamsungRunningSetup;
async function hints(){
 const watch=createHealthApi({watch:samsungRunningDevice(createWearClient(bridge))}).device('watch');await watch.start(setup);
 const begun=await watch.command('beginRunning');if(begun.status==='ok'){const epoch:bigint=begun.data.watchEpochMs;void epoch;}
 await watch.command('feedCadence',{clock:'watch-system-epoch-ms',values:[120.25],timestampsEpochMs:[1000n]});await watch.command('finishRunning');
 const result=await watch.getActivity();if(result.status==='ok'){const raw:WearSweatBatch=result.raw;const unit:'mL'=raw.channels[0].unit;const status:number|undefined=raw.extras[0].STATUS;void unit;void status;}
 for await(const result of watch.stream('activity'))if(result.status==='ok'){const unit:'mL'=result.raw.channels[0].unit;void unit;break;}
 await watch.api.connection().exercise.retry();
 // @ts-expect-error Cadence clock cannot be inferred from a phone timestamp.
 watch.command('feedCadence',{clock:'phone-epoch-ms',values:[120],timestampsEpochMs:[1000n]});
 // @ts-expect-error Exact bigint clock input is required.
 watch.command('feedCadence',{clock:'watch-system-epoch-ms',values:[120],timestampsEpochMs:[1000]});
 // @ts-expect-error Sweat-loss setup requires explicit native measurement profile.
 watch.start({nodeId:'watch',source:setup.source});
 // @ts-expect-error No invented sensor getter outside this profile.
 watch.getEeg();
 await watch.disconnect();
}
void hints;
