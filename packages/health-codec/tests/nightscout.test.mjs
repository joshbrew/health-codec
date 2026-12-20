import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createCloudEngine,CloudError} from '../dist/cloud/index.js';
import {createNodeCloudStore} from '../dist/cloud/node.js';
import {createNightscoutProvider,createNightscoutSession,createNightscoutDataClient,createNightscoutFileClient,nightscoutCollections,nightscoutServerUrl,nightscoutInstanceId,cleanNightscout} from '../dist/cloud/nightscout.js';
import {createNightscoutStorageStream} from '../dist/cloud/nightscout-storage.js';

const NOW=Date.UTC(2026,9,21,12),BASE='https://nightscout.invalid/mount',auth={principalId:'owner',accountId:'account'};
const is=code=>e=>e instanceof CloudError&&e.code===code;
const token=(now=NOW)=>({token:'synthetic.jwt.signature',sub:'caregiver-not-patient',iat:Math.floor(now/1000),exp:Math.floor(now/1000)+3600,permissionGroups:[['api:entries:read']]});
const envelope=result=>({status:200,result});
const entry=(identifier='a',extra={})=>({identifier,date:NOW-300000,srvModified:NOW-10000,type:'sgv',sgv:0,units:'mg/dl',noise:0,filtered:120000,unfiltered:null,direction:'Flat',future:{quality:null},...extra});
const target=()=>({id:'account',providerId:'nightscout',environment:'production',ownerId:'owner',targetUserId:'participant'});
async function setup(t,config={},handler){
 const clock={now:NOW},db=Object.fromEntries(nightscoutCollections.map(c=>[c,new Map()]));db.entries.set('a',entry());const calls=[];
 const provider=createNightscoutProvider({serverUrl:BASE,rate:{app:[{limit:10000,windowMs:60000}]},...config});
 const normal=c=>{
  if(c.path.startsWith('/api/v2/authorization/request/'))return token(clock.now);
  if(c.path==='/api/v3/lastModified')return envelope({srvDate:clock.now,collections:Object.fromEntries(nightscoutCollections.map(col=>[col,clock.now]))});
  if(['/api/v3/status','/api/v3/version'].includes(c.path))return envelope({version:'15.0.9',apiVersion:'3',srvDate:clock.now,apiPermissions:{}});
  const m=/^\/api\/v3\/(entries|treatments|profile|devicestatus|food)(?:\/(.*))?$/.exec(c.path);assert.ok(m,'Unexpected synthetic path');const [,col,tail]=m,rows=[...db[col].values()],limit=Number(c.query.get('limit')??100);
  if(tail?.startsWith('history/'))return envelope(rows.filter(r=>r.srvModified>Number(tail.split('/')[1])).sort((a,b)=>a.srvModified-b.srvModified||a.identifier.localeCompare(b.identifier)).slice(0,limit));
  if(tail){const row=db[col].get(decodeURIComponent(tail));if(!row)return new Response('',{status:404});if(row.isValid===false)return new Response('',{status:410});return envelope(row);}
  return envelope(rows.filter(r=>r.isValid!==false).sort((a,b)=>a.identifier.localeCompare(b.identifier)).slice(Number(c.query.get('skip')??0),Number(c.query.get('skip')??0)+limit));
 };
 const store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)}),engine=createCloudEngine({providers:[provider],store,clock:()=>clock.now,random:()=>0,authorize({principalId,target}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('Denied');},fetch:async(url,init)=>{
  const u=new URL(url);assert.equal(u.origin,new URL(BASE).origin);assert.ok(u.pathname.startsWith('/mount/'));const c={path:u.pathname.slice(6),query:u.searchParams,headers:new Headers(init.headers),method:init.method};calls.push(c);const data=handler?await handler(c,()=>normal(c),{db,clock}):normal(c);return data instanceof Response?data:Response.json(data);
 }});
 t.after(async()=>{provider.clearSessions();await engine.stop();await store.close();});
 const s={db,clock,calls,provider,store,engine,async link(scopes=Object.keys(provider.metrics).map(c=>'api:'+c+':read'),binding=target()){return engine.link({principalId:'owner',target:binding,credential:{kind:'personal-token',accessToken:'synthetic-subject-token',scopes}});},async sync(metric='entries'){await engine.enqueue({...auth,metric});return engine.runDue({maxJobs:256});},async read(metric='entries'){return (await engine.read({...auth,metric})).records;}};return s;
}
function direct(handler){const calls=[],session=createNightscoutSession({serverUrl:BASE,accessToken:'synthetic-subject-token'}),request=async input=>{calls.push(input);return {data:input.url.includes('/authorization/request/')?token():await handler(input),headers:{}};};return {calls,session,request,api:createNightscoutDataClient({session,request,now:()=>NOW})};}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function waiting(predicate){for(let i=0;i<1000&&!predicate();i++)await new Promise(resolve=>setTimeout(resolve,1));assert.ok(predicate());}

