// Synthetic-only example. No account, credentials, polling timer or remote request is used.
import { randomBytes } from 'node:crypto';
import { createCloudEngine } from '../dist/cloud/index.js';
import { createNodeCloudStore } from '../dist/cloud/node.js';
import { createPolarAccessLinkProvider } from '../dist/cloud/polar-accesslink.js';
const provider=createPolarAccessLinkProvider({clientId:'synthetic-client',clientSecret:'synthetic-secret',redirectUri:'https://host.example/callback',historyStartDate:'2026-10-21'});
const store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)});
const engine=createCloudEngine({providers:[provider],store,clock:()=>Date.UTC(2026,9,21,12),authorize({target,principalId}){if(target.ownerId!=='fixture-owner'||principalId!==undefined&&principalId!=='fixture-owner')throw Error('Denied');},fetch:async url=>{
  const path=new URL(url).pathname;
  const data=path==='/v2/oauth2/token'?{access_token:'fixture-token',token_type:'bearer',x_user_id:123,expires_in:31535999}:path==='/v3/users/123'?{'polar-user-id':123,'member-id':'fixture-member'}:path==='/v3/users/sleep'?{nights:[{polar_user:'https://www.polaraccesslink.com/v3/users/123',date:'2026-10-21',sleep_start_time:'2026-10-20T23:00:00+03:00',sleep_end_time:'2026-10-21T07:00:00+03:00',hypnogram:{'00:30':5},heart_rate_samples:{'00:30':55},future:{retained:true}}]}:undefined;
  if(!data)throw Error('Unexpected fixture route');return new Response(JSON.stringify(data));
}});
try{
  const authorization=await engine.beginAuthorization({principalId:'fixture-owner',target:{id:'fixture-account',providerId:'polar-accesslink',ownerId:'fixture-owner',targetUserId:'fixture-participant',environment:'production'}});
  await engine.completeAuthorization({principalId:'fixture-owner',providerId:'polar-accesslink',state:new URL(authorization.authorizationUrl).searchParams.get('state'),code:'fixture-code'});
  await engine.enqueue({principalId:'fixture-owner',accountId:'fixture-account',metric:'sleep'});await engine.runDue();
  const result=await engine.read({principalId:'fixture-owner',accountId:'fixture-account',metric:'sleep'});console.log(JSON.stringify({synthetic:true,provider:provider.id,records:result.records.length,participant:result.records[0].source.targetUserId,preservedFutureField:result.records[0].data.future.retained}));
}finally{await engine.stop();await store.close();}
