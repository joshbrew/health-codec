import test from 'node:test';
import assert from 'node:assert/strict';
import {createEmpaticaDataAccess,EmpaticaStoreError} from '../dist/cloud/empatica.js';
import {readEmpaticaBiomarker} from '../dist/files/empatica.js';
import {empaticaS3Driver} from '../examples/empatica-s3-driver.mjs';
const is=code=>e=>e instanceof EmpaticaStoreError&&e.code===code;
const binding={bucket:'synthetic-study',prefix:'v2/org/study/site/',ownerId:'owner',targetUserId:'target'},csv='timestamp_unix,timestamp_iso,participant_full_id,pulse_rate_bpm,missing_value_reason\n1800000000000,2027-01-15T08:00:00Z,synthetic,60,\n',data=new TextEncoder().encode(csv);
const ref={key:binding.prefix+'participant_data/2027-01-15/synthetic-DEVICE/pulse.csv',etag:'"version1"',size:data.length};
function fixture(overrides={}) {const reads=[],auth=[],lists=[];const options={binding:{...binding},authorize:(...a)=>auth.push(a),driver:{async list(r){lists.push(r);return {objects:[ref]};},async read(r){reads.push(r);return {etag:r.etag,bytes:data.subarray(r.offset,r.offset+r.length)};}},...overrides};return {client:createEmpaticaDataAccess(options),reads,auth,lists,options};}
test('study object driver is inert, pinned, explicit and retains exact conditional range/byte ownership',async()=>{
 const {client,reads,auth,lists,options}=fixture();options.binding.targetUserId='changed';assert.equal(reads.length,0);assert.equal(auth.length,0);const page=await client.list();assert.equal(lists[0].prefix,binding.prefix);assert.equal(page.objects[0].etag,'"version1"');
 const source=client.file(ref),first=await source.read(0,5);assert.equal(reads[0].etag,ref.etag);assert.equal(reads[0].length,5);assert.equal(auth.at(-1)[0].targetUserId,'target');const before=first[0];data[0]^=1;assert.equal(first[0],before);data[0]^=1;
 assert.equal((await Array.fromAsync(readEmpaticaBiomarker(source,'pulse-rate')))[0].values.pulse_rate_bpm,60);
});
test('prefix escape, malformed ranges and hostile host exceptions never expose private details',async()=>{
 const {client}=fixture();assert.throws(()=>client.file({...ref,key:'v2/org/study/site-other/file.csv'}),is('ownership'));
 await assert.rejects(client.file(ref).read(0,ref.size+1),is('input'));
 const bad=fixture({driver:{list:async()=>{throw new Error('private key');},read:async()=>{throw new Error('private key');}}}).client;
 for(const p of [bad.list(),bad.file(ref).read(0,1)])await assert.rejects(p,e=>e.code==='source'&&!e.message.includes('private'));
});
test('authorization is rechecked after asynchronous reads and revocation suppresses delivered data',async()=>{
 let allowed=true,calls=0;const client=fixture({authorize:()=>{calls++;if(!allowed)throw new Error('participant private');},driver:{list:async()=>({objects:[ref]}),read:async()=>{allowed=false;return {etag:ref.etag,bytes:data.slice(0,1)};}}}).client;
 await assert.rejects(client.file(ref).read(0,1),is('ownership'));assert.equal(calls,2);
});
test('pinned ETags, truncated or oversized ranges, shared memory and invalid listings are rejected',async()=>{
 for(const result of [{etag:'changed',bytes:data.slice(0,1)},{etag:ref.etag,bytes:new Uint8Array(2)},{etag:ref.etag,bytes:new Uint8Array(new SharedArrayBuffer(1))}]){
  const client=fixture({driver:{list:async()=>({objects:[ref]}),read:async()=>result}}).client;await assert.rejects(client.file(ref).read(0,1),is(result.etag==='changed'?'version':'source'));
 }
 for(const objects of [[ref,ref],[{...ref,key:'other/file'}],[{...ref,size:NaN}]]){
  const client=fixture({driver:{list:async()=>({objects}),read:async()=>{}}}).client;await assert.rejects(client.list());
 }
});
test('polling is explicit, sequential, ETag based, bounded and retains prior versions without deleting remote data',async()=>{
 let pages=0,version=ref.etag;const visited=[],client=fixture({maxPageSize:1,driver:{list:async request=>{pages++;return request.continuation?{objects:[{...ref,key:ref.key+'2',etag:version}]}:{objects:[{...ref,etag:version}],continuation:'next'};},read:async r=>({etag:r.etag,bytes:data.slice(r.offset,r.offset+r.length)})}}).client;
 const once=await client.poll({onObject:async(r,s)=>{visited.push(r.key);assert.equal((await s.read(0,1)).length,1);}});assert.equal(once.complete,true);assert.equal(once.ingested,2);assert.equal(once.pages,2);assert.equal(visited.length,2);
 const unchanged=await client.poll({checkpoint:once.checkpoint,onObject:()=>assert.fail('unchanged file reingested')});assert.equal(unchanged.ingested,0);
 version='"version2"';const changed=await client.poll({checkpoint:unchanged.checkpoint,onObject:r=>visited.push(r.key)});assert.equal(changed.ingested,2);assert.equal(changed.checkpoint.length,2);assert.equal(changed.checkpoint[0].etag,version);assert.equal(pages,6);
});
test('failed ingestion returns no checkpoint, retry is at-least-once, overlapping poll is rejected and lease releases',async()=>{
 const {client}=fixture();let release;const pending=client.poll({onObject:()=>new Promise(r=>release=r)});while(!release)await new Promise(r=>setTimeout(r,1));await assert.rejects(client.poll({onObject:()=>{}}),is('busy'));release();const first=await pending;assert.equal(first.ingested,1);
 await assert.rejects(client.poll({onObject:()=>{throw new Error('host ingest failure');}}));const retry=await client.poll({onObject:()=>{}});assert.equal(retry.ingested,1);assert.equal(retry.checkpoint.length,1);
});
test('repeated continuation tokens, duplicate pages and page/object/checkpoint limits cannot run indefinitely',async()=>{
 const repeated=fixture({driver:{list:async()=>({objects:[],continuation:'same'}),read:async()=>{}}}).client;await assert.rejects(repeated.poll({onObject:()=>{}}),is('source'));
 const pageBound=fixture({driver:{list:async()=>({objects:[],continuation:'more'}),read:async()=>{}}}).client;await assert.rejects(pageBound.poll({maxPages:1,onObject:()=>{}}),is('capacity'));
 const duplicate=fixture({driver:{list:async()=>({objects:[ref],continuation:'more'}),read:async()=>{}}}).client;await assert.rejects(duplicate.poll({onObject:()=>{}}),is('source'));
 const {client}=fixture();await assert.rejects(client.poll({checkpoint:[{key:ref.key,etag:'old'},{key:ref.key+'2',etag:'old'}],maxObjects:1,onObject:()=>{}}),is('capacity'));
});
test('pre-aborted polling/reads never call a driver; authorization failure remains sanitized',async()=>{
 const {client,reads,lists}=fixture(),signal=AbortSignal.abort();await assert.rejects(client.list({signal}),is('aborted'));await assert.rejects(client.file(ref).read(0,1,signal),is('aborted'));await assert.rejects(client.poll({signal,onObject:()=>{}}),is('aborted'));assert.equal(reads.length,0);assert.equal(lists.length,0);
 const denied=fixture({authorize:()=>{throw new Error('private subject');}}).client;await assert.rejects(denied.list(),e=>e.code==='ownership'&&!e.message.includes('subject'));
});
test('configuration snapshots expose only binding fields and reject invalid capacities/prefixes',()=>{
 const f=fixture({binding:{...binding,credential:'do not retain'}});assert.equal(f.client.binding.credential,undefined);
 for(const patch of [{binding:{...binding,prefix:'v2/org'}},{binding:{...binding,prefix:'../'}},{maxPageSize:0},{maxRangeBytes:0}])assert.throws(()=>fixture(patch),is('input'));
});
class Command {constructor(input){this.input=input;}}
test('optional AWS SDK host example forwards ListObjectsV2 pagination and exact conditional ranges without loading an SDK',async()=>{
 const calls=[],sdk={async send(command,options){calls.push({input:command.input,options});if(command.input.MaxKeys)return {Contents:[{Key:ref.key,ETag:ref.etag,Size:3,LastModified:new Date(0)}],IsTruncated:true,NextContinuationToken:'next'};return {ETag:ref.etag,ContentLength:3,ContentRange:'bytes 2-4/100',$metadata:{httpStatusCode:206},Body:(async function*(){yield Uint8Array.of(1);yield Uint8Array.of(2,3);})()};}},driver=empaticaS3Driver(sdk,{ListObjectsV2Command:Command,GetObjectCommand:Command});
 const page=await driver.list({bucket:binding.bucket,prefix:binding.prefix,maxKeys:10,continuation:'before'});assert.equal(page.continuation,'next');assert.equal(calls[0].input.ContinuationToken,'before');assert.equal(page.objects[0].lastModifiedMs,0);
 const result=await driver.read({bucket:binding.bucket,key:ref.key,etag:ref.etag,offset:2,length:3});assert.deepEqual([...result.bytes],[1,2,3]);assert.equal(calls[1].input.Range,'bytes=2-4');assert.equal(calls[1].input.IfMatch,ref.etag);
});
test('optional AWS host example rejects full-object fallback, overrun/truncated bodies and changed ETags, and destroys rejected streams',async()=>{
 for(const patch of [{$metadata:{httpStatusCode:200}},{ETag:'changed'},{ContentRange:'bytes 0-2/100'},{ContentLength:4},{chunks:[[1,2,3,4]]},{chunks:[[1]]}]){
  let destroyed=0;const body={async *[Symbol.asyncIterator](){for(const c of patch.chunks??[[1,2,3]])yield Uint8Array.from(c);},destroy(){destroyed++;}};
  const response={ETag:ref.etag,ContentLength:3,ContentRange:'bytes 2-4/100',$metadata:{httpStatusCode:206},...patch,Body:body},driver=empaticaS3Driver({send:async()=>response},{ListObjectsV2Command:Command,GetObjectCommand:Command});
  await assert.rejects(driver.read({bucket:binding.bucket,key:ref.key,etag:ref.etag,offset:2,length:3}));assert.equal(destroyed,1);
 }
});