test('server normalization binds full mount and instance identity; arbitrary credentials/URLs cannot choose origin',async()=>{
 assert.equal(nightscoutServerUrl(BASE+'/'),BASE);assert.equal(await nightscoutInstanceId(BASE+'/'),await nightscoutInstanceId(BASE));assert.notEqual(await nightscoutInstanceId(BASE),await nightscoutInstanceId('https://nightscout.invalid/other'));
 for(const bad of ['http://example.com','https://x/api/v3','https://user:pass@x','https://x/?token=secret','https://x/#frag','https://x/a/../b','https://x/%2e%2e/b'])assert.throws(()=>nightscoutServerUrl(bad),is('invalid-input'));
 assert.equal(nightscoutServerUrl('http://127.0.0.1:5555',true),'http://127.0.0.1:5555');assert.throws(()=>nightscoutServerUrl('http://localhost',true),CloudError);
});
test('subject exchange caches bounded JWT, coalesces mint and clears without OAuth refresh',async()=>{
 const calls=[];let now=NOW;const session=createNightscoutSession({serverUrl:BASE,accessToken:'synthetic-subject-token'}),request=async i=>{calls.push(i);await tick();return {data:token(now),headers:{}};};
 const headers=await Promise.all(Array.from({length:6},()=>session.authorize(request,now)));assert.equal(calls.length,1);assert.equal(headers[0].authorization,'Bearer synthetic.jwt.signature');assert.ok(calls[0].url.endsWith('/request/synthetic-subject-token'));
 now+=3600000;await session.authorize(request,now);assert.equal(calls.length,2);session.clear();await session.authorize(request,now);assert.equal(calls.length,3);assert.ok(calls.every(c=>!c.url.includes('oauth')));
});
test('malformed/expired/future JWT envelopes fail without caching credentials',async()=>{
 for(const extra of [{exp:0},{exp:NOW/1000},{iat:NOW/1000+999},{sub:null},{token:'bad token'},{exp:1e20}]){const s=createNightscoutSession({serverUrl:BASE,accessToken:'synthetic-subject-token'});await assert.rejects(s.authorize(async()=>({data:{...token(),...extra},headers:{}}),NOW),CloudError);}
 assert.throws(()=>createNightscoutSession({serverUrl:BASE,accessToken:'..'}),CloudError);
});
test('clear invalidates in-flight JWT exchange and does not resurrect cache',async()=>{
 let release;const s=createNightscoutSession({serverUrl:BASE,accessToken:'synthetic-subject-token'}),pending=s.authorize(()=>new Promise(resolve=>{release=resolve;}),NOW);s.clear();release({data:token(),headers:{}});await assert.rejects(pending,is('closed'));let calls=0;await s.authorize(async()=>{calls++;return {data:token(),headers:{}};},NOW);assert.equal(calls,1);
});
test('v3 client covers search/read/both history forms/status/version/lastModified with bearer headers',async()=>{
 const d=direct(()=>envelope([]));await d.api.search('entries',{limit:10,skip:3,sort:'date',descending:true,fields:['identifier','sgv'],filters:[{field:'date',operator:'gte',value:NOW},{field:'type',value:'sgv'}]});await d.api.get('profile','custom-uuid');await d.api.history('food',NOW,50);await d.api.historySinceHeader('treatments',NOW+999);await d.api.version();await d.api.status();await d.api.lastModified();
 const u=new URL(d.calls[1].url);assert.equal(u.searchParams.get('date$gte'),String(NOW));assert.equal(u.searchParams.get('type$eq'),"'sgv'");assert.equal(u.searchParams.get('sort$desc'),'date');assert.equal(d.calls[4].headers['Last-Modified'],new Date(NOW).toUTCString());assert.ok(d.calls.slice(1).every(c=>c.headers.authorization==='Bearer synthetic.jwt.signature'&&!c.url.includes('token=')));
});
test('search rejects regex/code/prototype/reserved operators and malformed windows before a network request',async()=>{
 const d=direct(()=>envelope([]));for(const input of [{limit:0},{limit:1001},{skip:-1},{fields:[]},{sort:'$where'},{filters:[{field:'constructor.x',value:1}]},{filters:[{field:'sgv',operator:'re',value:'.*'}]},{filters:[{field:'x',operator:'in',value:[]}]},{filters:[{field:'x',value:'a|b'}]},{filters:[{field:'x',value:1},{field:'x',value:2}]},{url:'https://evil.invalid'}])assert.throws(()=>d.api.search('entries',input),CloudError);
 assert.throws(()=>d.api.search('settings'),CloudError);assert.throws(()=>d.api.get('entries','..'),CloudError);assert.equal(d.calls.length,0);
});
test('legacy reads are explicit bounded JSON requests; derived plugin values remain separate',async()=>{
 const d=direct(()=>[]);for(const op of ['entries','treatments','profile','status','devicestatus','food','food-quickpicks','food-regular','activity'])await d.api.legacy.read(op,{limit:7});await d.api.legacy.read('entries-spec',{filters:[{field:'date',operator:'gte',value:NOW}]},'sgv');await d.api.derived.properties(['iob','bgnow']);await d.api.derived.summary(24);
 assert.equal(d.calls.filter(c=>c.url.includes('/api/v1/')).length,10);assert.ok(d.calls.some(c=>c.url.includes('food/quickpicks.json')));assert.throws(()=>d.api.legacy.read('echo'),CloudError);assert.throws(()=>d.api.derived.properties(['$where']),CloudError);
});
test('v3 failures never downgrade to legacy; one authenticated401 forces one fresh exchange',async()=>{
 let reads=0;const d=direct(()=>{if(++reads===1)throw new CloudError('unauthorized',undefined,401);return envelope([]);});await d.api.search('entries');assert.equal(d.calls.filter(c=>c.url.includes('/authorization/request/')).length,2);
 const e=direct(()=>{throw new CloudError('provider-error',undefined,404);});await assert.rejects(e.api.search('entries'),CloudError);assert.ok(e.calls.every(c=>!c.url.includes('/api/v1')));
});
test('sanitization retains zero/null/unknown clinical fields and removes credential keys and URLs',()=>{
 const raw={sgv:0,insulin:0,filtered:0,unfiltered:null,utcOffset:-420,units:'mmol/L',API_SECRET:'synthetic',nested:{accessToken:'synthetic',future:{confidence:null}},url:'https://user:secret@x/log?token=synthetic&date=1',callback:BASE+'/api/v2/authorization/request/synthetic'};
 const out=cleanNightscout(raw);assert.equal(out.sgv,0);assert.equal(out.insulin,0);assert.equal(out.unfiltered,null);assert.equal(out.API_SECRET,undefined);assert.equal(out.nested.accessToken,undefined);assert.equal(out.nested.future.confidence,null);assert.equal(out.url,'https://x/log?date=1');assert.equal(out.callback,'[redacted authorization URL]');assert.equal(raw.API_SECRET,'synthetic');
 let deep={};for(let i=0;i<35;i++)deep={deep};assert.throws(()=>cleanNightscout(deep),is('capacity'));assert.throws(()=>cleanNightscout(Array(65537).fill(null)),is('capacity'));
});
test('raw CSV/XML are explicit bounded owned bytes, never parsed or ingested automatically',async()=>{
 const d=direct(()=>envelope([])),source=new TextEncoder().encode('sgv\n=1+1');let input;const files=createNightscoutFileClient({...d,now:()=>NOW,requestBytes:async i=>{input=i;return {bytes:source,contentType:'text/csv'};}});
 const file=await files.download('entries','csv',{limit:10});source[0]=0;assert.equal(file.bytes[0],115);assert.equal(input.headers.accept,'text/csv');assert.equal(input.maxResponseBytes,8*1024*1024);assert.ok(input.url.startsWith(BASE+'/api/v3/entries?'));
 await files.get('profile','uuid','xml');assert.equal(input.headers.accept,'application/xml');assert.equal(input.url,BASE+'/api/v3/profile/uuid');await files.history('treatments',NOW,'csv',10);assert.ok(input.url.endsWith('/treatments/history/'+NOW+'?limit=10'));
 const oversized=createNightscoutFileClient({...d,now:()=>NOW,maxResponseBytes:1,requestBytes:async()=>({bytes:new Uint8Array(2),contentType:'application/xml'})});await assert.rejects(oversized.download('profile','xml'),is('capacity'));await assert.rejects(files.download('entries','json'),CloudError);
});
test('real coordinator verifies collection probes, narrows scopes and uses instance rather than caregiver identity',async t=>{
 const s=await setup(t,{},(c,next)=>c.path==='/api/v3/food'?new Response('',{status:403}):next());const a=await s.link();assert.equal(a.providerUserId,await nightscoutInstanceId(BASE));assert.ok(!a.scopes.includes('api:food:read'));assert.equal(a.scopes.length,4);assert.equal(s.calls.length,6);assert.equal(s.provider.refresh,undefined);assert.equal(s.provider.oauth,undefined);
 await assert.rejects(s.engine.enqueue({...auth,metric:'food'}),is('forbidden'));await assert.rejects(s.link(['api:entries:read'],{...target(),id:'wrong',providerUserId:'other'}),is('forbidden'));
});
test('denied/disabled collections and malformed grant scopes cannot silently grant patient access',async t=>{
 const s=await setup(t,{},()=>new Response('',{status:403}));await assert.rejects(s.link(),CloudError);
 const good=await setup(t);for(const scopes of [[],['api:settings:admin'],['api:entries:write']])await assert.rejects(good.link(scopes),CloudError);
});
test('all five branches retain raw profiles/loop diagnostics/nutrition without manufacturing measurements',async t=>{
 const s=await setup(t);s.db.treatments.set('meal',{identifier:'meal',created_at:'2026-10-21T05:00:00-07:00',srvModified:NOW-10000,carbs:0,insulin:0,eventType:'Meal Bolus',notes:'Synthetic log',duration:0});s.db.profile.set('p',{identifier:'p',srvModified:NOW-10000,store:{Default:{units:'mmol',timezone:'America/Los_Angeles',basal:[{time:'00:00',value:0.8}],carbratio:[{time:'00:00',value:10}]}}});s.db.devicestatus.set('d',{identifier:'d',srvModified:NOW-10000,created_at:'2026-10-21T12:00:00Z',pump:{battery:{percent:0}},openaps:{suggested:{predBGs:{IOB:[99,100]}}},uploader:{battery:null}});s.db.food.set('f',{identifier:'f',srvModified:NOW-10000,energy:1000,carbs:20,portion:100,unit:'g',quickpick:false});await s.link();
 for(const metric of nightscoutCollections)assert.ok((await s.sync(metric)).every(j=>j.code==='ok'),metric);
 const r=(await s.read())[0];assert.equal(r.data.sgv,0);assert.equal(r.data.unfiltered,null);assert.equal(r.source.ownerId,'owner');assert.equal(r.source.targetUserId,'participant');assert.equal(r.observedTimeMs,NOW-300000);assert.equal((await s.read('treatments'))[0].observedTimeMs,NOW);assert.equal((await s.read('profile'))[0].observedTimeMs,undefined);assert.deepEqual((await s.read('devicestatus'))[0].data.openaps.suggested.predBGs.IOB,[99,100]);assert.equal((await s.read('food'))[0].data.energy,1000);
});
test('incremental update and deletion use server history followed by authenticated exact rechecks',async t=>{
 const s=await setup(t,{collections:['entries']});await s.link();await s.sync();s.clock.now+=300000;s.db.entries.set('a',entry('a',{sgv:121,srvModified:s.clock.now}));assert.ok((await s.sync()).every(j=>j.code==='ok'));assert.equal((await s.read())[0].data.sgv,121);
 s.clock.now+=300000;s.db.entries.set('a',entry('a',{isValid:false,srvModified:s.clock.now}));assert.ok((await s.sync()).every(j=>j.code==='ok'));assert.equal((await s.read())[0].deleted,true);assert.ok(s.calls.some(c=>c.path==='/api/v3/entries/a'));
});
test('stale history tombstone is re-read: newer valid object survives a deletion hint',async t=>{
 let stale=false;const s=await setup(t,{collections:['entries']},(c,next,{clock})=>stale&&c.path.includes('/history/')?envelope([entry('a',{isValid:false,srvModified:clock.now})]):next());await s.link();await s.sync();s.clock.now+=300000;stale=true;s.db.entries.set('a',entry('a',{sgv:122,srvModified:s.clock.now}));assert.ok((await s.sync()).every(j=>j.code==='ok'));assert.equal((await s.read())[0].deleted,undefined);assert.equal((await s.read())[0].data.sgv,122);
});
test('same-millisecond history ties expand bounded reads without skipping the boundary',async t=>{
 const s=await setup(t,{collections:['entries'],pageSize:2,maxHistoryLimit:8});await s.link();await s.sync();s.clock.now+=300000;for(const id of ['a','b','c','d','e'])s.db.entries.set(id,entry(id,{srvModified:s.clock.now}));const before=s.calls.length;assert.ok((await s.sync()).every(j=>j.code==='ok'));assert.equal((await s.read()).length,5);
 const history=s.calls.slice(before).filter(c=>c.path.includes('/history/'));assert.deepEqual(history.map(c=>Number(c.query.get('limit'))),[2,2,4,8]);assert.equal(history[1].path.split('/').at(-1),String(s.clock.now-1));
});
test('dense same-millisecond saturation fails visibly and preserves resumable cursor',async t=>{
 const s=await setup(t,{collections:['entries'],pageSize:2,maxHistoryLimit:4});await s.link();await s.sync();s.clock.now+=300000;for(const id of ['a','b','c','d','e'])s.db.entries.set(id,entry(id,{srvModified:s.clock.now}));const jobs=await s.sync();assert.ok(jobs.some(j=>j.code==='capacity'));const status=await s.engine.status(auth);assert.ok(status.jobs.some(j=>j.code==='capacity'));assert.ok(s.calls.filter(c=>c.path.includes('/history/')).every(c=>Number(c.query.get('limit'))<=4));
});
test('repeated baseline page, oversize pages and unsorted/missing modification clocks fail visibly',async t=>{
 for(const mode of ['repeated','oversize','unsorted','missing']){const s=await setup(t,{collections:['entries'],pageSize:2},(c,next)=>{
  if(mode==='repeated'&&c.path==='/api/v3/entries'&&c.query.get('limit')==='2')return envelope([entry('a'),entry('b')]);
  if(mode==='oversize'&&c.path==='/api/v3/entries'&&c.query.get('limit')==='2')return envelope([entry('a'),entry('b'),entry('c')]);
  if(c.path.includes('/history/'))return mode==='unsorted'?envelope([entry('a',{srvModified:NOW+2}),entry('b',{srvModified:NOW+1})]):mode==='missing'?envelope([{identifier:'a'}]):next();return next();
 });await s.link();assert.ok((await s.sync()).some(j=>j.code!=='ok'),mode);}
});
test('history anchor precedes baseline and catches a write during scan',async t=>{
 let scanned=false;const s=await setup(t,{collections:['entries']},(c,next,{db,clock})=>{if(c.path==='/api/v3/entries'&&c.query.get('sort')==='identifier'){const before=next();if(!scanned){scanned=true;db.entries.set('during',entry('during',{srvModified:clock.now+1}));}return before;}return next();});await s.link();assert.ok((await s.sync()).every(j=>j.code==='ok'));assert.equal((await s.read()).length,2);const anchor=s.calls.findIndex(c=>c.path==='/api/v3/lastModified'),scan=s.calls.findIndex(c=>c.query.has('sort'));assert.ok(anchor<scan);
});
test('exact host-authorized object notification cannot inject data, disturb history cursor or turn403 into deletion',async t=>{
 let denied=false;const s=await setup(t,{collections:['entries']},(c,next)=>denied&&c.path==='/api/v3/entries/a'?new Response('',{status:403}):next());await s.link();await s.sync();s.clock.now+=300000;s.db.entries.set('a',entry('a',{sgv:88}));await s.engine.enqueueObject({...auth,metric:'entries',objectId:'a'});assert.ok((await s.engine.runDue()).every(j=>j.code==='ok'));assert.equal((await s.read())[0].data.sgv,88);
 denied=true;s.clock.now+=300000;await s.engine.enqueueObject({...auth,metric:'entries',objectId:'a'});assert.ok((await s.engine.runDue()).some(j=>j.code!=='ok'));assert.equal((await s.read())[0].deleted,undefined);await assert.rejects(s.engine.enqueueObject({...auth,principalId:'stranger',metric:'entries',objectId:'a'}));
});
test('rate limits propagate Retry-After and unauthorized token failures never expose credentials',async t=>{
 let limited=false;const s=await setup(t,{collections:['entries']},(c,next)=>limited?new Response('synthetic secret message',{status:429,headers:{'retry-after':'60'}}):next());await s.link();limited=true;assert.ok((await s.sync()).some(j=>j.code==='rate-limited'));assert.equal((await s.read()).length,0);
 const e=await setup(t,{collections:['entries']},()=>new Response('sensitive body',{status:401}));await assert.rejects(e.link(),err=>err instanceof CloudError&&!err.message.includes('sensitive'));
});
test('cursor configuration/instance/metric binding rejects foreign resume; records stay participant-bound',async t=>{
 const s=await setup(t,{collections:['entries']}),account=await s.link(),credential=await s.store.invoke('getCredential',{id:account.id,generation:account.generation});const context={target:account,credential,signal:new AbortController().signal,nowMs:NOW,metric:'entries',cursor:null,request:async()=>({data:envelope({srvDate:NOW}),headers:{}}),deferRequestsUntil:async()=>{}};
 const first=await s.provider.fetchPage(context);for(const bad of [{...first.cursor,subject:'other'},{...first.cursor,metric:'food'},{...first.cursor,tag:'0'.repeat(64)},{...first.cursor,pending:['a','a']}])await assert.rejects(s.provider.fetchPage({...context,cursor:bad}),CloudError);
 const other=createNightscoutProvider({serverUrl:'https://other.invalid',collections:['entries']});await assert.rejects(other.fetchPage({...context,cursor:first.cursor}),is('forbidden'));
});
test('explicit local purge removes live records and disconnect fences new work',async t=>{
 const s=await setup(t,{collections:['entries']});await s.link();await s.sync();await assert.rejects(s.engine.purgeAccount({...auth,principalId:'stranger'}));const erased=await s.engine.purgeAccount(auth);assert.equal(erased.records,1);assert.equal((await s.store.invoke('stats',{})).records,0);await assert.rejects(s.engine.enqueue({...auth,metric:'entries'}),CloudError);
});

