// Entirely synthetic: no API keys, external requests, real accounts or device data.
import assert from 'node:assert/strict';
import { randomBytes, createHmac } from 'node:crypto';
import { createCloudEngine } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';
import { createWhoopProvider, whoopScopes, whoopCollections } from 'health-codec/cloud/whoop';

const now = Date.UTC(2026,9,21,12), secret = 'synthetic-example-client-secret';
let clock = now;
const sleepId = '550e8400-e29b-41d4-a716-446655440000';
const workoutId = '550e8400-e29b-41d4-a716-446655440001';
const provider = createWhoopProvider({ clientId:'synthetic-example', clientSecret:secret,
  redirectUri:'https://host.example/whoop/callback', historyStartMs:now-86400000,
  rate:{app:[{limit:1000,windowMs:60000}]} });
const store = await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)});
const engine = createCloudEngine({providers:[provider],store,clock:()=>clock,
  authorize({target,principalId}) { if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('denied'); },
  fetch:async(url,init)=>{
    const path = new URL(url).pathname;
    let data;
    if(path==='/oauth/oauth2/token') data={access_token:'synthetic-access',refresh_token:'synthetic-refresh',token_type:'Bearer',expires_in:3600,scope:whoopScopes.join(' ')};
    else if(path.endsWith('/profile/basic')) data={user_id:123456,first_name:'Synthetic',last_name:'Example',email:'example@example.invalid'};
    else if(path.endsWith('/measurement/body')) data={height_meter:1.8,weight_kilogram:75,max_heart_rate:190};
    else {
      const row = metric=>({...(metric==='recoveries'?{sleep_id:sleepId,cycle_id:42}:{id:metric==='cycles'?42:metric==='sleep'?sleepId:workoutId,...(metric==='sleep'?{cycle_id:42}: {})}),user_id:123456,score_state:'PENDING_SCORE',start:'2026-10-21T01:00:00Z',end:null,updated_at:'2026-10-21T08:00:00Z',future_field:{retained:true}});
      const collection=Object.keys(whoopCollections).find(metric=>path===`/developer/v2/${whoopCollections[metric].route}`);
      if(collection) data={records:[row(collection)],next_token:null};
      else if(path.endsWith('/recovery')) data=row('recoveries');
      else if(path.endsWith(sleepId)) data=row('sleep');
      else if(path.endsWith(workoutId)) data=row('workouts');
      else throw Error('Unexpected synthetic route');
    }
    assert.equal(new URL(url).origin,'https://api.prod.whoop.com');
    return new Response(JSON.stringify(data));
  }
});
try {
  const target={id:'example-account',providerId:'whoop',ownerId:'owner',targetUserId:'synthetic-participant',environment:'production'};
  const flow=new URL((await engine.beginAuthorization({principalId:'owner',target})).authorizationUrl);
  const account=await engine.completeAuthorization({principalId:'owner',providerId:'whoop',state:flow.searchParams.get('state'),code:'synthetic-code'});
  const auth={principalId:'owner',accountId:account.id};
  for(const metric of [...Object.keys(whoopCollections),'profile','body-measurements']){await engine.enqueue({...auth,metric});assert.ok((await engine.runDue()).every(job=>job.code==='ok'));}
  clock+=1000;
  const timestamp=String(clock), body=Buffer.from(JSON.stringify({user_id:123456,id:sleepId,type:'recovery.updated',trace_id:'synthetic-example-trace'}));
  await engine.ingestWebhook('whoop',{body,headers:{'x-whoop-signature-timestamp':timestamp,'x-whoop-signature':createHmac('sha256',secret).update(timestamp).update(body).digest('base64')}});
  assert.ok((await engine.runDue()).every(job=>job.code==='ok'));
  const logs=await engine.read({...auth,metric:'events-recoveries'});
  assert.equal(logs.records.length,1);
  const recoveries=await engine.read({...auth,metric:'recoveries'});assert.equal(recoveries.records[0].id,sleepId);
  console.log(JSON.stringify({mode:'local synthetic responses; no account/network',verifiedSubject:account.providerUserId,dataBranches:6,fullEventLogs:logs.records.length,recoveryKey:'sleep UUID; original cycle_id retained'},null,2));
} finally {await engine.stop();await store.close();}
