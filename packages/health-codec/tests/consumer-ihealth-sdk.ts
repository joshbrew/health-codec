import{connectIHealthSdk,iHealthSdkDevice,type IHealthSdkOptions,type IHealthSdkModel,type IHealthSdkBaseOptions}from'../dist/local/ihealth.js';import{createHealthApi}from'../dist/api/index.js';
function hints(options:IHealthSdkOptions<'PO3'>,model:IHealthSdkModel,base:IHealthSdkBaseOptions){
 const d=createHealthApi({po:iHealthSdkDevice('PO3',options)}).device('po');async function reads(){const p=await d.getPpg();if(p.status==='ok'){const wave:number|readonly number[]|undefined=p.data.ppg.values.ppgWave;const raw:unknown=p.raw.native.pulseWave;void[wave,raw];}const c=await connectIHealthSdk('PO3',options);c.native.getHistoryData(options.deviceId);await c.requestHistory({acknowledgeSdkSideEffects:true});
 // @ts-expect-error PO3 has no documented stopMeasure method
 c.native.stopMeasure('device');}
 const bp=iHealthSdkDevice('BP3L',options);void bp.getBloodPressure;
 // @ts-expect-error cuff pressure waves are not PPG
 void bp.getPpg;
 // @ts-expect-error HS2 requires explicit native unit/user slot
 iHealthSdkDevice('HS2',base);
 const dynamic=iHealthSdkDevice(model,options);
 // @ts-expect-error a dynamic model is a union of actual handles,not every getter at once
 void dynamic.getBloodPressure;
 void reads;
}
void hints;
