// Offline: actual independent coordinator/encrypted SQLite worker, synthetic Sensor Bio API, no network/email/disk health data.
import assert from 'node:assert/strict';import {randomBytes}from'node:crypto';
import {createCloudEngine}from'health-codec/cloud';import {createNodeCloudStore}from'health-codec/cloud/node';
import {createBiostrapProvider,assembleBiostrapWindows,biostrapReadCapability}from'health-codec/cloud/biostrap';
const user='synthetic-user',day=86400000;let now=Date.UTC(2026,9,21,12),requests=0,empty=false;
const provider=createBiostrapProvider({authentication:{kind:'organization-key'},calendarTimeZone:'America/Los_Angeles',historyStartMs:now-60000,authorizeMember:member=>assert.equal(member,user),rate:{app:[{limit:10000,windowMs:60000}]}}),store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)});
const point={timestamp:now-1000,tz_offset_mins:-420,bpm:0,hrv:0,spo2:98,state:'manual',additional_biometrics:{arterial_health_score:0,pe:null},future:{quality:null}};
const engine=createCloudEngine({providers:[provider],store,clock:()=>now,authorize({principalId,target}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('Synthetic access denied');},fetch:async(url,init)=>{
 requests++;const u=new URL(url);assert.equal(u.origin,'https://api.sensorbio.com');assert.equal(new Headers(init.headers).get('authorization'),'APIKey synthetic-org-key');assert.equal(u.searchParams.get('user_id'),user);assert.equal(init.method,'GET');
 if(u.pathname==='/v1/user')return Response.json({data:{id:user,name:'Synthetic participant',height:0,weight:0,goals:{steps:0}}});
 if(u.pathname==='/v1/device-info')return Response.json({devices:[{type:'kairos_wristband',battery_percentage:0,last_data_uploaded_at_ts:now-1000,last_updated_at_tz_offset_mins:-420}]});
 if(u.pathname==='/v1/biometrics')return Response.json({data:empty||point.timestamp<=Number(u.searchParams.get('last-timestamp'))?[]:[point,structuredClone(point)],links:{next:''}});
 if(u.pathname==='/v1/sleep')return Response.json({data:[{deep_sleep_mins:0,stages:[],survey:{answers:[0,null]},biometrics:point,meta:{quality:0}}]});
 if(u.pathname==='/v1/scores')return Response.json({data:{sleep:0,recovery:null,activity:0,future:{quality:null}}});
 throw Error('Unexpected synthetic route');
}});
try{
 const target={id:'fixture-account',providerId:'biostrap',providerUserId:user,environment:'production',ownerId:'owner',targetUserId:'participant'},auth={principalId:'owner',accountId:target.id};await engine.link({principalId:'owner',target,credential:{kind:'organization-key',accessToken:'synthetic-org-key',scopes:[biostrapReadCapability]}});
 for(const metric of Object.keys(provider.metrics)){await engine.enqueue({...auth,metric});assert.ok((await engine.runDue({maxJobs:256})).every(j=>j.code==='ok'));}
 const records=(await engine.read({...auth,metric:'biometrics'})).records,windows=assembleBiostrapWindows(records),points=windows.flatMap(w=>w.parts.flatMap(p=>p.raw?.data??[]));assert.equal(points.length,2);assert.deepEqual(points[0],points[1]);assert.equal(points[0].spo2,98);assert.equal(points[0].hrv,0);assert.equal(records[0].source.targetUserId,'participant');assert.equal(records[0].observedTimeMs,undefined);
 now+=day;empty=true;await engine.enqueue({...auth,metric:'biometrics'});assert.ok((await engine.runDue({maxJobs:256})).every(j=>j.code==='ok'));assert.ok(assembleBiostrapWindows((await engine.read({...auth,metric:'biometrics'})).records).every(w=>w.status==='complete'&&w.parts.every(p=>p.raw.data.length===0)));
 const erased=await engine.purgeAccount(auth);assert.equal((await store.invoke('stats',{})).records,0);console.log(JSON.stringify({synthetic:true,networkRequests:0,emailOrExportRequests:0,sdkTokensMinted:0,simulatedRequests:requests,branches:5,duplicateReadingsPreserved:2,rawUnitsAndQuality:true,emptyWindowsReconciled:true,purgedLiveRecords:erased.records,persistentHealthRecords:0}));
}finally{await engine.stop();await store.close();}
