// Offline fixture: actual coordinator/encrypted SQLite worker; synthetic wire responses, no network or disk records.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createCloudEngine} from 'health-codec/cloud';
import {createNodeCloudStore} from 'health-codec/cloud/node';
import {createRideWithGpsProvider} from 'health-codec/cloud/ridewithgps';
const user='101',id='202';let now=Date.UTC(2026,9,21,12),requests=0,revision=1,changed=false;
const trip=()=>({id,user_id:user,departed_at:'2026-10-21T05:00:00-07:00',time_zone:'America/Los_Angeles',device:'Synthetic recorder',track_points:[{t:0,h:0,p:0,k:false},{t:1792584000,h:140,p:200,k:true},{t:1792584000,h:null,p:205,m:true,future:{quality:null}}],futureRevision:revision});
const page=(root,rows)=>({[root]:rows,meta:{pagination:{record_count:rows.length,page_count:1,page_size:50,next_page_url:null}}});
const provider=createRideWithGpsProvider({authentication:{kind:'personal-token',apiKey:'synthetic-api-key'},rate:{app:[{limit:1000,windowMs:60000}]}}),store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)});
const engine=createCloudEngine({providers:[provider],store,clock:()=>now,authorize({principalId,target}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('Fixture denied');},fetch:async url=>{
 requests++;const u=new URL(url);assert.equal(u.origin,'https://ridewithgps.com');const path=u.pathname;let data;
 if(path==='/api/v1/users/current.json')data={user:{id:user,name:'Synthetic rider'}};
 else if(path==='/api/v1/sync.json')data={items:changed&&u.searchParams.get('assets')==='trips'?[{item_type:'trip',item_id:id,item_user_id:user,item_url:'https://ridewithgps.com/trips/'+id+'.json',action:'updated',datetime:new Date(now).toISOString(),collection:null}]:[],meta:{rwgps_datetime:new Date(now).toISOString(),next_sync_url:'https://ridewithgps.com/api/v1/sync.json'}};
 else if(path==='/api/v1/trips.json')data=page('trips',[trip()]);
 else if(path==='/api/v1/trips/'+id+'.json')data={trip:trip()};
 else if(path==='/api/v1/routes.json')data=page('routes',[]);
 else if(path==='/api/v1/collections/pinned.json')data={collection:{id:3,user_id:user,routes:[{id:7,user_id:8}],trips:[]}};
 else if(path==='/api/v1/collections.json')data={collections:[]};
 else if(path==='/api/v1/events.json')data=page('events',[]);
 else throw Error('Unexpected fixture path');return Response.json(data);
}});
try{
 const target={id:'fixture-account',providerId:'ridewithgps',environment:'production',ownerId:'owner',targetUserId:'participant',providerUserId:user},auth={principalId:'owner',accountId:target.id};
 await engine.link({principalId:'owner',target,credential:{kind:'personal-token',accessToken:'synthetic-auth-token',scopes:['user']}});
 for(const metric of Object.keys(provider.metrics)){await engine.enqueue({...auth,metric});assert.ok((await engine.runDue()).every(j=>j.code==='ok'),metric);}
 const row=(await engine.read({...auth,metric:'trips'})).records[0];assert.equal(row.observedTimeMs,now);assert.equal(row.data.track_points[0].h,0);assert.equal(row.data.track_points[2].h,null);assert.equal(row.data.track_points[1].t,row.data.track_points[2].t);
 now+=3600000;changed=true;revision=2;const before=requests;await engine.enqueue({...auth,metric:'trips'});assert.ok((await engine.runDue()).every(j=>j.code==='ok'));assert.equal(requests-before,2);assert.equal((await engine.read({...auth,metric:'trips'})).records[0].data.futureRevision,2);
 const purged=await engine.purgeAccount(auth);assert.equal((await store.invoke('stats',{})).records,0);
 console.log(JSON.stringify({synthetic:true,networkRequests:0,simulatedRequests:requests,dataBranches:6,rawFlagsAndDuplicateClocksPreserved:true,incrementalUpdateRequests:2,purgedLiveRecords:purged.records,persistentHealthRecords:0}));
}finally{await engine.stop();await store.close();}
