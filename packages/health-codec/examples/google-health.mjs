// Offline fixture: real coordinator/encrypted SQLite worker; no live Google account, network or disk health data.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createCloudEngine} from 'health-codec/cloud';
import {createNodeCloudStore} from 'health-codec/cloud/node';
import {createGoogleHealthProvider,assembleGoogleHealthWindows} from 'health-codec/cloud/google-health';
const scope=s=>'https://www.googleapis.com/auth/googlehealth.'+s+'.readonly',scopes=['activity_and_fitness','profile'].map(scope);
let now=Date.UTC(2026,9,21,12),requests=0,removed=false,tokenCount=0;
const provider=createGoogleHealthProvider({clientId:'synthetic-client',clientSecret:'synthetic-client-secret',redirectUri:'https://host.invalid/callback',scopes,dataTypes:['steps'],historyStart:'2026-10-21',rate:{app:[{limit:1000,windowMs:60000}]}}),store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)});
const engine=createCloudEngine({providers:[provider],store,clock:()=>now,authorize({principalId,target}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('Fixture denied');},fetch:async(url,init)=>{
 requests++;const u=new URL(url);if(u.origin==='https://oauth2.googleapis.com'){assert.equal(u.pathname,'/token');tokenCount++;return Response.json({access_token:'synthetic-access-'+tokenCount,refresh_token:'synthetic-refresh',token_type:'Bearer',scope:scopes.join(' '),expires_in:3600});}
 assert.equal(u.origin,'https://health.googleapis.com');assert.equal(new Headers(init.headers).get('authorization'),'Bearer synthetic-access-'+tokenCount);
 if(u.pathname.endsWith('/identity'))return Response.json({healthUserId:'health-123',legacyUserId:'legacy-migration-only'});
 if(u.pathname.endsWith('/profile'))return Response.json({name:'users/health-123/profile',future:null});
 const point={steps:{count:'0',interval:{startTime:'2026-10-21T00:00:00.000000001Z',endTime:'2026-10-21T00:01:00Z',startUtcOffset:'-25200s',endUtcOffset:'-25200s'}},dataSource:{platform:'FITBIT',device:{model:'Synthetic device'}},future:{quality:null}};
 return Response.json({dataPoints:removed?[]:[point,structuredClone(point)]});
}});
try{
 const target={id:'fixture-account',providerId:'google-health',environment:'production',ownerId:'owner',targetUserId:'participant'},auth={principalId:'owner',accountId:target.id};
 const flow=new URL((await engine.beginAuthorization({principalId:'owner',target})).authorizationUrl);assert.equal(flow.searchParams.get('code_challenge_method'),'S256');
 const account=await engine.completeAuthorization({principalId:'owner',providerId:'google-health',state:flow.searchParams.get('state'),code:'synthetic-code'});assert.equal(account.providerUserId,'health-123');
 for(const metric of Object.keys(provider.metrics)){await engine.enqueue({...auth,metric});assert.ok((await engine.runDue({maxJobs:256})).every(j=>j.code==='ok'));}
 const rows=(await engine.read({...auth,metric:'steps'})).records,window=assembleGoogleHealthWindows(rows)[0];assert.equal(window.status,'complete');assert.equal(window.points.length,2);assert.equal(window.points[0].steps.count,'0');assert.equal(window.points[0].steps.interval.startTime,'2026-10-21T00:00:00.000000001Z');assert.equal(rows[0].source.targetUserId,'participant');
 now+=3600000;removed=true;await engine.enqueue({...auth,metric:'steps'});assert.ok((await engine.runDue({maxJobs:256})).every(j=>j.code==='ok'));assert.equal(assembleGoogleHealthWindows((await engine.read({...auth,metric:'steps'})).records)[0].points.length,0);assert.equal(tokenCount,2);
 const purged=await engine.purgeAccount(auth);assert.equal((await store.invoke('stats',{})).records,0);
 console.log(JSON.stringify({synthetic:true,networkRequests:0,simulatedRequests:requests,branches:Object.keys(provider.metrics).length,duplicateUnnamedSamplesPreserved:2,nanosecondsAndProvenancePreserved:true,onDemandRefreshes:tokenCount-1,removedSamplesExcluded:true,purgedLiveRecords:purged.records,persistentHealthRecords:0}));
}finally{await engine.stop();await store.close();}
