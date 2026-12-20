// Offline example: actual encrypted SQLite worker and coordinator; synthetic server data only.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createCloudEngine} from 'health-codec/cloud';
import {createNodeCloudStore} from 'health-codec/cloud/node';
import {createNightscoutProvider,nightscoutCollections} from 'health-codec/cloud/nightscout';
let now=Date.UTC(2026,9,21,12),modified=now-10000,glucose=0,deleted=false,requests=0;
const row=()=>({identifier:'synthetic-cgm',date:now-300000,srvModified:modified,sgv:glucose,units:'mg/dl',noise:0,filtered:120000,unfiltered:null,isValid:!deleted,future:{quality:null}});
const provider=createNightscoutProvider({serverUrl:'https://nightscout.invalid',rate:{app:[{limit:1000,windowMs:60000}]}}),store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)});
const engine=createCloudEngine({providers:[provider],store,clock:()=>now,authorize({principalId,target}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('Fixture denied');},fetch:async(url,init)=>{
 requests++;const u=new URL(url);assert.equal(u.origin,'https://nightscout.invalid');let result;
 if(u.pathname.startsWith('/api/v2/authorization/request/'))return Response.json({token:'synthetic.jwt.signature',sub:'caregiver-not-patient',iat:now/1000,exp:now/1000+3600});
 assert.equal(new Headers(init.headers).get('authorization'),'Bearer synthetic.jwt.signature');
 if(u.pathname==='/api/v3/lastModified')result={srvDate:now,collections:{entries:modified}};
 else if(u.pathname.includes('/history/'))result=u.pathname.startsWith('/api/v3/entries/')&&modified>Number(u.pathname.split('/').at(-1))?[row()]:[];
 else if(u.pathname==='/api/v3/entries/synthetic-cgm'){if(deleted)return new Response('',{status:410});result=row();}
 else result=u.pathname==='/api/v3/entries'&&!deleted?[row()]:[];
 return Response.json({status:200,result});
}});
try{
 const target={id:'fixture-account',providerId:'nightscout',environment:'production',ownerId:'owner',targetUserId:'participant'},auth={principalId:'owner',accountId:target.id};
 const account=await engine.link({principalId:'owner',target,credential:{kind:'personal-token',accessToken:'synthetic-subject-token',scopes:nightscoutCollections.map(c=>'api:'+c+':read')}});assert.ok(account.providerUserId.startsWith('ns-'));
 for(const metric of nightscoutCollections){await engine.enqueue({...auth,metric});assert.ok((await engine.runDue({maxJobs:256})).every(j=>j.code==='ok'));}
 const first=(await engine.read({...auth,metric:'entries'})).records[0];assert.equal(first.data.sgv,0);assert.equal(first.data.unfiltered,null);assert.equal(first.source.targetUserId,'participant');
 now+=300000;modified=now;glucose=101;let before=requests;await engine.enqueue({...auth,metric:'entries'});assert.ok((await engine.runDue({maxJobs:256})).every(j=>j.code==='ok'));const updateRequests=requests-before;assert.equal((await engine.read({...auth,metric:'entries'})).records[0].data.sgv,101);
 now+=300000;modified=now;deleted=true;await engine.enqueue({...auth,metric:'entries'});assert.ok((await engine.runDue({maxJobs:256})).every(j=>j.code==='ok'));assert.equal((await engine.read({...auth,metric:'entries'})).records[0].deleted,true);
 const erased=await engine.purgeAccount(auth);assert.equal((await store.invoke('stats',{})).records,0);
 console.log(JSON.stringify({synthetic:true,networkRequests:0,simulatedRequests:requests,dataBranches:5,rawFieldsAndOwnershipPreserved:true,updateRequests,authenticatedDeletionRecheck:true,purgedLiveRecords:erased.records,persistentHealthRecords:0}));
}finally{provider.clearSessions();await engine.stop();await store.close();}
