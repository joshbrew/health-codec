import test from"node:test";import assert from"node:assert/strict";
import{viatomCheckmeProRecordingName,openViatomCheckmeProLog,createViatomCheckmePro,openViatomCheckmeProRecording,viatomCheckmeProRecordingDevice,viatomCheckmeProSleepDevice}from"../dist/local/viatom.js";
import{createHealthApi}from"../dist/api/index.js";
import{proLog,proOptions,proKinds}from"./fixtures/viatom-checkme-pro.mjs";import{nativePro}from"./fixtures/viatom-checkme-pro-native.mjs";import{proRecording,proSleep,proRecordingOptions,proSleepOptions}from"./fixtures/viatom-checkme-pro-recordings.mjs";
const civil=(year=2024,month=2,day=29,hour=23,minute=59,second=59)=>({year,month,day,hour,minute,second}),code=c=>e=>e.code===c;

test("Pro native names preserve decimal unpadded year and pad only five two-digit fields",()=>{
 for(const[calendar,expected]of[[civil(),"20240229235959"],[civil(1,1,1,0,0,0),"10101000000"],[civil(99,12,31,9,8,7),"991231090807"],[civil(9999,12,31,23,59,59),"99991231235959"]])assert.equal(viatomCheckmeProRecordingName(calendar),expected);
 assert.equal(viatomCheckmeProRecordingName({...civil(),valid:false}),"20240229235959");assert.equal("timestamp"in civil(),false);
});
test("Pro helper rejects invalid civil fields rather than normalizing names or trusting a valid flag",()=>{
 for(const patch of[{year:0},{year:10000},{year:2023},{year:1900},{month:0},{month:13},{month:4,day:31},{day:0},{day:32},{hour:-1},{hour:24},{minute:60},{second:60},{year:NaN},{day:1.5},{second:"1"}])assert.throws(()=>viatomCheckmeProRecordingName({...civil(),...patch,valid:true}),code("input"));
 for(const value of[null,undefined,42,{},"20240229235959"])assert.throws(()=>viatomCheckmeProRecordingName(value),code("input"));for(const y of[4,400,1600,2000,2400])assert.equal(viatomCheckmeProRecordingName(civil(y)).startsWith(String(y)),true);
});
test("Pro ECG,daily-check and sleep rows expose one canonical selected filename or null",()=>{
 for(const kind of["ecg","daily-check","sleep"]){const r=openViatomCheckmeProLog(proLog(kind),proOptions(kind)),b=r.readBlock(),[a,bad,duplicate]=b.records;assert.equal(a.recordingName,"20240229235959");assert.equal(bad.calendar.valid,false);assert.equal(bad.recordingName,null);assert.equal(duplicate.recordingName,a.recordingName);assert.equal(bad.calendar.year,2023);assert.equal(bad.raw[0],231);assert.equal("recordName"in a,false);assert.equal("timestamp"in a,false);r.close();}
});
test("Pro unrelated summaries/users do not claim a downloadable recording name",()=>{
 for(const kind of proKinds.filter(k=>!["ecg","daily-check","sleep"].includes(k))){const r=openViatomCheckmeProLog(proLog(kind),proOptions(kind));for(const row of r.readBlock().records)assert.equal("recordingName"in row,false);r.close();}
});
test("Pro name derivation is independent of device-user and app-user IDs",()=>{
 for(const deviceUserId of[0,7,255]){const r=openViatomCheckmeProLog(proLog("daily-check"),proOptions("daily-check",deviceUserId));assert.equal(r.metadata().selection.deviceUserId,deviceUserId);assert.equal(r.readBlock(1).records[0].recordingName,"20240229235959");r.close();}
});
test("Pro formatting/list calendars perform no Date or Intl work",()=>{
 const OriginalDate=globalThis.Date,OriginalIntl=globalThis.Intl;try{globalThis.Date=class{constructor(){throw Error("Unexpected Date allocation");}};globalThis.Intl=undefined;
  assert.equal(viatomCheckmeProRecordingName(civil()),"20240229235959");const r=openViatomCheckmeProLog(proLog("ecg"),proOptions("ecg"));assert.deepEqual(r.readBlock().records.map(r=>r.calendar.valid),[true,false,true]);r.close();
 }finally{globalThis.Date=OriginalDate;globalThis.Intl=OriginalIntl;}
});
test("Pro native readLog filename connects directly to the selected recording file",async()=>{
 const name="20240229235959",f=nativePro({files:{"ecg.dat":proLog("ecg"),[name]:proRecording()}}),c=createViatomCheckmePro(f.options);await c.ready;const log=await c.readLog({kind:"ecg"}),index=openViatomCheckmeProLog(log.bytes,proOptions("ecg")),row=index.readBlock(1).records[0];assert.equal(row.recordingName,name);
 const file=await c.readFile(row.recordingName),r=openViatomCheckmeProRecording(file.bytes,proRecordingOptions);assert.equal(r.metadata().samples,7);assert.equal(r.readBlock().data.values[0],-32768);assert.equal((await c.close()).fileReadClosed,true);r.close();index.close();
});
for(const kind of["ecg","sleep"])test(`Pro ${kind} list name starts compact common native acquisition without a timestamp conversion`,async()=>{
 const index=openViatomCheckmeProLog(proLog(kind),proOptions(kind)),row=index.readBlock(1).records[0],name=row.recordingName,f=nativePro({files:{[name]:kind==="ecg"?proRecording():proSleep()}}),{source,...native}=f.options;
 const definition=kind==="ecg"?viatomCheckmeProRecordingDevice({ecg:true,profile:true},{...proRecordingOptions,source,native:{...native,fileName:name}}):viatomCheckmeProSleepDevice({sleep:true,profile:true},{...proSleepOptions,source,native:{...native,fileName:name}}),d=createHealthApi({d:definition}).device("d");
 await d.start();assert.equal(d.api.connection().acquisition().download.name,name);assert.equal(f.link.closed,true);if(kind==="ecg")assert.equal((await d.getEcg()).data.ecg.values[0],-32768);else assert.equal((await d.getSleep()).data.sleep.pointIntervalSeconds,2);await d.disconnect();index.close();
});
test("Pro invalid raw calendar remains readable but cannot be formatted for native lookup",()=>{
 const b=proLog("ecg",1);new DataView(b.buffer).setUint16(0,65535,true);b[2]=255;const r=openViatomCheckmeProLog(b,proOptions("ecg")),row=r.readBlock(1).records[0];assert.equal(row.calendar.year,65535);assert.equal(row.calendar.month,255);assert.equal(row.recordingName,null);assert.throws(()=>viatomCheckmeProRecordingName(row.calendar),code("input"));assert.deepEqual(r.bytes(),b);r.close();
});
