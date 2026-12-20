import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createResmedCard} from '../dist/files/resmed.js';
import {createHealthApi} from '../dist/api/index.js';
import {connectEdf} from '../dist/files/edf-device.js';
const source={targetUserId:'owner',deviceId:'host-selected-card',connectionId:'card-import',transport:'file'};
const brp='DATALOG/20261001/20261001_000000_BRP.edf',pld='DATALOG/20261001/20261001_000000_PLD.edf';
const tick=()=>new Promise(r=>setTimeout(r,0));
function bytes(label='Flow',date='01.10.26') {
 const b=new Uint8Array(readFileSync(new URL('./fixtures/reference.edf',import.meta.url))),encoder=new TextEncoder();
 for(const [at,n,value] of [[168,8,date],[176,8,'00.00.00'],[256,16,label]]){b.fill(32,at,at+n);b.set(encoder.encode(value),at)}return b;
}
function entry(path=brp,input=bytes(),extra={}) {
 let opens=0,closes=0;
 const file={path,size:input.byteLength,open:async()=>{opens++;return {input,close:async()=>{closes++}}},...extra};
 return {file,counts:()=>({opens,closes})};
}
const options=(extra={})=>({source,...extra});
test('metadata index is lazy,deterministic and keeps unknown,empty and checksum entries visible',()=>{
 const a=entry(),b=entry(pld),crc=entry(brp.slice(0,-3)+'crc',new Uint8Array([1])),empty=entry('DATALOG/20261001/20261001_000000_SAD.edf',new Uint8Array()),other=entry('notes.txt',new Uint8Array([1]));
 const card=createResmedCard([other.file,b.file,empty.file,crc.file,a.file],options());
 assert.equal(card.inventory.length,5);assert.equal(card.groups.length,1);assert.equal(card.groups[0].files.length,4);assert.equal(card.inventory.find(f=>f.kind==='unknown').path,'notes.txt');assert.equal(card.inventory.find(f=>f.kind==='SAD').availability,'empty');
 assert.equal(card.groups[0].association,'same-folder-and-filename-stamp-only');assert.deepEqual(a.counts(),{opens:0,closes:0});assert.deepEqual(b.counts(),{opens:0,closes:0});
 assert.ok(Object.isFrozen(card.groups[0].files));assert.ok(Object.isFrozen(card.inventory[0]));
});
test('explicit browser root prefix is stripped once;outer folders are not guessed',()=>{
 const e=entry('SDCARD/'+brp);assert.equal(createResmedCard([e.file],options({rootPrefix:'SDCARD'})).inventory[0].kind,'BRP');
 assert.equal(createResmedCard([e.file],options()).inventory[0].kind,'unknown');assert.throws(()=>createResmedCard([e.file],options({rootPrefix:'other'})));
});
test('unsafe,ambiguous and over-budget metadata fails without opening a file',()=>{
 for(const p of ['../a.edf','/a.edf','C:/a.edf','DATALOG\\a.edf','DATALOG//a.edf','DATALOG/./a.edf','DATALOG/a.','a\0b','a\uD800'])assert.throws(()=>createResmedCard([entry(p).file],options()));
 const a=entry();assert.throws(()=>createResmedCard([a.file,{...a.file,path:brp.toLowerCase()}],options()));
 assert.throws(()=>createResmedCard([a.file],options({maxTotalBytes:1})));assert.throws(()=>createResmedCard([a.file],options({maxFileBytes:1})));assert.throws(()=>createResmedCard([a.file,a.file],options({maxFiles:1})));assert.throws(()=>createResmedCard([{...a.file,size:NaN}],options()));
 assert.deepEqual(a.counts(),{opens:0,closes:0});
});
test('filename Gregorian calendar is arithmetic and leaves folder/noon/day association untouched',()=>{
 const p='DATALOG/20260228/20260301_001500_BRP.edf',card=createResmedCard([entry(p).file],options());
 assert.equal(card.inventory[0].folderDate,'2026-02-28');assert.equal(card.inventory[0].filenameStart.date,'2026-03-01');assert.equal(card.inventory[0].filenameStart.time,'00:15:00');
 for(const stamp of ['19000229_000000','20260230_000000','20261001_240000','00000101_000000'])assert.throws(()=>createResmedCard([entry('DATALOG/'+stamp+'_BRP.edf').file],options()));
 assert.equal(createResmedCard([entry('DATALOG/20000229_235959_BRP.edf').file],options()).groups.length,1);
});
test('same timestamp in distinct folders is not silently merged into a session',()=>{
 const a=entry('DATALOG/20261001_000000_BRP.edf'),b=entry();const card=createResmedCard([a.file,b.file],options());assert.equal(card.groups.length,2);
});
test('header inspection reads only requested ranges and compares printed calendars without UTC',async()=>{
 const input=bytes(),ranges=[],slice=input.slice.bind(input);input.slice=(at,to)=>{ranges.push([at,to]);return slice(at,to)};
 const a=entry(brp,input),card=createResmedCard([a.file],options());const result=await card.inspect(brp);
 assert.equal(result.filenameHeaderCalendar,'same-printed-fields');assert.equal(result.nominalRecordedSeconds,2);assert.deepEqual(ranges,[[0,256],[256,768]]);assert.equal(result.close.forced,false);
 assert.equal(result.header.signals[0].label,'Flow');assert.deepEqual(a.counts(),{opens:1,closes:1});
});
test('group headers are inspected sequentially;different dates remain evidence rather than a repaired timeline',async()=>{
 const a=entry(),b=entry(pld,bytes('RR','02.10.26')),card=createResmedCard([b.file,a.file],options());const r=await card.inspectGroup(card.groups[0].id);
 assert.equal(r.complete,true);assert.deepEqual(r.files.map(f=>f.filenameHeaderCalendar),['same-printed-fields','different-printed-fields']);assert.equal(r.association,'filename-group-with-independent-header-evidence');assert.equal(r.files[1].header.startDate,'02.10.26');
});
test('header budget rejects a large header before samples and still closes the owned file',async()=>{
 const a=entry(),card=createResmedCard([a.file],options());await assert.rejects(card.inspect(brp,{maxHeaderBytes:512}));assert.equal(a.counts().closes,1);
});
test('declared size is pinned to the actual handle;failed opening does not poison a clean retry',async()=>{
 const a=entry(),card=createResmedCard([{...a.file,size:a.file.size+1}],options());await assert.rejects(card.inspect(brp));assert.equal(a.counts().closes,1);
 const retry=createResmedCard([a.file],options());assert.equal((await retry.inspect(brp)).close.forced,false);
});
test('source metadata and opener are snapshotted when indexing',async()=>{
 const a=entry(),s={...source},card=createResmedCard([a.file],{source:s});a.file.path='other';a.file.open=()=>{throw Error('changed')};s.targetUserId='other';
 assert.equal(card.source.targetUserId,'owner');assert.equal((await card.inspect(brp)).header.signals[0].label,'Flow');
});
test('the same indexed file cannot be opened concurrently or closed by another reader',async()=>{
 let resolve,opens=0,closes=0;const input=bytes(),card=createResmedCard([{path:brp,size:input.length,open:()=>{opens++;return new Promise(r=>resolve=r)}}],options());
 const first=card.inspect(brp);await tick();await assert.rejects(card.inspect(brp));assert.equal(opens,1);assert.equal(closes,0);resolve({input,close:()=>{closes++}});await first;assert.equal(closes,1);
});
test('late opening after deadline is cleaned on arrival and remains leased until then',async()=>{
 let resolve,closes=0;const input=bytes(),card=createResmedCard([{path:brp,size:input.length,open:()=>new Promise(r=>resolve=r)}],options());
 await assert.rejects(card.inspect(brp,{timeoutMs:5,closeTimeoutMs:5}));await assert.rejects(card.inspect(brp));resolve({input,close:()=>{closes++}});await tick();await tick();assert.equal(closes,1);
});
test('native forced cleanup quarantines the file and stops a group before opening its next file',async()=>{
 let opens=0;const a=entry(brp,bytes(),{open:()=>{opens++;return {input:bytes(),close:()=>({forced:true})}}}),b=entry(pld),card=createResmedCard([a.file,b.file],options());
 const r=await card.inspectGroup(card.groups[0].id);assert.equal(r.complete,false);assert.equal(r.files[0].close.forced,true);assert.equal(b.counts().opens,0);await assert.rejects(card.inspect(brp));assert.equal(opens,1);
});
test('pre-abort and unsupported files never invoke their openers',async()=>{
 const a=entry(),id=entry('Identification.json'),card=createResmedCard([a.file,id.file],options());await assert.rejects(card.inspect(brp,{signal:AbortSignal.abort()}));await assert.rejects(card.inspect('Identification.json'));assert.equal(a.counts().opens,0);assert.equal(id.counts().opens,0);
});
test('empty/checksum-only groups do not claim completed header evidence',async()=>{
 const e=entry(brp,new Uint8Array()),c=entry(brp.slice(0,-3)+'crc',new Uint8Array([1])),card=createResmedCard([e.file,c.file],options());const r=await card.inspectGroup(card.groups[0].id);assert.equal(r.complete,false);assert.deepEqual(r.files,[]);
});
test('card-backed common device uses pinned file/source and releases it for subsequent inspection',async()=>{
 const a=entry(),card=createResmedCard([a.file],options());assert.throws(()=>card.device(brp,'SAD',[{role:'pulse',signalIndex:0,label:'Pulse'}]));
 const device=createHealthApi({pap:card.device(brp,'BRP',[{role:'flow',signalIndex:0,label:'Flow'}])}).device('pap');await device.start(undefined);
 const r=await device.getRespiration();assert.equal(r.raw.source.targetUserId,'owner');assert.equal(r.raw.source.connectionId,JSON.stringify(['card-import',brp]));assert.equal(r.raw.header.signals[0].label,'Flow');
 await assert.rejects(card.inspect(brp));await device.disconnect();assert.equal((await card.inspect(brp)).close.forced,false);assert.equal(a.counts().closes,2);
});
test('canonical direct EDF owner snapshots options and rejects pre-abort before native opening',async()=>{
 let resolve,closes=0,opens=0;const s={...source},parser={maxSignals:2},configuration={source:s,parser,format:'edf',open:()=>{opens++;return new Promise(r=>resolve=r)}};
 const connection=connectEdf(undefined,configuration,new AbortController().signal);
 s.targetUserId='changed';parser.maxSignals=1;configuration.format='bdf';
 resolve({input:bytes(),close:()=>{closes++}});await connection.ready;
 assert.equal(connection.metadata().format,'edf');assert.equal((await connection.read()).source.targetUserId,'owner');await connection.close();assert.equal(closes,1);
 assert.throws(()=>connectEdf(undefined,configuration,AbortSignal.abort()));assert.equal(opens,1);
});
