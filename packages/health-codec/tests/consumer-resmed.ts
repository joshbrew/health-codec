import {createHealthApi} from '../dist/api/index.js';
import {resmedEdfDevice,resmedEdfProfiles,createResmedCard} from '../dist/files/resmed.js';
declare const bytes:Uint8Array;
const source={targetUserId:'u',connectionId:'file-1',deviceId:'selected-pap',transport:'file'};
const flow=createHealthApi({pap:resmedEdfDevice('BRP',[
  {role:'flow',signalIndex:0,label:'Flow.40ms'},
  {role:'maskPressure',signalIndex:1,label:'Press.40ms'},
],{source,open:()=>({input:bytes})})}).device('pap');
await flow.start({});
const r=await flow.getRespiration();
if(r.status==='ok') {
  const digital:Int16Array|Int32Array=r.data.respiration.channels[0].digital;
  const physical:Float64Array|undefined=r.data.respiration.channels[0].physical;
  const nativeUnit:string=r.data.respiration.channels[0].signal.unit;
  const nativeDate:string=r.raw.header.startDate;
  void [digital,physical,nativeUnit,nativeDate];
}
await flow.getPressure();
// @ts-expect-error PAP usage is not a sleep measurement.
flow.getSleep();
// @ts-expect-error BRP does not imply oximetry.
flow.getOxygenSaturation();
const oxygen=createHealthApi({o:resmedEdfDevice('SAD',[
  {role:'oxygenSaturation',signalIndex:1,label:'SpO2.1s'},
],{source,open:()=>({input:bytes})})}).device('o');
await oxygen.getOxygenSaturation();
// @ts-expect-error Pulse was not selected,so no heart-rate getter.
oxygen.getHeartRate();
const events=createHealthApi({e:resmedEdfDevice('EVE',[],{source,open:()=>({input:bytes})})}).device('e');
const annotations=await events.getEvents();
if(annotations.status==='ok') {
  const nativeDuration:number|undefined=annotations.data.events.raw[0].annotation.durationSeconds;
  const code:string|number=annotations.data.events.data.events[0].code.value;
  void [nativeDuration,code];
}
const header=events.api.connection().metadata();
const native:string=header.patient;
// @ts-expect-error Exact label belongs to a different file family/role.
resmedEdfDevice('BRP',[{role:'flow',signalIndex:0,label:'SpO2'}],{source,open:()=>({input:bytes})});
// @ts-expect-error Annotation-only profile has no numeric selections.
resmedEdfDevice('EVE',[{role:'flow',signalIndex:0,label:'Flow'}],{source,open:()=>({input:bytes})});
// @ts-expect-error Unimplemented summary/settings interpretation is not an EDF profile.
resmedEdfDevice('STR',[],{source,open:()=>({input:bytes})});
// @ts-expect-error One canonical native tools property.
flow.specific;
const metric:'respiration'=resmedEdfProfiles.BRP.flow.metric;
void [native,metric];
const card=createResmedCard([{path:'DATALOG/20261001_000000_BRP.edf',size:bytes.length,open:()=>({input:bytes})}],{source});
const evidence=await card.inspectGroup(card.groups[0].id);
const association:'filename-group-with-independent-header-evidence'=evidence.association;
const inspectedHeader=await card.inspect(card.inventory[0].path);
const forced:boolean=inspectedHeader.close.forced;
const indexed=createHealthApi({p:card.device(card.inventory[0].path,'BRP',[{role:'flow',signalIndex:0,label:'Flow'}])}).device('p');
await indexed.start(undefined);await indexed.getRespiration();
// @ts-expect-error No pressure channel was selected.
indexed.getPressure();
// @ts-expect-error Raw Identification bytes are not decoded by a numeric EDF profile.
card.device('Identification.json','identification-json',[]);
void [association,forced];
