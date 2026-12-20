import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createCloudEngine,CloudError} from 'health-codec/cloud';
import {createNodeCloudStore} from 'health-codec/cloud/node';
import {createIntervalsProvider,createIntervalsDataClient,createIntervalsFileClient,createIntervalsOAuthClient,parseIntervalsWebhookHints,parseIntervalsRateHeaders,revokeIntervalsAccess,intervalsReadScopes,intervalsRoutes} from 'health-codec/cloud/intervals';
const NOW=Date.UTC(2026,9,21,12),USER='i9007199254740993',ACT='i9007199254740997',OTHER='i42',auth={principalId:'owner',accountId:'account'};
const target=()=>({id:'account',providerId:'intervals',environment:'production',ownerId:'owner',targetUserId:'participant',providerUserId:USER});
const profile={id:USER,name:'Synthetic athlete',icu_api_key:'synthetic-private-key',icu_friend_invite_token:'synthetic-invite',sportSettings:[{id:7,ftp:250}],custom_items:[{id:1,code:'never execute this source'}],future:{retained:null}};
const activity=(extra={})=>({id:ACT,icu_athlete_id:USER,start_date_local:'2026-10-20T18:00:00',start_date:'2026-10-21T00:00:00Z',icu_sync_date:'2026-10-21T01:00:00Z',source:'UPLOAD',device_name:'Synthetic PM',distance:5000,moving_time:1200,average_heartrate:0,stream_types:['time','raw_watts','watts','heartrate','latlng'],icu_intervals:[{start_index:0,end_index:2}],route_id:'9007199254740999',future:{quality:null},...extra});
const stream=[{type:'time',data:[0,1,3,3],anomalies:[{start:1,end:2}],custom:false,allNull:false},{type:'raw_watts',data:[0,200,null,205],data2:[1,2,3,4],future:'preserved'},{type:'latlng',data:[[0,0],null,[51.5,-0.1]],valueTypeIsArray:true}];
const wellness={id:'2026-10-20',hrv:52.5,hrvSDNN:62.5,sleepSecs:28800,weight:70.5,restingHR:0,spO2:null,locked:true,updated:'2026-10-21T01:00:00Z',CustomField:{raw:7}};
const event={id:7,athlete_id:USER,start_date_local:'2026-10-20T10:00:00',category:'WORKOUT',workout_doc:{steps:[{duration:300,power:{units:'%ftp',value:65}}]},updated:'2026-10-21T01:00:00Z'};
const token=(extra={})=>({token_type:'Bearer',access_token:'synthetic-access',scope:intervalsReadScopes.join(','),athlete:{id:USER,name:'Synthetic athlete'},...extra});
const opts=(extra={})=>({authentication:{kind:'api-key'},historyStart:'2026-10-20',futureCalendarDays:0,pageSize:2,minimumSyncIntervalMs:60000,fullReconciliationMs:86400000,rate:{app:[{limit:100000,windowMs:60000}]},...extra});
function inRange(row,q,key='start_date_local'){const value=row[key];return (!q.get('oldest')||value.slice(0,q.get('oldest').length)>=q.get('oldest'))&&(!q.get('newest')||value.slice(0,q.get('newest').length)<=q.get('newest'));}
function normal(c){
 if(c.path==='/api/oauth/token')return token();if(c.path==='/api/v1/athlete/0')return profile;
 if(c.path==='/api/v1/athlete/0/activities')return [activity()].filter(r=>inRange(r,c.query));
 if(c.path==='/api/v1/athlete/0/wellness')return [wellness].filter(r=>inRange(r,c.query,'id'));
 if(c.path==='/api/v1/athlete/0/wellness/2026-10-20')return wellness;
 if(c.path==='/api/v1/athlete/0/events')return [event].filter(r=>inRange(r,c.query));
 if(c.path==='/api/v1/athlete/0/events/7')return event;
 if(c.path.endsWith('/streams'))return stream;if(c.path.endsWith('/intervals'))return {id:ACT,icu_intervals:[{start_index:0,end_index:2}],analyzed:'2026-10-21T01:00:00Z'};
 if(c.path.startsWith('/api/v1/activity/'))return activity({id:c.path.split('/')[4]});
 if(c.path.endsWith('/connections'))return {id:USER,garmin_health_connected:true,oura_connected:false};
 if(c.path.endsWith('/sport-settings'))return [{id:7,types:['Ride'],ftp:250,hr_zones:[120,150,170]}];
 if(c.path.endsWith('/training-plan'))return {id:7,name:'Synthetic plan'};
 if(c.path.endsWith('/folders'))return [{id:7,athlete_id:'shared-author',shareToken:'synthetic-bearer',workouts:[{id:8,athlete_id:'shared-author'}]}];
 if(c.path.endsWith('/workouts'))return [{id:8,athlete_id:'shared-author',name:'Borrowed workout'}];
 if(c.path.endsWith('/fitness-model-events'))return [{id:9,category:'SET_FITNESS',ctl:50}];
 if(c.path.endsWith('/gear'))return [{id:'gear-1',name:'Synthetic bike'}];
 if(c.path.endsWith('/custom-item'))return [{id:1,code:'never execute this source'}];
 throw Error('Unexpected synthetic route: '+c.path);
}
async function setup(t,config={},handler,engineOptions={}){
 const options=opts(config),provider=createIntervalsProvider(options),store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)}),clock={now:NOW},calls=[];
 const engine=createCloudEngine({providers:[provider],store,clock:()=>clock.now,random:()=>0,authorize({principalId,target}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('Denied');},fetch:async(url,init)=>{const u=new URL(url);assert.equal(u.origin,'https://intervals.icu');const c={url:u.href,path:u.pathname,query:u.searchParams,headers:new Headers(init.headers),params:new URLSearchParams(init.body),method:init.method};calls.push(c);const data=handler?await handler(c,()=>normal(c)):normal(c);return data instanceof Response?data:new Response(JSON.stringify(data).replaceAll('"9007199254740999"','9007199254740999'),{headers:{'content-type':'application/json'}});},...engineOptions});
 t.after(async()=>{await engine.stop();await store.close();});
 const link=async(binding=target())=>{if(options.authentication.kind==='api-key')return engine.link({principalId:'owner',target:binding,credential:{kind:'api-key',accessToken:'synthetic-key',scopes:config.scopes??intervalsReadScopes}});const flow=new URL((await engine.beginAuthorization({principalId:'owner',target:binding})).authorizationUrl);return engine.completeAuthorization({principalId:'owner',providerId:'intervals',state:flow.searchParams.get('state'),code:'synthetic-code'});};
 return {provider,store,engine,clock,calls,link,async sync(metric){await engine.enqueue({...auth,metric});return engine.runDue({maxJobs:256});},async read(metric){return(await engine.read({...auth,metric})).records;},async exact(metric,key=ACT){await engine.enqueueObject({...auth,metric,objectId:key});return engine.runDue();}};
}
const is=code=>e=>e instanceof CloudError&&e.code===code;
const oauth={kind:'oauth2',clientId:'synthetic-client',clientSecret:'synthetic-host-secret',redirectUri:'https://host.invalid/callback'};

