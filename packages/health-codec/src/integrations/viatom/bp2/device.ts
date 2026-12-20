import{pullDevice,type PullRoute}from"../../../api/pull.js";
import type{HealthEventBatch}from"../../../api/types.js";
import{ViatomError}from"../types.js";
import{createViatomBp2,snapshotBp2Native}from"./native.js";
import type{ViatomBp2NativeOptions,ViatomBp2Connection,ViatomBp2Reading,ViatomBp2Metadata}from"./native-types.js";
import type{ViatomBp2Wave,ViatomBp2Parameter}from"./types.js";
export interface ViatomBp2Mapping{readonly ecg?:true;readonly heartRate?:true;readonly bloodPressure?:true;readonly events?:true;readonly profile?:true;}
type Keys<M>={[K in keyof M]-?:undefined extends M[K]?never:K}[keyof M];
export interface ViatomBp2HeartRate{
  readonly values:Uint16Array;
  readonly unit:"bpm";
  readonly origin:"ecg"|"pulse";
  /** No undocumented zero/FFFF invalid mask or HRV interval is invented. */
  readonly validity:"not-specified";
  readonly clockBasis:"host-receipt";
}
export type ViatomBp2BloodPressure=Extract<ViatomBp2Parameter,{kind:"bp-result"}>;
type Reading=ViatomBp2Reading|{kind:"bp2-profile";profile:ViatomBp2Metadata};
type Data<K>=K extends"ecg"?ViatomBp2Wave:K extends"heartRate"?ViatomBp2HeartRate:K extends"bloodPressure"?ViatomBp2BloodPressure:K extends"events"?HealthEventBatch<ViatomBp2Reading>:ViatomBp2Metadata;
type Routes<M>={readonly[K in Keys<M>]:PullRoute<ViatomBp2Connection,Reading>&{select(r:Reading):Data<K>|undefined}};
/** Selected familiar getters plus full native .api.connection(). All live getters consume one shared exclusive demand cursor.
 * BP getter yields type1 result only;ECG getter yields nonempty type2/3 waveform only. Profile consumes no command.
 */
export function viatomBp2Device<const M extends ViatomBp2Mapping>(mapping:M&Record<Exclude<keyof M,keyof ViatomBp2Mapping>,never>,input:Omit<ViatomBp2NativeOptions,"signal">){
  if(!mapping||!Object.keys(mapping).length||Object.entries(mapping).some(([k,v])=>!["ecg","heartRate","bloodPressure","events","profile"].includes(k)||v!==true))throw new ViatomError("input");
  const o=snapshotBp2Native(input);
  const routes=Object.fromEntries(Object.keys(mapping).map(k=>[k,{
    read:async(c:ViatomBp2Connection):Promise<Reading>=>k==="profile"?{kind:"bp2-profile",profile:c.metadata()}:c.read(),
    select:(r:Reading):unknown=>{
      if(r.kind==="bp2-profile")return k==="profile"?r.profile:undefined;
      const p=r.data.parameter;
      if(k==="ecg")return(p.kind==="ecg-measuring"||p.kind==="ecg-result")&&r.data.wave.sampleCount?r.data.wave:undefined;
      if(k==="bloodPressure")return p.kind==="bp-result"?p:undefined;
      if(k==="heartRate"){
        if(p.kind==="opaque")return;
        const ecg=p.kind==="ecg-measuring"||p.kind==="ecg-result";
        return{values:Uint16Array.of(ecg?p.heartRate:p.pulseRate),unit:"bpm",origin:ecg?"ecg":"pulse",validity:"not-specified",clockBasis:"host-receipt"};
      }
      if(k==="events")return{data:{events:[{clock:r.clock,code:{system:"viatom/bp2-parameter",value:p.type},channel:p.kind}]},raw:[r]};
    },
  }]))as Routes<M>;
  return pullDevice<Record<string,never>,ViatomBp2Connection,Reading,Routes<M>>({id:"viatom:bp2-sdk139-rt",transport:o.source.transport,routes,connect:(_input,signal)=>createViatomBp2({...o,signal})});
}
