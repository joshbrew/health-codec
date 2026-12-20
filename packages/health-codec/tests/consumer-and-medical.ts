import{andMedicalDevice,connectAndMedical,type AndMedicalModel,type AndMedicalOptions}from'../dist/local/and-medical.js';
import{createHealthApi}from'../dist/api/index.js';
function hints(model:AndMedicalModel,options:AndMedicalOptions<'ua-651ble'>){
 const bp=createHealthApi({bp:andMedicalDevice('ua-651ble')}).device('bp');
 async function read(){const r=await bp.getBloodPressure();if(r.status==='ok'){const pressure:number|null=r.data.bloodPressure.systolic.value;const bytes:Uint8Array=r.raw.measurement.rawBytes;void[pressure,bytes];}const c=await connectAndMedical('ua-651ble',options);const feature:'blood-pressure'=c.feature.kind;void feature;}
 const scale=andMedicalDevice('uc-352ble');void scale.getWeight;
 // @ts-expect-error scale is not a blood pressure monitor
 void scale.getBloodPressure;
 const temp=createHealthApi({t:andMedicalDevice('ut-201ble-a')}).device('t');void temp.getTemperature;
 const f:undefined=temp.api.connection().feature;void f;
 // @ts-expect-error thermometer definition has no weight getter;coordinator calls may report unsupported
 void andMedicalDevice('ut-201ble-a').getWeight;
 const dynamic=andMedicalDevice(model);
 // @ts-expect-error an unknown model cannot promise every model's getter
 void dynamic.getBloodPressure;
 // @ts-expect-error Plus variants require separate documented model contracts
 andMedicalDevice('ua-651ble-plus');void read;
}
void hints;
