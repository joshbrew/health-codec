import {createHealthApi} from 'health-codec/api';
import {standardBleDevice} from 'health-codec/api/local-sources';
import {standardSensorProfiles,createBodyCompositionProfile,encodeRecordAccessQuery} from 'health-codec/local/standard';
const health=createHealthApi({meter:standardBleDevice({glucose:standardSensorProfiles.glucose}),cgm:standardBleDevice({glucose:standardSensorProfiles.cgm}),power:standardBleDevice({power:standardSensorProfiles.cyclingPower}),scale:standardBleDevice({bodyComposition:createBodyCompositionProfile()})});
void health.device('meter').getGlucose().then(r=>{if(r.status==='ok'){const units:'kg/L'|'mol/L'=r.data.glucose.measurement.unit;const value:number|null|undefined=r.data.glucose.measurement.concentration?.value;void units;void value;
// @ts-expect-error Glucose Measurement is not CGM's multi-record envelope.
r.data.glucose.measurement.records;
}});
void health.device('cgm').getGlucose().then(r=>{if(r.status==='ok'){const unit:'mg/dL'=r.data.glucose.measurement.records[0].unit;void unit;}});
void health.device('power').getPower().then(r=>{if(r.status==='ok'){const tickRate:1024|2048|undefined=r.data.power.measurement.wheel?.ticksPerSecond;void tickRate;}});
void health.device('scale').getBodyComposition().then(r=>{if(r.status==='ok'){const impedance:number|null|undefined=r.data.bodyComposition.measurement.impedance?.value;void impedance;}});
void health.device('meter').api.connection().requestRecords('glucose',{mode:'count',operator:'within',minimum:0,maximum:65535});
// @ts-expect-error Record deletion is not part of the acquisition API.
encodeRecordAccessQuery({mode:'delete'});
