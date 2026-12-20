// Offline fixture only: real cloud coordinator/encrypted SQLite worker, no external requests or disk files.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createCloudEngine} from 'health-codec/cloud';
import {createNodeCloudStore} from 'health-codec/cloud/node';
import {createWahooProvider,createWahooFileClient,readWahooPlan,wahooReadScopes} from 'health-codec/cloud/wahoo';
const now=Date.UTC(2026,9,21),user='9007199254740993',workoutId='9007199254740997';let requests=0;
const plan={id:12,user_id:user,file:{url:'https://cdn.wahooligan.com/synthetic/plan.json'},deleted:false};
const summary={id:13,user_id:user,heart_rate_avg:'145.50',work_accum:'342450.00',updated_at:'2026-10-21T00:00:00Z'};
const workout={id:workoutId,starts:'2026-10-20T18:00:00-06:00',plan_ids:[12],workout_summary:summary};
const provider=createWahooProvider({clientId:'synthetic-client',redirectUri:'https://host.example/wahoo',environment:'sandbox',credentialBindingKey:randomBytes(32),scopes:wahooReadScopes});
const store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)});
const engine=createCloudEngine({providers:[provider],store,clock:()=>now,authorize({target,principalId}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('fixture denied');},fetch:async url=>{
 requests++;const u=new URL(url);assert.equal(u.origin,'https://api.wahooligan.com');let data;
 if(u.pathname==='/oauth/token')data={access_token:'synthetic-access',refresh_token:'synthetic-refresh',token_type:'Bearer',expires_in:7200,scope:wahooReadScopes.join(' ')};
 else if(u.pathname==='/v1/user')data={id:user,height:'1.80',weight:'75.00'};
 else if(u.pathname==='/v1/workouts')data={workouts:[workout],page:Number(u.searchParams.get('page')),per_page:Number(u.searchParams.get('per_page')),total:1};
 else if(u.pathname.endsWith('/workout_summary'))data=summary;
 else if(u.pathname==='/v1/plans')data=[plan];
 else if(u.pathname==='/v1/routes')data=[{id:14,user_id:user,start_lat:0,distance:'20000.25'}];
 else if(u.pathname==='/v1/power_zones')data=[{id:15,user_id:user,ftp:250,zone_count:8}];
 else throw Error('Unexpected fixture route');return Response.json(data);
}});
try{
 const target={id:'fixture-account',providerId:'wahoo',environment:'sandbox',ownerId:'owner',targetUserId:'participant',providerUserId:user};
 const flow=new URL((await engine.beginAuthorization({principalId:'owner',target})).authorizationUrl);
 await engine.completeAuthorization({principalId:'owner',providerId:'wahoo',state:flow.searchParams.get('state'),code:'synthetic-code'});
 for(const metric of Object.keys(provider.metrics)){await engine.enqueue({principalId:'owner',accountId:target.id,metric});assert.ok((await engine.runDue()).every(j=>j.code==='ok'));}
 const records=(await engine.read({principalId:'owner',accountId:target.id,metric:'workout-summaries'})).records;
 assert.equal(records[0].data.summary.heart_rate_avg,'145.50');
 const storedPlan=(await engine.read({principalId:'owner',accountId:target.id,metric:'plans'})).records[0].data;
 const files=createWahooFileClient({allowedOrigins:['https://cdn.wahooligan.com'],authorizeFile:({kind})=>assert.equal(kind,'plan-json'),requestBytes:async()=>({bytes:new TextEncoder().encode(JSON.stringify({header:{name:'Synthetic plan',version:'1.0.0',ftp:250},intervals:[{exit_trigger_type:'time',exit_trigger_value:60,targets:[{type:'ftp',low:0.7,high:0.8}]}]})),contentType:'application/json'})});
 const parsed=readWahooPlan((await files.download(storedPlan,'plan-json')).bytes);assert.equal(parsed.intervals.length,1);
 const erased=await engine.purgeAccount({principalId:'owner',accountId:target.id});assert.equal((await store.invoke('stats',{})).records,0);
 console.log(JSON.stringify({synthetic:true,networkRequests:0,simulatedRequests:requests,dataBranches:6,ownerVerified:true,parsedPlanIntervals:1,purgedLiveRecords:erased.records,persistentHealthRecords:0}));
}finally{await engine.stop();await store.close();}
