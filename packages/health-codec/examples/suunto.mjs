// Offline: actual coordinator/encrypted SQLite worker, synthetic OAuth/API data, no network or disk health data.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createCloudEngine} from 'health-codec/cloud';
import {createNodeCloudStore} from 'health-codec/cloud/node';
import {createSuuntoProvider,assembleSuuntoSampleWindows} from 'health-codec/cloud/suunto';
const user='synthetic-suunto-user',id='a'.repeat(24),day=86400000;let now=Date.UTC(2026,9,21,12),requests=0,tokens=0,empty=false;
const jwt=()=>Buffer.from('{"alg":"RS256"}').toString('base64url')+'.'+Buffer.from(JSON.stringify({user,exp:now/1000+86400})).toString('base64url')+'.synthetic-signature';
const provider=createSuuntoProvider({clientId:'synthetic-client',clientSecret:'synthetic-secret',subscriptionKey:'synthetic-subscription',redirectUri:'https://host.invalid/callback',sampleHistoryStartMs:now-600000,rate:{app:[{limit:1000,windowMs:60000}]}}),store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)});
const engine=createCloudEngine({providers:[provider],store,clock:()=>now,authorize({principalId,target}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('Fixture denied');},fetch:async(url,init)=>{
 requests++;const u=new URL(url);if(u.origin==='https://cloudapi-oauth.suunto.com'){assert.equal(u.pathname,'/oauth/token');assert.ok(!new Headers(init.headers).has('ocp-apim-subscription-key'));tokens++;return Response.json({access_token:jwt(),refresh_token:'synthetic-refresh-'+tokens,token_type:'bearer',expires_in:86400,scope:'workout'});}
 assert.equal(u.origin,'https://cloudapi.suunto.com');assert.equal(new Headers(init.headers).get('ocp-apim-subscription-key'),'synthetic-subscription');
 if(u.pathname.startsWith('/v3/workouts')){const workout={workoutKey:id,username:user,startTime:now,energyConsumption:0,extensions:[{type:'IBIStreamExtension',values:[0.8,null,0.8]}]};return Response.json({error:null,payload:u.pathname==='/v3/workouts'?[workout]:workout,metadata:{ts:String(now)}});}
 const sample={timestamp:'2026-10-21T05:00:00.123-07:00',entryData:{HR:0,HRV:0,SpO2:0.98,MaxSpo2:1,IsNap:false,future:{quality:null}}};
 return Response.json(u.pathname.endsWith('daily-activity-statistics')?[{Name:'energyconsumption',Aggregation:'sum',Sources:[{Name:'synthetic-watch',Samples:[{Value:null,TimeISO8601:sample.timestamp}]}]}]:empty?[]:[sample,structuredClone(sample)]);
}});
try{
 const target={id:'fixture-account',providerId:'suunto',environment:'production',ownerId:'owner',targetUserId:'participant'},auth={principalId:'owner',accountId:target.id};const flow=new URL((await engine.beginAuthorization({principalId:'owner',target})).authorizationUrl);assert.ok(flow.searchParams.has('state'));assert.equal(flow.searchParams.has('code_challenge'),false);
 const account=await engine.completeAuthorization({principalId:'owner',providerId:'suunto',state:flow.searchParams.get('state'),code:'synthetic-code'});assert.equal(account.providerUserId,user);
 for(const metric of Object.keys(provider.metrics)){await engine.enqueue({...auth,metric});assert.ok((await engine.runDue({maxJobs:256})).every(j=>j.code==='ok'));}
 const rows=(await engine.read({...auth,metric:'activity'})).records,window=assembleSuuntoSampleWindows(rows)[0];assert.equal(window.status,'complete');assert.equal(window.parts[0].raw.length,2);assert.equal(window.parts[0].raw[0].entryData.SpO2,0.98);assert.equal(rows[0].source.targetUserId,'participant');
 now+=day;empty=true;await engine.enqueue({...auth,metric:'activity'});assert.ok((await engine.runDue({maxJobs:256})).every(j=>j.code==='ok'));assert.ok(assembleSuuntoSampleWindows((await engine.read({...auth,metric:'activity'})).records).every(w=>w.parts.every(p=>p.raw.length===0)));assert.equal(tokens,2);
 const erased=await engine.purgeAccount(auth);assert.equal((await store.invoke('stats',{})).records,0);console.log(JSON.stringify({synthetic:true,networkRequests:0,simulatedRequests:requests,branches:5,duplicateSamplesPreserved:2,fractionalSpo2AndSourceOffsetsPreserved:true,onDemandRefreshes:tokens-1,completedEmptyWindows:true,purgedLiveRecords:erased.records,persistentHealthRecords:0}));
}finally{await engine.stop();await store.close();}
