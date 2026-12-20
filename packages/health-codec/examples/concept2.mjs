// Offline fixture: real coordinator/SQLite worker, synthetic own-account history and no external requests/disk files.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createCloudEngine} from 'health-codec/cloud';
import {createNodeCloudStore} from 'health-codec/cloud/node';
import {createConcept2Provider,concept2ReadScopes} from 'health-codec/cloud/concept2';
const user='9007199254740993',resultId='9007199254740997';let now=Date.UTC(2026,9,21),requests=0,revision=1;
const result=()=>({id:resultId,user_id:user,date:'2026-10-20 18:00:00',timezone:'America/Denver',date_utc:'2026-10-21 00:00:00',time:12000,distance:5000,type:'rower',metadata:{data:{pm_version:5,firmware_version:707}},syntheticRevision:revision});
const provider=createConcept2Provider({environment:'sandbox',authentication:{kind:'personal-token'}}),store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)});
const engine=createCloudEngine({providers:[provider],store,clock:()=>now,authorize({principalId,target}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('fixture denied');},fetch:async url=>{
 requests++;const u=new URL(url);assert.equal(u.origin,'https://log-dev.concept2.com');let data;
 if(u.pathname==='/api/users/me')data={data:{id:user,logbook_privacy:'private'}};
 else if(u.pathname==='/api/users/me/results')data={data:[result()],meta:{pagination:{total:1,count:1,per_page:Number(u.searchParams.get('number')),current_page:1,total_pages:1,links:[]}}};
 else if(u.pathname.endsWith('/strokes'))data={data:[{t:0,d:0,p:0,spm:0,hr:0},{t:23,d:155,p:971,spm:35,hr:156},{t:0,d:0,p:971,spm:30,hr:140}]};
 else if(u.pathname.endsWith('/'+resultId))data={data:result()};else throw Error('Unexpected fixture path');return Response.json(data);
}});
try{
 const target={id:'fixture-account',providerId:'concept2',environment:'sandbox',ownerId:'owner',targetUserId:'participant',providerUserId:user};
 await engine.link({principalId:'owner',target,credential:{kind:'personal-token',accessToken:'synthetic-personal-token',scopes:concept2ReadScopes}});
 for(const metric of Object.keys(provider.metrics)){await engine.enqueue({principalId:'owner',accountId:target.id,metric});assert.ok((await engine.runDue()).every(j=>j.code==='ok'));}
 const strokes=(await engine.read({principalId:'owner',accountId:target.id,metric:'strokes'})).records[0].data.response.data;assert.deepEqual(strokes.map(x=>x.t),[0,23,0]);
 now+=3600000;revision=2;const before=requests;await engine.enqueueObject({principalId:'owner',accountId:target.id,metric:'results',objectId:resultId});await engine.runDue();assert.equal(requests-before,1);assert.equal((await engine.read({principalId:'owner',accountId:target.id,metric:'results'})).records[0].data.syntheticRevision,2);
 const purged=await engine.purgeAccount({principalId:'owner',accountId:target.id});assert.equal((await store.invoke('stats',{})).records,0);
 console.log(JSON.stringify({synthetic:true,networkRequests:0,simulatedRequests:requests,dataBranches:4,intervalResetPreserved:true,targetedRecheckRequests:1,purgedLiveRecords:purged.records,persistentHealthRecords:0}));
}finally{await engine.stop();await store.close();}
