// Offline fixture: real coordinator and encrypted SQLite worker, no external requests or files.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createCloudEngine} from 'health-codec/cloud';
import {createNodeCloudStore} from 'health-codec/cloud/node';
import {createIntervalsProvider,intervalsReadScopes} from 'health-codec/cloud/intervals';
const user='i101',activityId='i202';let now=Date.UTC(2026,9,21,12),requests=0,revision=1;
const activity=()=>({id:activityId,icu_athlete_id:user,start_date_local:'2026-10-20T18:00:00',start_date:'2026-10-21T00:00:00Z',source:'UPLOAD',device_name:'Synthetic sensor',distance:5000,moving_time:1200,future:{revision}});
const provider=createIntervalsProvider({authentication:{kind:'api-key'},historyStart:'2026-10-20',futureCalendarDays:0,streamTypes:['time','raw_watts'],rate:{app:[{limit:1000,windowMs:60000}]}});
const store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)});
const engine=createCloudEngine({providers:[provider],store,clock:()=>now,authorize({principalId,target}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('Fixture denied');},fetch:async url=>{
 requests++;const u=new URL(url);assert.equal(u.origin,'https://intervals.icu');let data;const p=u.pathname;
 if(p==='/api/v1/athlete/0')data={id:user,name:'Synthetic athlete',icu_api_key:'synthetic-private-key'};
 else if(p==='/api/v1/athlete/0/activities')data=[activity()];
 else if(p==='/api/v1/activity/'+activityId)data=activity();
 else if(p.endsWith('/intervals'))data={id:activityId,icu_intervals:[{start_index:0,end_index:2}]};
 else if(p.endsWith('/streams'))data=[{type:'time',data:[0,1,3]},{type:'raw_watts',data:[0,null,205],data2:[1,2,3],anomalies:[{start:1,end:2}]}];
 else if(p.endsWith('/wellness'))data=[{id:'2026-10-20',hrv:52.5,hrvSDNN:62.5,sleepSecs:28800,restingHR:0,CustomField:7}];
 else if(p.endsWith('/events'))data=[{id:7,athlete_id:user,start_date_local:'2026-10-20T10:00:00',category:'WORKOUT'}];
 else if(p.endsWith('/connections'))data={id:user,garmin_health_connected:true};
 else if(p.endsWith('/training-plan'))data={id:7,name:'Synthetic plan'};
 else if(p.endsWith('/folders'))data=[{id:8,athlete_id:'shared-author',shareToken:'synthetic-bearer'}];
 else data=[];
 return Response.json(data);
}});
try{
 const target={id:'fixture-account',providerId:'intervals',environment:'production',ownerId:'owner',targetUserId:'participant',providerUserId:user},auth={principalId:'owner',accountId:target.id};
 await engine.link({principalId:'owner',target,credential:{kind:'api-key',accessToken:'synthetic-personal-key',scopes:intervalsReadScopes}});
 for(const metric of Object.keys(provider.metrics)){await engine.enqueue({...auth,metric});assert.ok((await engine.runDue()).every(j=>j.code==='ok'),metric);}
 const raw=(await engine.read({...auth,metric:'activity-streams'})).records[0].data.response;assert.deepEqual(raw[0].data,[0,1,3]);assert.equal(raw[1].data[1],null);assert.deepEqual(raw[1].data2,[1,2,3]);assert.equal((await engine.read({...auth,metric:'profile'})).records[0].data.icu_api_key,undefined);
 now+=3600000;revision=2;const before=requests;await engine.enqueueObject({...auth,metric:'activities',objectId:activityId});assert.equal((await engine.runDue())[0].code,'ok');assert.equal(requests-before,1);assert.equal((await engine.read({...auth,metric:'activities'})).records[0].data.future.revision,2);
 const purged=await engine.purgeAccount(auth);assert.equal((await store.invoke('stats',{})).records,0);
 console.log(JSON.stringify({synthetic:true,networkRequests:0,simulatedRequests:requests,dataBranches:Object.keys(provider.metrics).length,irregularStreamsPreserved:true,credentialFieldsRemoved:true,targetedRecheckRequests:1,purgedLiveRecords:purged.records,persistentHealthRecords:0}));
}finally{await engine.stop();await store.close();}