class FakeSocket {
 listeners=new Map();requests=[];connected=0;disconnected=0;
 on(e,f){this.listeners.set(e,f);}off(e,f){if(this.listeners.get(e)===f)this.listeners.delete(e);}emit(e,p,ack){this.requests.push({e,p,ack});if(this.autoAck!==false)ack(this.ack??{success:true,collections:p.collections});}connect(){this.connected++;this.receive('connect');}disconnect(){this.disconnected++;}receive(e,...args){this.listeners.get(e)?.(...args);}
}
function storage(extra={}){const socket=new FakeSocket(),changes=[],errors=[],reconciles=[],options=[];const stream=createNightscoutStorageStream({serverUrl:BASE,accessToken:'synthetic-subject-token',targetUserId:'participant',collections:['entries','treatments'],socketFactory:(url,opts)=>{options.push({url,opts});return socket;},onChange:e=>{changes.push(e);},onReconcile:c=>{reconciles.push(c);},onError:e=>errors.push(e),now:()=>NOW,...extra});return {socket,changes,errors,reconciles,options,stream};}
test('storage is idle until start and uses dedicated Socket.IO namespace/mount path with bounded reconnect',async()=>{
 const s=storage();assert.equal(s.socket.connected,0);const cols=await s.stream.start();assert.deepEqual(cols,['entries','treatments']);assert.equal(s.options[0].url,new URL(BASE).origin+'/storage');assert.equal(s.options[0].opts.path,'/mount/socket.io');assert.equal(s.options[0].opts.forceNew,true);assert.equal(s.options[0].opts.reconnectionAttempts,5);assert.equal(s.socket.requests[0].p.accessToken,'synthetic-subject-token');assert.equal(s.reconciles.length,1);s.stream.stop();assert.equal(s.socket.listeners.size,0);assert.equal(s.socket.disconnected,1);await assert.rejects(s.stream.start(),CloudError);
});
test('storage acknowledges partial grants and rejects events from ungranted collections',async()=>{
 const s=storage();s.socket.ack={success:true,collections:['entries']};assert.deepEqual(await s.stream.start(),['entries']);s.socket.receive('create',{colName:'treatments',doc:entry()});assert.equal(s.errors[0].code,'forbidden');assert.equal(s.stream.status().state,'closed');assert.equal(s.changes.length,0);
});
test('storage previews snapshot raw fields while default mode delivers only source-bound hints',async()=>{
 const s=storage({includeDocuments:true});await s.stream.start();const raw={colName:'entries',doc:entry('a',{accessToken:'synthetic',sgv:99})};s.socket.receive('update',raw);raw.doc.sgv=100;await tick();assert.equal(s.changes[0].document.sgv,99);assert.equal(s.changes[0].document.accessToken,undefined);assert.equal(s.changes[0].source.targetUserId,'participant');assert.equal(s.changes[0].source.providerUserId,await nightscoutInstanceId(BASE));s.socket.receive('delete',{colName:'entries',identifier:'a'});await tick();assert.equal(s.changes[1].document,undefined);s.stream.stop();
 const hint=storage();await hint.stream.start();hint.socket.receive('create',{colName:'entries',doc:entry()});await tick();assert.equal(hint.changes[0].document,undefined);hint.stream.stop();
});
test('storage queues during reconciliation, serializes slow consumers and visibly closes on overflow',async()=>{
 let release;const gate=new Promise(resolve=>{release=resolve;});const s=storage({maxQueue:2,onReconcile:()=>gate});const starting=s.stream.start();await waiting(()=>s.socket.requests.length>0);for(const id of ['a','b'])s.socket.receive('create',{colName:'entries',doc:entry(id)});assert.equal(s.stream.status().queued,2);s.socket.receive('create',{colName:'entries',doc:entry('c')});await assert.rejects(starting,is('capacity'));assert.equal(s.errors[0].code,'capacity');release();await tick();assert.equal(s.changes.length,0);
});
test('storage pre-ack events are ignored and failed/unexpected acknowledgements fail closed',async()=>{
 for(const ack of [{success:false,collections:[]},{success:true,collections:['settings']},{success:true,collections:['food']},{success:true,collections:['entries','entries']}]){const s=storage();s.socket.ack=ack;await assert.rejects(s.stream.start(),is('forbidden'));assert.equal(s.stream.status().state,'closed');}
 const s=storage();s.socket.autoAck=false;const pending=s.stream.start();await waiting(()=>s.socket.requests.length>0);s.socket.receive('create',{colName:'entries',doc:entry()});assert.equal(s.changes.length,0);s.socket.requests[0].ack({success:true,collections:['entries']});await pending;s.stream.stop();
});
test('storage reconnect requires subscription and REST reconciliation again; stale acks cannot reactivate',async()=>{
 const s=storage();await s.stream.start();s.socket.receive('disconnect');assert.equal(s.stream.status().state,'connecting');s.socket.receive('create',{colName:'entries',doc:entry()});s.socket.receive('connect');await tick();assert.equal(s.reconciles.length,2);assert.equal(s.changes.length,0);s.stream.stop();s.socket.requests.at(-1).ack({success:true,collections:['entries']});await tick();assert.equal(s.stream.status().state,'closed');
});
test('storage malformed/oversized events and consumer errors release connection and unsent queue',async()=>{
 for(const payload of [{colName:'entries',doc:{}},{colName:'entries',doc:entry('a',{large:'x'.repeat(1000)})}]){const s=storage({maxEventBytes:512});await s.stream.start();s.socket.receive('create',payload);assert.equal(s.stream.status().state,'closed');assert.equal(s.errors.length,1);}
 const s=storage({onChange:async()=>{throw Error('sensitive consumer error');}});await s.stream.start();s.socket.receive('create',{colName:'entries',doc:entry()});await tick();assert.equal(s.errors[0].code,'protocol');assert.ok(!s.errors[0].message.includes('sensitive'));
});
test('storage ack timeout, abort and stop remove listeners/timers and reject pending start',async()=>{
 const s=storage({acknowledgementTimeoutMs:10});s.socket.autoAck=false;await assert.rejects(s.stream.start(),is('transient'));assert.equal(s.socket.listeners.size,0);
 const controller=new AbortController(),a=storage({signal:controller.signal});a.socket.autoAck=false;const pending=a.stream.start();await waiting(()=>a.socket.requests.length>0);controller.abort();await assert.rejects(pending,is('closed'));assert.equal(a.socket.listeners.size,0);
 const b=storage();b.socket.autoAck=false;const stopped=b.stream.start();await waiting(()=>b.socket.requests.length>0);b.stream.stop();await assert.rejects(stopped,is('closed'));assert.equal(b.errors.length,0);
});
test('storage async consumers remain serial across reconnect while REST catch-up discards stale hints',async()=>{
 let release,active=0,peak=0,calls=0;const gate=new Promise(resolve=>{release=resolve;});const s=storage({onChange:async()=>{calls++;active++;peak=Math.max(peak,active);if(calls===1)await gate;active--;}});await s.stream.start();s.socket.receive('create',{colName:'entries',doc:entry('a')});s.socket.receive('create',{colName:'entries',doc:entry('stale')});s.socket.receive('disconnect');s.socket.receive('connect');await tick();s.socket.receive('create',{colName:'entries',doc:entry('b')});assert.equal(calls,1);release();await tick();assert.equal(calls,2);assert.equal(peak,1);s.stream.stop();
});
test('storage reconciliation has a deadline; stale callback rejection cannot close a newer subscription',async()=>{
 const timed=storage({acknowledgementTimeoutMs:10,onReconcile:()=>new Promise(()=>{})});await assert.rejects(timed.stream.start(),is('deadline'));assert.equal(timed.socket.listeners.size,0);
 let rejectOld,count=0;const s=storage({onReconcile:()=>++count===1?new Promise((_,reject)=>{rejectOld=reject;}):undefined});const pending=s.stream.start();await waiting(()=>count===1);s.socket.receive('disconnect');s.socket.receive('connect');await pending;rejectOld(Error('old callback failed'));await tick();assert.equal(s.stream.status().state,'ready');assert.equal(s.errors.length,0);s.stream.stop();
});
test('pending exact object resumes after a failed request without advancing or losing remaining IDs',async()=>{
 const provider=createNightscoutProvider({serverUrl:BASE,collections:['entries'],pageSize:2}),subject=await nightscoutInstanceId(BASE);let fail=false;const context={target:{...target(),providerUserId:subject},credential:{kind:'personal-token',accessToken:'synthetic-subject-token',scopes:['api:entries:read']},signal:new AbortController().signal,nowMs:NOW,metric:'entries',cursor:null,deferRequestsUntil:async()=>{},request:async input=>{
  const u=new URL(input.url);let result;if(u.pathname.includes('/authorization/request/'))return {data:token(),headers:{}};if(u.pathname.endsWith('/lastModified'))result={srvDate:NOW};else if(u.pathname.endsWith('/entries')&&u.searchParams.get('sort'))result=[];else if(u.pathname.includes('/history/'))result=[entry('a',{srvModified:NOW}),entry('b',{srvModified:NOW})];else{if(fail)throw new CloudError('transient',undefined,503);result=entry(u.pathname.split('/').at(-1),{srvModified:NOW});}return {data:envelope(result),headers:{}};
 }};
 let page=await provider.fetchPage(context);page=await provider.fetchPage({...context,cursor:page.cursor});page=await provider.fetchPage({...context,cursor:page.cursor});assert.deepEqual(page.cursor.pending,['a','b']);const saved=structuredClone(page.cursor);fail=true;await assert.rejects(provider.fetchPage({...context,cursor:saved}),is('transient'));assert.deepEqual(saved.pending,['a','b']);fail=false;const first=await provider.fetchPage({...context,cursor:saved});assert.equal(first.records[0].id,'a');assert.deepEqual(first.cursor.pending,['b']);assert.equal((await provider.fetchPage({...context,cursor:first.cursor})).records[0].id,'b');provider.clearSessions();
});
