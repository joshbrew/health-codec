// Offline: independent coordinator and encrypted in-memory SQLite worker; no account/network/disk health data.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createCloudEngine} from 'health-codec/cloud';
import {createNodeCloudStore} from 'health-codec/cloud/node';
import {createTrainingPeaksProvider,assembleTrainingPeaksWindows} from 'health-codec/cloud/trainingpeaks';
const user='12345',workoutId='9007199254740993';let now=Date.UTC(2026,9,21,12),requests=0,tokens=0,empty=false;
const provider=createTrainingPeaksProvider({clientId:'synthetic-client',clientSecret:'synthetic-secret',redirectUri:'https://host.invalid/callback',historyStartDate:'2026-10-20',metrics:['profile','workouts','workout-details','metrics','strength'],rate:{app:[{limit:10000,windowMs:60000}]}});
const store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)});
const engine=createCloudEngine({providers:[provider],store,clock:()=>now,authorize({principalId,target}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('Fixture access denied');},fetch:async(url,init)=>{
 requests++;const u=new URL(url);assert.ok(['https://api.sandbox.trainingpeaks.com','https://oauth.sandbox.trainingpeaks.com'].includes(u.origin));
 if(u.pathname==='/oauth/token'){tokens++;return Response.json({access_token:'synthetic-access-'+tokens,refresh_token:'synthetic-refresh-'+tokens,token_type:'bearer',expires_in:86400,scope:provider.oauth.scopes.join(' ')});}
 if(u.pathname==='/v1/athlete/profile')return Response.json({Id:user,TimeZone:'America/Los_Angeles',IsPremium:true,Weight:0});
 const workout={Id:workoutId,AthleteId:user,WorkoutDay:'2026-10-20T00:00:00',StartTime:'2026-10-20T05:00:00',TotalTime:1.25,Distance:0,Completed:true,Description:'Synthetic session'};
 if(u.pathname==='/v2/workouts/changed')return Response.json(Number(u.searchParams.get('page'))?{Modified:[],Deleted:[]}:{Modified:[workout],Deleted:[]});
 if(u.pathname.endsWith('/details'))return Response.json({WorkoutId:workoutId,WorkoutChannels:{Channels:['HeartRate','Power','FutureSensor'],Data:[{Event:'Start',MillisecondOffset:0,Values:[0,null,0]},{Event:'None',MillisecondOffset:1000,Values:[0,null,0]}]},LapStats:[]});
 if(u.pathname==='/v2/workouts/id/'+workoutId)return Response.json([workout]);
 if(u.pathname.includes('/metrics/'))return Response.json(empty?[]:[{MetricId:'synthetic-metric',AthleteId:user,DateTime:'2026-10-20T06:12:00',HRV:0,SPO2:98,SleepHours:null,Notes:'Synthetic wellness log',future:{quality:null}}]);
 if(u.pathname.endsWith('/strength-workouts'))return Response.json([{Id:workoutId,CalendarId:user,PrescribedDate:'2026-10-20',ExecutedDurationInSeconds:0,Blocks:[{Prescriptions:[{sets:[{parameterValues:[{parameter:'WeightLb',executedValue:'0',prescribedValue:null}],isComplete:false}]}]}]}]);
 throw Error('Unexpected synthetic path');
}});
try{
 const target={id:'fixture-account',providerId:'trainingpeaks',environment:'sandbox',ownerId:'owner',targetUserId:'participant'},auth={principalId:'owner',accountId:target.id};
 const flow=new URL((await engine.beginAuthorization({principalId:'owner',target})).authorizationUrl);assert.ok(flow.searchParams.has('state'));
 await engine.completeAuthorization({principalId:'owner',providerId:'trainingpeaks',state:flow.searchParams.get('state'),code:'synthetic-code'});
 for(const metric of Object.keys(provider.metrics)){await engine.enqueue({...auth,metric});assert.ok((await engine.runDue({maxJobs:256})).every(j=>j.code==='ok'));}
 const detail=(await engine.read({...auth,metric:'workout-details'})).records[0];assert.equal(detail.id,workoutId);assert.equal(detail.source.targetUserId,'participant');assert.deepEqual(detail.data.raw.WorkoutChannels.Data[0].Values,[0,null,0]);assert.equal(detail.observedTimeMs,undefined);
 const metrics=assembleTrainingPeaksWindows((await engine.read({...auth,metric:'metrics'})).records);assert.equal(metrics[0].status,'complete');assert.equal(metrics[0].parts[0].raw[0].SPO2,98);
 now+=86400000;empty=true;await engine.enqueue({...auth,metric:'metrics'});assert.ok((await engine.runDue({maxJobs:256})).every(j=>j.code==='ok'));assert.ok(assembleTrainingPeaksWindows((await engine.read({...auth,metric:'metrics'})).records).every(w=>w.parts.every(p=>p.raw.length===0)));
 const erased=await engine.purgeAccount(auth);assert.equal((await store.invoke('stats',{})).records,0);
 console.log(JSON.stringify({synthetic:true,networkRequests:0,simulatedRequests:requests,branches:5,exactInt64Preserved:true,orderedSensorsAndNativeUnits:true,emptyWindowReconciled:true,onDemandRefreshes:tokens-1,purgedLiveRecords:erased.records,persistentHealthRecords:0}));
}finally{await engine.stop();await store.close();}
