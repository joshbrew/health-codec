import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHealthApi} from '../dist/api/index.js';
import {resmedEdfDevice,resmedEdfProfiles} from '../dist/files/resmed.js';
import {binaryFile} from '../dist/files/binary.js';
const source={targetUserId:'synthetic-owner',connectionId:'synthetic-file',deviceId:'host-selected-pap',transport:'file'};
const fixture=(plus=false)=>new Uint8Array(readFileSync(new URL('./fixtures/'+(plus?'reference-plus.edf':'reference.edf'),import.meta.url)));
// Explicit synthetic relabeling of independently tested EDF vectors;not captured ResMed files.
function numeric(labels,units=['L/s','cmH2O']) {
 const b=fixture(),encoder=new TextEncoder();
 const put=(at,width,s)=>{b.fill(32,at,at+width);b.set(encoder.encode(s),at)};
 labels.forEach((s,i)=>put(256+16*i,16,s));units.forEach((s,i)=>put(256+2*96+8*i,8,s));return b;
}
function device(kind,channels,input,extra={}) {
 let closes=0,opens=0;
 const d=createHealthApi({pap:resmedEdfDevice(kind,channels,{source,open:()=>{opens++;return {input,close:()=>{closes++}}},...extra})}).device('pap');
 return {d,counts:()=>({closes,opens})};
}
test('selected profile definitions are frozen and do not include settings/cloud/device controls',()=>{
 assert.deepEqual(Object.keys(resmedEdfProfiles),['BRP','TCV','PLD','SAD','SA2','EVE','CSL']);
 assert.ok(Object.isFrozen(resmedEdfProfiles.BRP.flow.labels));assert.equal(resmedEdfProfiles.PLD.nativePressure.metric,'pressure');
});
test('BRP native counts,raw fields and actual unequal EDF rates remain authoritative over label suffixes',async()=>{
 const {d,counts}=device('BRP',[{role:'flow',signalIndex:0,label:'Flow.40ms'},{role:'maskPressure',signalIndex:1,label:'Press.40ms'}],numeric(['Flow.40ms','Press.40ms']));
 assert.deepEqual(counts(),{closes:0,opens:0});await d.start({});
 try {
 const r=await d.getRespiration();assert.equal(r.status,'ok');assert.deepEqual([...r.data.respiration.channels[0].digital],[-32768,-1,0,32767]);
 assert.equal(r.data.respiration.channels[0].signal.unit,'L/s');assert.equal(r.data.respiration.channels[0].signal.sampleRateHz,4);assert.equal(r.data.respiration.channels[0].physical[0],-100);
 assert.strictEqual(r.data.respiration.channels[0].raw,r.raw.record.signals[0].raw);assert.equal(r.raw.header.startDate,'01.10.26');
 const p=await d.getPressure();assert.equal(p.data.pressure.channels[0].signal.sampleRateHz,1);assert.equal(p.data.pressure.channels[0].signal.unit,'cmH2O');assert.equal(p.raw.record.index,1);assert.equal(p.data.pressure.done,true);
 assert.equal((await d.getSleep()).status,'unsupported');
 }finally{await d.disconnect()}assert.deepEqual(counts(),{closes:1,opens:1});
});
test('PLD respiratory families stay separate native channels without mode or unit conversion',async()=>{
 const {d}=device('PLD',[{role:'respiratoryRate',signalIndex:0,label:'RespRate.2s'},{role:'tidalVolume',signalIndex:1,label:'TidVol.2s'}],numeric(['RespRate.2s','TidVol.2s'],['bpm','L']));
 await d.start({});try {const r=await d.getRespiration();assert.deepEqual(r.data.respiration.channels.map(c=>c.signal.unit),['bpm','L']);assert.equal(r.data.respiration.channels[0].signal.prefilter,'HP:0.1Hz');assert.equal(r.raw.header.signals.length,2);}finally{await d.disconnect()}
});
test('SAD exposes only selected pulse/oxygen and does not normalize unusual native counts',async()=>{
 const {d}=device('SAD',[{role:'pulse',signalIndex:0,label:'Pulse.1s'},{role:'oxygenSaturation',signalIndex:1,label:'SpO2.1s'}],numeric(['Pulse.1s','SpO2.1s'],['bpm','%']));
 await d.start({});try {const p=await d.getHeartRate();assert.equal(p.data.heartRate.channels[0].digital[0],-32768);const o=await d.getOxygenSaturation();assert.equal(o.data.oxygenSaturation.channels[0].signal.unit,'%');assert.equal((await d.getPpg()).status,'unsupported');}finally{await d.disconnect()}
});
for(const kind of ['EVE','CSL'])test(kind+' preserves native annotation text,duration and discontinuities without clinical classification',async()=>{
 const {d}=device(kind,[],fixture(true));await d.start({});try {const e=await d.getEvents();assert.equal(e.status,'ok');assert.equal(e.data.events.data.events[0].code.system,'EDF-TAL-text');assert.equal(e.data.events.raw[1].annotation.durationSeconds,1.5);assert.equal(e.raw.record.onsetSeconds,0.125);assert.equal(e.raw.record.signals[1].annotations[1].durationSeconds,1.5);assert.equal(e.raw.header.continuity,'discontinuous');}finally{await d.disconnect()}
});
test('cross-family/malformed/duplicate selections fail before opening anything',()=>{
 const options={source,open:()=>{throw Error('must not open')}};
 for(const [kind,channels] of [['STR',[]],['BRP',[]],['EVE',[{role:'flow',label:'Flow',signalIndex:0}]],['BRP',[{role:'pulse',label:'Pulse',signalIndex:0}]],['BRP',[{role:'flow',label:'FLOW',signalIndex:0}]],['BRP',[{role:'flow',label:'Flow',signalIndex:0},{role:'maskPressure',label:'Mask Pres',signalIndex:0}]],['BRP',[{role:'flow',label:'Flow',signalIndex:0},{role:'flow',label:'Flow',signalIndex:1}]],['BRP',[{role:'__proto__',label:'Flow',signalIndex:0}]]])assert.throws(()=>resmedEdfDevice(kind,channels,options));
});
test('exact native label mismatch closes the opened input and yields no reading',async()=>{
 const {d,counts}=device('BRP',[{role:'flow',signalIndex:0,label:'Flow'}],numeric(['Flow.40ms','Press.40ms']));await assert.rejects(d.start({}));assert.equal(counts().closes,1);
});
test('selection mutation after registration cannot retarget the header pin',async()=>{
 const channels=[{role:'flow',signalIndex:0,label:'Flow'}],{d}=device('BRP',channels,numeric(['Flow','Mask Pres']));channels[0].signalIndex=1;channels[0].label='bad';
 await d.start({});try {assert.equal((await d.getRespiration()).data.respiration.channels[0].signal.index,0)}finally{await d.disconnect()}
});
test('file reads remain demand-driven and stop after the checked finite range',async()=>{
 const file=binaryFile(numeric(['Flow','Mask Pres'])),calls=[];
 const {d}=device('BRP',[{role:'flow',signalIndex:0,label:'Flow'}],{size:file.size,read:(at,n,s)=>{calls.push([at,n]);return file.read(at,n,s)}});
 await d.start({});try {
 const before=calls.length,stream=d.stream('respiration');assert.equal(calls.length,before);const first=await stream.next();assert.equal(first.value.raw.record.index,0);
 const held=calls.length;await new Promise(r=>setTimeout(r,5));assert.equal(calls.length,held);await stream.next();assert.equal((await stream.next()).done,true);
 }finally{await d.disconnect()}
});
test('native .api retains all unselected channels while common data includes only the requested family',async()=>{
 const {d}=device('BRP',[{role:'flow',signalIndex:0,label:'Flow'}],numeric(['Flow','Unknown']));await d.start({});try {
 assert.equal(d.api.connection().metadata().signals[1].label,'Unknown');const r=await d.getRespiration();assert.equal(r.data.respiration.channels.length,1);assert.equal(r.raw.record.signals.length,2);
 }finally{await d.disconnect()}
});