test('personal API-key mode uses Basic API_KEY:key and verifies the exact own subject without refresh',async t=>{
 const s=await setup(t);const account=await s.link();assert.equal(account.providerUserId,USER);assert.equal(s.calls[0].headers.get('authorization'),'Basic '+btoa('API_KEY:synthetic-key'));assert.equal(s.provider.oauth,undefined);assert.equal(s.provider.refresh,undefined);await assert.rejects(s.link({...target(),id:'wrong-account',providerUserId:'i7'}),is('forbidden'));
});
test('confidential OAuth uses mandatory S256/state, explicit comma read scopes and a one-use two-sided identity check',async t=>{
 const s=await setup(t,{authentication:oauth});const flow=new URL((await s.engine.beginAuthorization({principalId:'owner',target:target()})).authorizationUrl);assert.equal(flow.searchParams.get('code_challenge_method'),'S256');assert.equal(flow.searchParams.get('scope'),[...intervalsReadScopes].sort().join(','));
 const account=await s.engine.completeAuthorization({principalId:'owner',providerId:'intervals',state:flow.searchParams.get('state'),code:'synthetic-code'});assert.equal(account.providerUserId,USER);const request=s.calls[0];assert.equal(request.path,'/api/oauth/token');assert.equal(request.params.get('client_secret'),'synthetic-host-secret');assert.ok(request.params.get('code_verifier').length>=43);assert.equal(s.calls[1].headers.get('authorization'),'Bearer synthetic-access');
 const grant=await s.store.invoke('getCredential',{id:'account',generation:account.generation});assert.equal(grant.refreshToken,undefined);assert.equal(grant.expiresAtMs,undefined);await assert.rejects(s.engine.completeAuthorization({principalId:'owner',providerId:'intervals',state:flow.searchParams.get('state'),code:'replay'}),is('forbidden'));
});
test('registered public OAuth omits client secret but requires S256 and a stable separate host sealing key',async t=>{
 assert.throws(()=>createIntervalsProvider(opts({authentication:{kind:'oauth2',clientId:'public-app',redirectUri:'http://127.0.0.1:4999/callback'}})),is('invalid-input'));
 const s=await setup(t,{authentication:{kind:'oauth2',clientId:'public-app',redirectUri:'http://127.0.0.1:4999/callback',credentialBindingKey:randomBytes(32)}});await s.link();assert.equal(s.calls[0].params.has('client_secret'),false);assert.ok(s.calls[0].params.has('code_verifier'));
});
test('OAuth rejects write/unknown/missing scope, wrong token type and token/profile subject mismatch',async t=>{
 for(const extra of [{scope:'ACTIVITY:WRITE,SETTINGS:READ'},{scope:'SETTINGS:READ,UNKNOWN:READ'},{scope:undefined},{token_type:'Basic'},{athlete:{id:'i7'}}]){const s=await setup(t,{authentication:oauth},c=>c.path==='/api/oauth/token'?token(extra):normal(c));await assert.rejects(s.link(),CloudError);}
});
test('host sealing prevents tampered token, scope, expiry and grant metadata from gaining capabilities',async t=>{
 const s=await setup(t,{authentication:oauth}),a=await s.link(),c=await s.store.invoke('getCredential',{id:'account',generation:a.generation});
 for(const forged of [{...c,accessToken:'other'},{...c,scopes:['SETTINGS:READ']},{...c,expiresAtMs:NOW+60000},{...c,providerData:{...c.providerData,athlete:{id:'i7'}}}])await assert.rejects(s.provider.verify({credential:forged,target:target(),nowMs:NOW,request:async()=>assert.fail(),signal:new AbortController().signal,deferRequestsUntil:async()=>{}}),is('forbidden'));
});
test('partial OAuth grants block only unavailable branches; a forged expected user cannot change the token subject',async t=>{
 const s=await setup(t,{authentication:oauth},c=>c.path==='/api/oauth/token'?token({scope:'SETTINGS:READ'}):normal(c));await s.link();await assert.rejects(s.sync('activities'),is('forbidden'));assert.equal((await s.sync('profile'))[0].code,'ok');
});
test('all fifteen opt-in polling branches preserve exact IDs, source, calendar, HRV and raw irregular channels',async t=>{
 const s=await setup(t,{streamTypes:['time','raw_watts','latlng']});await s.link();assert.equal(Object.keys(s.provider.metrics).length,15);for(const metric of Object.keys(s.provider.metrics)){const jobs=await s.sync(metric);assert.ok(jobs.every(j=>j.code==='ok'),metric+':'+JSON.stringify(jobs));}
 const result=(await s.read('activities'))[0];assert.equal(result.id,ACT);assert.equal(result.data.route_id,'9007199254740999');assert.equal(result.data.average_heartrate,0);assert.equal(result.source.targetUserId,'participant');assert.equal(result.source.providerUserId,USER);assert.equal(result.observedTimeMs,Date.UTC(2026,9,21));assert.equal(result.data.start_date_local,'2026-10-20T18:00:00');
 const w=(await s.read('wellness'))[0];assert.equal(w.observedTimeMs,undefined);assert.equal(w.data.hrv,52.5);assert.equal(w.data.hrvSDNN,62.5);assert.equal(w.data.sleepSecs,28800);assert.equal(w.data.CustomField.raw,7);
 const raw=(await s.read('activity-streams'))[0].data.response;assert.deepEqual(raw[0].data,[0,1,3,3]);assert.deepEqual(raw[1].data2,[1,2,3,4]);assert.equal(raw[1].data[2],null);assert.deepEqual(raw[0].anomalies,[{start:1,end:2}]);assert.equal((await s.read('calendar'))[0].observedTimeMs,undefined);
 assert.equal(s.calls.filter(c=>c.path==='/api/v1/activity/'+ACT).length,3); // details + intervals/streams fresh parents, no duplicate parents
 const query=s.calls.find(c=>c.path.endsWith('/streams')).query;assert.equal(query.get('types'),'time,raw_watts,latlng');assert.equal(query.get('includeDefaults'),'false');
});
test('default acquisition does not fetch expensive streams or follow connection flags into other accounts',async t=>{
 const s=await setup(t);assert.equal(s.provider.metrics['activity-streams'],undefined);await s.link();await s.sync('connections');assert.equal(s.calls.length,2);assert.equal((await s.read('connections'))[0].data.garmin_health_connected,true);
});
test('known credentials and bearer invitations are removed while unknown health fields and shared authors remain',async t=>{
 const s=await setup(t);await s.link();await s.sync('profile');await s.sync('library-folders');await s.sync('library-workouts');const p=(await s.read('profile'))[0].data;assert.equal(p.icu_api_key,undefined);assert.equal(p.icu_friend_invite_token,undefined);assert.equal(p.future.retained,null);assert.equal(p.custom_items[0].code,'never execute this source');const f=(await s.read('library-folders'))[0].data[0];assert.equal(f.shareToken,undefined);assert.equal(f.athlete_id,'shared-author');assert.ok(s.calls.every(c=>!c.path.includes('/shared-author/')));
});
test('saturated multi-day activity windows split before committing; dense same-day timestamps split without boundary skips',async t=>{
 const rows=[activity({id:ACT,start_date_local:'2026-10-20T00:00:00'}),activity({id:OTHER,start_date_local:'2026-10-20T12:00:00'}),activity({id:'i43',start_date_local:'2026-10-20T23:59:59'})];
 const s=await setup(t,{},c=>c.path==='/api/v1/athlete/0/activities'?rows.filter(r=>inRange(r,c.query)).slice(0,Number(c.query.get('limit'))):normal(c));await s.link();const jobs=await s.sync('activities');assert.ok(jobs.every(j=>j.code==='ok'));assert.equal((await s.read('activities')).length,3);const calls=s.calls.filter(c=>c.path.endsWith('/activities'));assert.ok(calls.some(c=>c.query.get('oldest').includes('T')));assert.ok(calls.every(c=>c.query.get('limit')==='3'));assert.equal((await s.read('activities')).find(r=>r.id===ACT).data.start_date_local,'2026-10-20T00:00:00');
});
test('unsplittable same-second activity density fails visibly rather than dropping identical timestamps',async t=>{
 const rows=[ACT,OTHER,'i43'].map(k=>activity({id:k}));const s=await setup(t,{},c=>c.path.endsWith('/activities')?rows.filter(r=>inRange(r,c.query)):normal(c));await s.link();const jobs=await s.sync('activities');assert.ok(jobs.some(j=>j.code==='capacity'));assert.equal((await s.read('activities')).length,0);
});
test('saturated one-day calendar fails visibly; daily wellness cannot be silently clipped',async t=>{
 for(const metric of ['calendar','wellness']){const s=await setup(t,{},c=>c.path.endsWith(metric==='calendar'?'/events':'/wellness')?Array.from({length:3},(_,i)=>metric==='calendar'?{...event,id:i+1}:{...wellness,id:'2026-10-'+(18+i)}):normal(c));await s.link();assert.ok((await s.sync(metric)).some(j=>j.code==='capacity'||j.code==='protocol'));assert.equal((await s.read(metric)).length,0);}
});
test('date windows checkpoint discovery before detail calls and retry a pending ID without rescanning history',async t=>{
 let once=true;const s=await setup(t,{},c=>{if(c.path==='/api/v1/activity/'+ACT&&once){once=false;return new Response('{}',{status:500});}return normal(c);});await s.link();const first=await s.sync('activity-details');assert.equal(first.at(-1).code,'transient');s.clock.now+=2000;assert.equal((await s.engine.runDue())[0].code,'ok');assert.equal(s.calls.filter(c=>c.path.endsWith('/activities')).length,1);assert.equal((await s.read('activity-details')).length,1);
});
test('overlap scans use completed cycle start; periodic full scans restore the configured history boundary',async t=>{
 const s=await setup(t,{historyStart:'2026-10-01',overlapDays:2,windowDays:30});await s.link();await s.sync('activities');s.clock.now+=60000;await s.sync('activities');assert.equal(s.calls.at(-1).query.get('oldest'),'2026-10-19T00:00:00');s.clock.now+=86400000;await s.sync('activities');assert.equal(s.calls.at(-1).query.get('oldest'),'2026-10-01T00:00:00');
});
test('bounded history caps and malformed/out-of-window/duplicate rows cannot commit a false checkpoint',async t=>{
 for(const [config,handler,code]of [[{windowDays:1,maxWindowsPerCycle:1},undefined,'capacity'],[{},c=>c.path.endsWith('/activities')?[activity(),activity()]:normal(c),'protocol'],[{},c=>c.path.endsWith('/activities')?[activity({start_date_local:'2000-01-01T00:00:00'})]:normal(c),'protocol'],[{},c=>c.path.endsWith('/activities')?{}:normal(c),'protocol']]){const s=await setup(t,config,handler);await s.link();assert.ok((await s.sync('activities')).some(j=>j.code===code));}
});
test('targeted object work reads one authenticated object, preserves history and requires enqueue permission',async t=>{
 const s=await setup(t);await s.link();await s.sync('activities');s.clock.now+=60000;const before=s.calls.length;assert.equal((await s.exact('activities'))[0].code,'ok');assert.equal(s.calls.length-before,1);await assert.rejects(s.engine.enqueueObject({...auth,principalId:'other',metric:'activities',objectId:ACT}),is('forbidden'));await assert.rejects(s.engine.enqueueObject({...auth,metric:'profile',objectId:USER}),is('forbidden'));await s.sync('activities');assert.equal(s.calls.at(-1).query.get('oldest'),'2026-10-20T00:00:00');
});
test('authenticated404 can tombstone;403 and restricted Strava stubs cannot impersonate deletion',async t=>{
 for(const response of [()=>new Response('{}',{status:404}),()=>new Response('{}',{status:403}),()=>({id:ACT,source:'STRAVA'})]){let changed=false;const s=await setup(t,{},c=>changed&&c.path==='/api/v1/activity/'+ACT?response():normal(c));await s.link();await s.exact('activities');changed=true;const jobs=await s.exact('activities'),row=(await s.read('activities'))[0];if(jobs[0].code==='ok')assert.equal(row.deleted,true);else{assert.equal(jobs[0].code,'forbidden');assert.equal(row.deleted,undefined);}}
});
test('missing streams retain availability while a missing parent confirms deletion',async t=>{
 let parentGone=false;const s=await setup(t,{streamTypes:['time']},c=>c.path.endsWith('/streams')||parentGone&&c.path==='/api/v1/activity/'+ACT?new Response('{}',{status:404}):normal(c));await s.link();await s.exact('activity-streams');assert.equal((await s.read('activity-streams'))[0].data.availability,'unavailable');parentGone=true;await s.exact('activity-streams');assert.equal((await s.read('activity-streams'))[0].deleted,true);
});
test('cross-subject activity and calendar responses fail even when the personal key has broader upstream access',async t=>{
 for(const metric of ['activities','calendar','activity-details']){const s=await setup(t,{},c=>metric==='calendar'&&c.path.endsWith('/events')?[{...event,athlete_id:'i7'}]:metric==='activities'&&c.path.endsWith('/activities')?[activity({icu_athlete_id:'i7'})]:metric==='activity-details'&&c.path==='/api/v1/activity/'+ACT?activity({icu_athlete_id:'i7'}):normal(c));await s.link();assert.ok((await s.sync(metric)).some(j=>j.code==='forbidden'));assert.equal((await s.read(metric)).length,0);}
});
test('wellness and calendar exact checks use fixed own routes and preserve local dates without invented midnight',async t=>{
 const s=await setup(t);await s.link();await s.exact('wellness','2026-10-20');await s.exact('calendar','7');assert.equal((await s.read('wellness'))[0].id,'2026-10-20');assert.equal((await s.read('calendar'))[0].observedTimeMs,undefined);
});
test('rolling/daily quota pairs parse exactly and successful exhausted responses defer later work',async t=>{
 assert.equal(parseIntervalsRateHeaders({'X-RateLimit-Limit':'2500,5000','X-RateLimit-Remaining':'0,4000'},NOW).notBeforeMs,NOW+900000);assert.equal(parseIntervalsRateHeaders({'x-ratelimit-limit':'2500,5000','x-ratelimit-remaining':'4,0'},NOW).notBeforeMs,Date.UTC(2026,9,22));assert.equal(parseIntervalsRateHeaders({'x-ratelimit-limit':'oops','x-ratelimit-remaining':'0,0'},NOW),null);
 let exhausted=false;const s=await setup(t,{},c=>exhausted&&c.path==='/api/v1/athlete/0'?Response.json(profile,{headers:{'x-ratelimit-limit':'2500,5000','x-ratelimit-remaining':'0,4000'}}):normal(c));await s.link();exhausted=true;await s.sync('profile');const before=s.calls.length;assert.deepEqual(await s.sync('gear'),[]);assert.equal(s.calls.length,before);s.clock.now+=900000;assert.equal((await s.engine.runDue())[0].code,'ok');
});
test('HTTP429 Retry-After persists the app gate;401 surfaces reauthorization without fabricated refresh',async t=>{
 for(const status of [429,401]){let fail=false;const s=await setup(t,{},c=>fail&&c.path==='/api/v1/athlete/0'?new Response('{}',{status,headers:{'retry-after':'120'}}):normal(c));await s.link();fail=true;const jobs=await s.sync('profile');assert.equal(jobs[0].code,status===429?'rate-limited':'reauthorization-required');if(status===429){const before=s.calls.length;await s.engine.runDue();assert.equal(s.calls.length,before);}}
});
test('public client validates raw typed parameters, exact int64 IDs, array paths, enums and comma/JSON filter encoding',async()=>{
 const calls=[],client=createIntervalsDataClient({authentication:{kind:'api-key',apiKey:'synthetic-key'},providerUserId:USER,request:async input=>{calls.push(input);return {data:[],headers:{}};}});
 await client.read('getAthleteRoute',{route_id:'9007199254740999',includePath:true});assert.equal(new URL(calls.at(-1).url).pathname,'/api/v1/athlete/0/routes/9007199254740999');
 await client.read('getActivities',{ids:[ACT,OTHER],intervals:true});assert.ok(calls.at(-1).url.includes(encodeURIComponent(ACT+','+OTHER)));
 await client.read('listAthletePowerCurves',{type:'Ride',curves:['42d','s0'],filters:[{field_id:'indoor',operator:'eq',value:true}]});const q=new URL(calls.at(-1).url).searchParams;assert.equal(q.get('curves'),'42d,s0');assert.deepEqual(JSON.parse(q.get('filters')),[{field_id:'indoor',operator:'eq',value:true}]);assert.equal(q.has('f1'),false);
 const before=calls.length;for(const [op,input]of [['getAthlete',{id:'i7'}],['listActivities',{oldest:'2026-02-30'}],['getAthleteRoute',{route_id:9007199254740999}],['getActivityStreams',{id:'../escape'}],['listAthletePowerCurves',{type:'NotASport'}],['getIntervalStats',{id:ACT,start_index:5,end_index:1}],['findBestEfforts',{id:ACT,stream:'watts'}],['getActivities',{ids:[]}],['getSettings',{deviceClass:'../x'}]])await assert.rejects(client.read(op,input),CloudError);assert.equal(calls.length,before);
});
test('64 fixed JSON read operations are implemented; nine excluded GETs cannot be invoked by passing an operation name',async()=>{
 const audit=JSON.parse(await readFile(new URL('../evidence/coverage/intervals-coverage.json',import.meta.url))),calls=[];
 assert.equal(audit.counts.schemaOperations,149);assert.equal(Object.keys(intervalsRoutes).length,70);
 const client=createIntervalsDataClient({authentication:{kind:'api-key',apiKey:'synthetic'},providerUserId:USER,request:async input=>{calls.push(input);const u=new URL(input.url);return {data:u.pathname==='/api/v1/athlete/0'?profile:u.pathname==='/api/v1/activity/'+ACT?activity():u.pathname.endsWith('/events/1')?{...event,id:1}:[],headers:{}};}});
 for(const [op,r]of Object.entries(intervalsRoutes)){if(r.kind!=='json'||op==='getAthleteSummary')continue;const input={};for(const[name,p]of Object.entries(r.parameters))if(p.required){input[name]=p.type==='integer'||p.type==='number'?1:p.type==='array'?['time']:name==='id'?ACT:name==='date'||name==='oldest'||name==='newest'||name==='start'||name==='end'?'2026-10-20':p.values?.[0]??'Ride';}if(op==='getActivities')input.ids=[ACT];if(op==='findBestEfforts')input.duration=60;await client.read(op,input);}
 for(const op of ['calcDistanceEtc','listAthletes','listGroups','listActivityMessages','__proto__','toString'])await assert.rejects(client.read(op,{}),is('invalid-input'));
 assert.ok(calls.every(c=>new URL(c.url).origin==='https://intervals.icu'&&!c.url.includes('{')));
});
test('athlete summary is bearer-only and validates each returned subject rather than exposing coached users',async()=>{
 const make=auth=>createIntervalsDataClient({authentication:auth,providerUserId:USER,request:async()=>({data:[{athlete_id:USER,time:60}],headers:{}})});
 await assert.rejects(make({kind:'api-key',apiKey:'synthetic'}).read('getAthleteSummary',{}),is('forbidden'));assert.equal((await make({kind:'oauth2',accessToken:'synthetic',scopes:intervalsReadScopes}).read('getAthleteSummary',{})).data[0].time,60);
});
test('all six byte-only routes and JSON CSV extensions use fixed URLs, fresh activity ownership and copied bounded bytes',async()=>{
 const calls=[],backing=new Uint8Array([1,2,3]);const file=createIntervalsFileClient({authentication:{kind:'api-key',apiKey:'synthetic'},providerUserId:USER,request:async()=>({data:activity(),headers:{}}),requestBytes:async input=>{calls.push(input);return {bytes:backing,contentType:'application/octet-stream'};}});
 for(const [op,input,format]of [['downloadActivityFile',{id:ACT}],['downloadActivitiesAsCSV',{}],['downloadActivityGpxFile',{id:ACT,hr:false}],['downloadActivityFitFile',{id:ACT,power:false}],['downloadWorkouts',{ext:'fit',oldest:'2026-10-20',newest:'2026-10-21'}],['downloadWorkout_1',{eventId:7},'zwo'],['getActivityStreams',{id:ACT},'csv'],['listWellnessRecords',{oldest:'2026-10-20'},'csv']]){const result=await file.download(op,input,format);assert.deepEqual(result.bytes,backing);assert.notEqual(result.bytes,backing);assert.equal(new URL(calls.at(-1).url).origin,'https://intervals.icu');}
 assert.ok(calls.some(c=>c.url.endsWith('/events/7/download.zwo')));assert.ok(calls.some(c=>c.url.endsWith('/streams.csv')));const count=calls.length;await assert.rejects(file.download('getAthlete',{}),is('invalid-input'));await assert.rejects(file.download('downloadWorkout_1',{eventId:7},'csv'),is('invalid-input'));assert.equal(calls.length,count);
});
test('file client rejects foreign/restricted parents, redirects disguised as input and over-limit buffers',async()=>{
 for(const parent of [activity({icu_athlete_id:'i7'}),{id:ACT},activity({source:'STRAVA'})]){const client=createIntervalsFileClient({authentication:{kind:'api-key',apiKey:'synthetic'},providerUserId:USER,request:async()=>({data:parent,headers:{}}),requestBytes:async()=>assert.fail()});await assert.rejects(client.download('downloadActivityFile',{id:ACT}),is('forbidden'));}
 const file=createIntervalsFileClient({authentication:{kind:'api-key',apiKey:'synthetic'},request:async()=>assert.fail(),maxResponseBytes:2,requestBytes:async()=>({bytes:new Uint8Array(3),contentType:'application/octet-stream'})});await assert.rejects(file.download('downloadActivitiesAsCSV',{}),is('capacity'));
});
test('remote revoke is an explicit DELETE with empty acknowledgement, separate from local retention/purge',async t=>{
 const calls=[];await revokeIntervalsAccess({accessToken:'synthetic',request:async input=>{calls.push(input);return {data:null,headers:{}};}});assert.equal(calls[0].method,'DELETE');assert.equal(calls[0].url,'https://intervals.icu/api/v1/disconnect-app');assert.equal(calls[0].allowEmptyResponse,true);
 const s=await setup(t);await s.link();await s.sync('activities');const before=s.calls.length;await s.engine.disconnect(auth);assert.equal(s.calls.length,before);assert.equal((await s.read('activities')).length,1);assert.equal((await s.engine.purgeAccount(auth)).records,1);assert.equal((await s.store.invoke('stats',{})).records,0);
});
test('body-secret callback hints preserve exact IDs but never expose payloads or establish deletion/ownership',async()=>{
 const body=new TextEncoder().encode(JSON.stringify({secret:'synthetic-hook',events:[{athlete_id:USER,type:'ACTIVITY_UPLOADED',timestamp:'2026-10-21T12:00:00Z',activity:{id:ACT,secretHealth:'not returned'}},{athlete_id:USER,type:'CALENDAR_UPDATED',timestamp:'2026-10-21T12:00:00Z',events:[{id:7}],deleted_events:[8]}]}));
 const hints=await parseIntervalsWebhookHints(body,{secret:'synthetic-hook',nowMs:NOW});assert.equal(hints[0].authoritative,false);assert.equal(hints[0].authentication,'body-shared-secret');assert.deepEqual(hints[0].objectIds,[ACT]);assert.deepEqual(hints[1].objectIds,['7','8']);assert.equal(hints[0].activity,undefined);assert.equal(JSON.stringify(hints).includes('synthetic-hook'),false);
 for(const options of [{secret:'wrong',nowMs:NOW},{secret:'synthetic-hook',nowMs:NOW+86400000},{secret:'synthetic-hook',nowMs:NOW-120000}])await assert.rejects(parseIntervalsWebhookHints(body,options),is('forbidden'));
 await assert.rejects(parseIntervalsWebhookHints(new Uint8Array(65537),{secret:'synthetic-hook',nowMs:NOW}),is('capacity'));
});
test('shared-secret callbacks are not registered as authoritative engine webhooks',async t=>{
 const s=await setup(t);assert.equal(s.provider.verifyWebhook,undefined);await s.link();const stats=await s.store.invoke('stats',{});assert.equal(stats.events,0);
});
test('oversized raw activity streams fail the bounded engine rather than truncating or dropping secondary channels',async t=>{
 const s=await setup(t,{streamTypes:['time','watts']},c=>c.path.endsWith('/streams')?[{type:'watts',data:Array.from({length:70000},(_,i)=>i)}]:normal(c));await s.link();assert.ok((await s.sync('activity-streams')).some(j=>j.code==='protocol'||j.code==='capacity'));assert.equal((await s.read('activity-streams')).length,0);
});
test('public OAuth helper requires a verifier before any request and omits secrets for registered public apps',async()=>{
 const calls=[],client=createIntervalsOAuthClient({clientId:'synthetic-public',redirectUri:'http://localhost:4999/callback'}),request=async input=>{calls.push(input);return {data:token(),headers:{}};};await assert.rejects(client.exchange({request,code:'synthetic',verifier:'short'}),is('forbidden'));assert.equal(calls.length,0);const result=await client.exchange({request,code:'synthetic',verifier:'a'.repeat(43)});assert.equal(result.refreshToken,undefined);assert.equal(new URLSearchParams(calls[0].body).has('client_secret'),false);
});
test('fractional-second activities at midnight and split boundaries remain covered by overlapping timestamp windows',async t=>{
 const rows=[activity({id:ACT,start_date_local:'2026-10-20T00:00:00.500'}),activity({id:OTHER,start_date_local:'2026-10-20T12:00:00.500'}),activity({id:'i43',start_date_local:'2026-10-20T23:59:59.500'})];
 const s=await setup(t,{},c=>{if(!c.path.endsWith('/activities'))return normal(c);const parse=(v,end)=>Date.parse(v+(v.length===10?(end?'T23:59:59.999Z':'T00:00:00Z'):'Z'));const from=parse(c.query.get('oldest'),false),to=parse(c.query.get('newest'),true);return rows.filter(r=>{const n=Date.parse(r.start_date_local+'Z');return n>=from&&n<=to;}).slice(0,Number(c.query.get('limit')));});await s.link();assert.ok((await s.sync('activities')).every(j=>j.code==='ok'));const saved=await s.read('activities');assert.equal(saved.length,3);assert.equal(saved.find(r=>r.id==='i43').data.start_date_local,'2026-10-20T23:59:59.500');
});
test('collection disappearance never creates a deletion during a full reconciliation',async t=>{
 let missing=false;const s=await setup(t,{},c=>missing&&c.path.endsWith('/activities')?[]:normal(c));await s.link();await s.sync('activities');missing=true;s.clock.now+=86400000;await s.sync('activities');assert.equal((await s.read('activities'))[0].deleted,undefined);
});
test('an unadvertised expiring or refresh grant fails explicitly until that new lifecycle is implemented',async()=>{
 const client=createIntervalsOAuthClient({clientId:'synthetic-public',redirectUri:'https://host.invalid/callback'});for(const extra of [{expires_in:3600},{refresh_token:'synthetic-refresh'}])await assert.rejects(client.exchange({code:'synthetic',verifier:'a'.repeat(43),request:async()=>({data:token(extra),headers:{}})}),is('protocol'));
});
test('pending history resumes across coordinator recreation with the same encrypted store',async t=>{
 const s=await setup(t);await s.link();await s.engine.enqueue({...auth,metric:'activity-details'});assert.equal((await s.engine.runDue({maxJobs:1}))[0].code,'ok');await s.engine.stop();const calls=[];
 const resumed=createCloudEngine({providers:[s.provider],store:s.store,clock:()=>NOW,authorize(){},fetch:async(url,init)=>{const u=new URL(url);calls.push(u.pathname);return Response.json(normal({path:u.pathname,query:u.searchParams}));}});t.after(()=>resumed.stop());assert.equal((await resumed.runDue())[0].code,'ok');assert.deepEqual(calls,['/api/v1/activity/'+ACT]);assert.equal((await resumed.read({...auth,metric:'activity-details'})).records[0].id,ACT);
});
test('restricted own-list stubs remain marked while unrelated authorized activity details continue',async t=>{
 const s=await setup(t,{},c=>c.path.endsWith('/activities')?[{id:OTHER},activity()]:normal(c));await s.link();assert.ok((await s.sync('activity-details')).every(j=>j.code==='ok'));const rows=await s.read('activity-details');assert.equal(rows.length,2);assert.equal(rows.find(r=>r.id===OTHER).data.availability,'restricted-or-incomplete');assert.equal(rows.find(r=>r.id===ACT).data.icu_athlete_id,USER);assert.equal(s.calls.some(c=>c.path==='/api/v1/activity/'+OTHER),false);
});
