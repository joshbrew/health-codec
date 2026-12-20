import {createHealthApi} from 'health-codec/api';
import {createHonorClient,honorDevice,honorSampleRecords,honorStatisticRecords,type HonorContextFactory,type HonorGlucose,type HonorWeight,type HonorTemperature} from 'health-codec/cloud/honor';
declare const context:HonorContextFactory;
async function hints(){
  const client=createHonorClient(context,{appId:'host-app',secretId:'host-only'}),watch=createHealthApi({watch:honorDevice(client)}).device('watch');await watch.start();const q={fromMs:1,toMs:2,field:'hostObservedNativeCollection'};
  const weight=await watch.getWeight(q);if(weight.status==='ok'){const row:HonorWeight|undefined=weight.data.weight?.[0];const kg:number|null|undefined=row?.detail?.weightKilo;void kg;const rawCode:'200'=weight.raw.data.code;void rawCode;}
  const glucose=await watch.getGlucose(q);if(glucose.status==='ok'){const row:HonorGlucose|undefined=glucose.data.glucose?.[0];const ms:number|string|null|undefined=row?.detail?.measureTime;void ms;}
  const temperature=await watch.getTemperature(q);if(temperature.status==='ok'){const row:HonorTemperature|undefined=temperature.data.temperature?.[0];const unitCode:number|null|undefined=row?.detail?.temperatureType;void unitCode;}
  const native=await client.statisticRecords('CALORIES',q);const kcal:number|null|undefined=native.data?.[0]?.calorieExcise;void kcal;
  const raw=await client.sampleSets({fromMs:q.fromMs,toMs:q.toMs,dataTypes:['HEIGHT']});const rows=honorSampleRecords('HEIGHT',raw,q.field);const cm:number|null|undefined=rows?.[0]?.detail?.height;void cm;
  const statistic=await client.statistics({fromMs:1,toMs:2,dataTypes:['HEART_RATE']});const hr=honorStatisticRecords('HEART_RATE',statistic,q.field);const bpm:number|null|undefined=hr?.[0]?.restingAveValue;void bpm;
  // @ts-expect-error Native collection must be supplied from an actual observed response;no guessed field default.
  watch.getWeight({fromMs:1,toMs:2});
  // @ts-expect-error Weight does not use the documented glucose measureValue field as a number.
  if(weight.status==='ok'){const wrong:number=weight.data.weight?.[0]?.detail?.measureValue;void wrong;}
  // @ts-expect-error No native PPG selector is documented.
  client.sampleRecords('PPG',q);
  await watch.disconnect();
}
void hints;
