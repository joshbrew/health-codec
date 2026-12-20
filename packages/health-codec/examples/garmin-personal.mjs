// Synthetic only: no real key, account, request or health record.
import {randomBytes} from 'node:crypto';
import {createCloudEngine} from '../dist/cloud/index.js';
import {createNodeCloudStore} from '../dist/cloud/node.js';
import {createGarminPersonalProvider,garminPersonalReadScope} from '../dist/cloud/garmin-personal.js';
const now=Date.UTC(2026,9,21,12),store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)});
const provider=createGarminPersonalProvider({historyStartDate:'2026-10-21'});
const token=Buffer.from('{}').toString('base64url')+'.'+Buffer.from(JSON.stringify({exp:now/1000+86400})).toString('base64url')+'.c2ln';
const engine=createCloudEngine({providers:[provider],store,clock:()=>now,authorize({principalId,target}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('Denied');},fetch:async url=>{
  const path=new URL(url).pathname;
  if(path.endsWith('/personal-api-key/token'))return new Response(token);
  return Response.json(path.endsWith('/settings')?{timeZone:'UTC'}:path.endsWith('/usersummary/daily')?{userProfileId:42}:{userProfilePK:42,heartRateValues:[[now,60],[now+1000,null]],quality:0});
}});
try{
  await engine.link({principalId:'owner',target:{id:'synthetic-garmin',providerId:'garmin-personal',ownerId:'owner',targetUserId:'self',environment:'production'},credential:{kind:'api-key',accessToken:'synthetic-only-key',scopes:[garminPersonalReadScope]}});
  await engine.enqueue({principalId:'owner',accountId:'synthetic-garmin',metric:'heart-rate'});
  const jobs=await engine.runDue(),data=await engine.read({principalId:'owner',accountId:'synthetic-garmin',metric:'heart-rate'});
  console.log({synthetic:true,jobs:jobs.map(j=>j.code),snapshots:data.records.length,rawSamples:data.records[0].data.response.heartRateValues});
}finally{await engine.stop();await store.close();}
