// Entirely synthetic account-control example; no real Business/Personal credential or network request.
import {randomBytes} from 'node:crypto';
import {createCloudEngine} from '../dist/cloud/index.js';
import {createNodeCloudStore} from '../dist/cloud/node.js';
import {createGarminBusinessAccountProvider,garminBusinessScopes} from '../dist/cloud/garmin-business.js';
const store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)}),now=Date.UTC(2026,9,21,12);
const provider=createGarminBusinessAccountProvider({clientId:'synthetic-client',clientSecret:'synthetic-secret',redirectUri:'https://host.example/garmin-callback'});
const engine=createCloudEngine({providers:[provider],store,clock:()=>now,authorize({principalId,target}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('Denied');},fetch:async url=>{
  const path=new URL(url).pathname;
  return Response.json(path.endsWith('/oauth/token')?{access_token:'synthetic-access',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:86400,refresh_token_expires_in:7775998,scope:garminBusinessScopes.join(' ')}:path.endsWith('/user/id')?{userId:'synthetic-business-user'}:['HEALTH_EXPORT']);
}});
try{
  const flow=new URL((await engine.beginAuthorization({principalId:'owner',target:{id:'synthetic-business',providerId:'garmin-business',ownerId:'owner',targetUserId:'self',environment:'production'}})).authorizationUrl);
  await engine.completeAuthorization({principalId:'owner',providerId:'garmin-business',state:flow.searchParams.get('state'),code:'synthetic-code'});
  await engine.enqueue({principalId:'owner',accountId:'synthetic-business',metric:'permissions'});
  const jobs=await engine.runDue(),result=await engine.read({principalId:'owner',accountId:'synthetic-business',metric:'permissions'});
  console.log({synthetic:true,scopeParameterOmitted:!flow.searchParams.has('scope'),jobs:jobs.map(j=>j.code),permissions:result.records[0].data.permissions,sensorFeedsImplemented:false});
}finally{await engine.stop();await store.close();}
