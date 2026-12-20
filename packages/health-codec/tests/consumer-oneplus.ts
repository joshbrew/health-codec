import {createHealthApi} from 'health-codec/api';
import {oneplusHealthDevice} from 'health-codec/local/oneplus';
import type {NativeHealthBridge,HealthHistoryPage} from 'health-codec/local/health';
declare const bridge:NativeHealthBridge;
async function hints(){
  const options={provider:'health-connect' as const,bridge,targetUserId:'owner',deviceId:'phone-store',connectionId:'sync',originAppIds:['observed.publisher']};
  const watch=createHealthApi({watch:oneplusHealthDevice({...options,records:{sleep:'sleep',heartRate:'heartRate',hrv:'hrvRmssd',temperature:'skinTemperature'}})}).device('watch');await watch.start({metrics:['sleep','hrvRmssd','skinTemperature']});
  const q={fromTimeMs:0,toTimeMs:1000},sleep=await watch.getSleep(q);if(sleep.status==='ok'){const page:HealthHistoryPage<'sleep'>=sleep.data.sleep;for(const c of page.changes)if(c.type==='upsert'){const stage:number|undefined=c.record.stages[0]?.nativeStage;void stage;}}
  const hrv=await watch.getHrv(q);if(hrv.status==='ok'){const page:HealthHistoryPage<'hrvRmssd'>=hrv.raw;void page;}
  const skin=await watch.getTemperature(q);if(skin.status==='ok')for(const c of skin.raw.changes)if(c.type==='upsert'){const deltas:Float64Array=c.record.deltasCelsius;void deltas;
    // @ts-expect-error Native skin deltas are not a scalar core temperature.
    c.record.value;
  }
  await watch.api.beginChanges('sleep');
  // @ts-expect-error An unconfigured getter is absent.
  watch.getOxygenSaturation(q);
  // @ts-expect-error No raw PPG is inferred from optical sensor marketing.
  watch.getPpg(q);
  // @ts-expect-error Setup cannot broaden observed native types.
  watch.start({metrics:['bodyMass']});
  // @ts-expect-error Selected current OnePlus/OHealth route is Android Health Connect,not Apple HealthKit.
  oneplusHealthDevice({...options,provider:'healthkit',records:{sleep:'sleep'}});
  // @ts-expect-error SDNN is not RMSSD.
  oneplusHealthDevice({...options,records:{hrv:'hrvSdnn'}});
  // @ts-expect-error No implicit/empty mapping.
  oneplusHealthDevice({...options,records:{}});
  // @ts-expect-error No unsupported generic getter mapping.
  oneplusHealthDevice({...options,records:{ppg:'heartRate'}});
  await watch.disconnect();
}
void hints;
