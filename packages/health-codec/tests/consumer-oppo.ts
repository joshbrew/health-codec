import{createHealthApi}from'health-codec/api';
import{oppoHealthDevice}from'health-codec/local/oppo';
import type{NativeHealthBridge,HealthHistoryPage}from'health-codec/local/health';
declare const bridge:NativeHealthBridge;
async function hints(){const options={bridge,targetUserId:'owner',deviceId:'phone-store',connectionId:'sync',originAppIds:['observed.publisher']};
  const android=createHealthApi({watch:oppoHealthDevice({...options,provider:'health-connect',records:{sleep:'sleep',hrv:'hrvRmssd',temperature:'skinTemperature'}})}).device('watch');await android.start({metrics:['sleep','hrvRmssd','skinTemperature']});const q={fromTimeMs:0,toTimeMs:1000},sleep=await android.getSleep(q);if(sleep.status==='ok'){const page:HealthHistoryPage<'sleep'>=sleep.data.sleep;void page;}const skin=await android.getTemperature(q);if(skin.status==='ok')for(const c of skin.raw.changes)if(c.type==='upsert'){const deltas:Float64Array=c.record.deltasCelsius;void deltas;
    // @ts-expect-error Skin deltas are not a scalar body temperature.
    c.record.value;
  }await android.api.beginChanges('sleep');
  const ios=createHealthApi({watch:oppoHealthDevice({...options,provider:'healthkit',records:{steps:'steps',hrv:'hrvSdnn'}})}).device('watch');await ios.start({});const hrv=await ios.getHrv(q);if(hrv.status==='ok'){const page:HealthHistoryPage<'hrvSdnn'>=hrv.raw;void page;}const steps=await ios.getSteps(q);if(steps.status==='ok'){const page:HealthHistoryPage<'steps'>=steps.raw;void page;}
  // @ts-expect-error Apple has no Android beginChanges token handle.
  ios.api.beginChanges('steps');
  // @ts-expect-error An unconfigured getter is absent;no calories write is inferred from the iOS app's calorie reads.
  ios.getActivity(q);
  // @ts-expect-error No raw PPG inference from a vendor sensor list.
  android.getPpg(q);
  // @ts-expect-error SDNN cannot be selected as Android RMSSD.
  oppoHealthDevice({...options,provider:'health-connect',records:{hrv:'hrvSdnn'}});
  // @ts-expect-error Apple skin delta records are not Android SkinTemperatureRecord.
  oppoHealthDevice({...options,provider:'healthkit',records:{temperature:'skinTemperature'}});
  // @ts-expect-error At least one observed mapping is required.
  oppoHealthDevice({...options,provider:'healthkit',records:{}});
  await android.disconnect();await ios.disconnect();}
void hints;
