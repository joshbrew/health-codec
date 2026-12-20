import {createHealthConnect,type NativeHealthBridge,type NativeHealthRecord,type HealthRecord,type NutritionNutrient} from 'health-codec/local/health';
import {createHealthApi} from 'health-codec/api';
import {nativeHealthDevice} from 'health-codec/api/sources';
declare const bridge:NativeHealthBridge;
declare const record:HealthRecord;
declare const native:NativeHealthRecord;
if(record.kind==='nutrition'){const name:NutritionNutrient=record.nutrients[0].name;const unit:'g'|'kcal'=record.nutrients[0].unit;void name;void unit;}
if(record.kind==='blood-pressure'){const paired:number=record.diastolic;void paired;}
if(record.kind==='exercise'){const state:'available'|'absent'|'consent-required'|'not-requested'=record.routeState;const altitude:number|undefined=record.route?.[0].altitudeMeters;void state;void altitude;}
if(native.kind==='series'){const values:readonly number[]=native.values;void values;}
const device=createHealthApi({phone:nativeHealthDevice(createHealthConnect({bridge,targetUserId:'owner',connectionId:'session',deviceId:'phone'}))}).device('phone');
void device.setup({metrics:['nutrition','bloodPressure','power','exercise']});
void device.getNutrition({fromTimeMs:0,toTimeMs:1,record:'nutrition'});
void device.getBodyComposition({fromTimeMs:0,toTimeMs:1,record:'bodyFat'});
// @ts-expect-error unknown native record identifier
void device.setup({metrics:['inventedSDKType']});
// @ts-expect-error diet has an explicit known record selector
void device.getNutrition({fromTimeMs:0,toTimeMs:1,record:'bodyMass'});
// @ts-expect-error composite shape requires paired diastolic
const incomplete:NativeHealthRecord={kind:'blood-pressure',metric:'bloodPressure',id:'r',nativeType:'native',origin:{appId:'a'},startTimeMs:0,endTimeMs:0,unit:'mmHg',systolic:120};
void incomplete;
