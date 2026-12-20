import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createCloudEngine,CloudError} from 'health-codec/cloud';
import {createNodeCloudStore} from 'health-codec/cloud/node';
import {createGarminBusinessAccountProvider,createGarminBusinessAccountClient,garminBusinessScopes} from 'health-codec/cloud/garmin/business';
const NOW=Date.UTC(2026,9,21,12),SUBJECT='synthetic_business_user_A';
const target=(id='garmin-business-account')=>({id,providerId:'garmin-business',ownerId:'owner',targetUserId:'participant',environment:'production'});
const options=extra=>({clientId:'synthetic-business-client',clientSecret:'synthetic-business-secret',redirectUri:'https://host.example/oauth/garmin-business',rate:{app:[{limit:10000,windowMs:60000}]},...extra});
const grant=(extra={})=>({access_token:'synthetic-access',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:86400,refresh_token_expires_in:7775998,scope:garminBusinessScopes.join(' '),jti:'synthetic-jti',future:{quality:0},...extra});
async function setup(t,extra={},route,engineExtra={}){
  const store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)}),provider=createGarminBusinessAccountProvider(options(extra)),calls=[],clock={now:NOW};
  const engine=createCloudEngine({providers:[provider],store,clock:()=>clock.now,random:()=>0,authorize({principalId,target}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('Denied');},fetch:async(url,init)=>{
    const u=new URL(url);assert.ok(['https://connectapi.garmin.com','https://apis.garmin.com'].includes(u.origin));const call={url:u,path:u.pathname,query:u.searchParams,params:new URLSearchParams(init.body),method:init.method,headers:new Headers(init.headers),init};calls.push(call);
    const defaultData=()=>call.path.endsWith('/oauth/token')?grant(call.params.get('grant_type')==='refresh_token'?{access_token:'synthetic-access-rotated',refresh_token:'synthetic-refresh-rotated'}:{}):call.path.endsWith('/user/id')?{userId:SUBJECT,future:{source:'unchanged'}}:call.path.endsWith('/user/permissions')?['ACTIVITY_EXPORT','HEALTH_EXPORT','FUTURE_PERMISSION']:null;
    const data=route?await route(call,defaultData,clock):defaultData();if(data instanceof Response)return data;
    return data===null?new Response(null,{status:204}):Response.json(data);
  },...engineExtra});
  t.after(async()=>{await engine.stop();await store.close();});
  const auth={principalId:'owner',accountId:'garmin-business-account'};
  async function begin(binding=target()){return new URL((await engine.beginAuthorization({principalId:'owner',target:binding})).authorizationUrl);}
  async function link(binding){const flow=await begin(binding);return engine.completeAuthorization({principalId:'owner',providerId:'garmin-business',state:flow.searchParams.get('state'),code:'synthetic-code'});}
  return {store,provider,engine,calls,clock,begin,link,auth,sync:async metric=>{await engine.enqueue({...auth,metric});return engine.runDue();},read:async metric=>(await engine.read({...auth,metric})).records};
}
test('Business PKCE has fixed scope ceiling but sends no customizable scope parameter',async t=>{
  const s=await setup(t),flow=await s.begin();assert.equal(flow.origin,'https://connect.garmin.com');assert.equal(flow.pathname,'/oauth2Confirm');assert.equal(flow.searchParams.get('code_challenge_method'),'S256');assert.equal(flow.searchParams.get('code_challenge').length,43);assert.ok(flow.searchParams.get('state'));assert.equal(flow.searchParams.has('scope'),false);
  const account=await s.engine.completeAuthorization({principalId:'owner',providerId:'garmin-business',state:flow.searchParams.get('state'),code:'synthetic-code'});assert.equal(account.providerUserId,SUBJECT);assert.equal(account.targetUserId,'participant');assert.deepEqual([...account.scopes].sort(),[...garminBusinessScopes].sort());
  const call=s.calls[0];assert.equal(call.params.get('grant_type'),'authorization_code');assert.equal(call.params.get('client_secret'),'synthetic-business-secret');assert.equal(call.params.get('code_verifier').length>=43,true);assert.equal(call.params.get('redirect_uri'),options().redirectUri);assert.equal(call.headers.get('authorization'),null);assert.ok(s.calls.every(c=>c.init.redirect==='error'&&c.init.credentials==='omit'));
  await assert.rejects(s.engine.completeAuthorization({principalId:'owner',providerId:'garmin-business',state:flow.searchParams.get('state'),code:'synthetic-code'}),{code:'forbidden'});
});
test('only account controls are advertised; native/personal/data history/webhooks are not fabricated',()=>{
  const p=createGarminBusinessAccountProvider(options());assert.deepEqual(Object.keys(p.metrics),['account','permissions']);assert.deepEqual(p.authKinds,['oauth2']);assert.equal(p.verifyWebhook,undefined);assert.equal(p.oauth.omitScopeParameter,true);
});
test('opaque Business identity is preserved and expected account mismatch blocks linking',async t=>{
  const s=await setup(t);await assert.rejects(s.link({...target(),providerUserId:'wrong-user'}),{code:'forbidden'});assert.equal(s.calls.filter(c=>c.path.endsWith('/user/permissions')).length,0);
});
test('raw account fields and all user permissions including future values remain accessible',async t=>{
  const s=await setup(t);await s.link();await s.sync('account');await s.sync('permissions');assert.deepEqual((await s.read('permissions'))[0].data,{permissions:['ACTIVITY_EXPORT','HEALTH_EXPORT','FUTURE_PERMISSION']});assert.deepEqual((await s.read('account'))[0].data.future,{source:'unchanged'});assert.equal((await s.read('account'))[0].source.providerUserId,SUBJECT);
});
test('permission removal/empty consent updates a snapshot without changing fixed OAuth scopes',async t=>{
  let list=['HEALTH_EXPORT'];const s=await setup(t,{},(c,next)=>c.path.endsWith('/permissions')?list:next());await s.link();await s.sync('permissions');list=[];s.clock.now+=3600001;await s.sync('permissions');assert.deepEqual((await s.read('permissions'))[0].data.permissions,[]);assert.deepEqual([...(await s.engine.status(s.auth)).account.scopes].sort(),[...garminBusinessScopes].sort());
});
test('rotated refresh is durably replaced, then subject/permissions reverified before a snapshot',async t=>{
  const s=await setup(t);await s.link();s.clock.now+=85800000;const result=await s.sync('account');assert.ok(result.every(r=>r.code==='ok'));
  const post=s.calls.find(c=>c.params.get('grant_type')==='refresh_token');assert.ok(post);assert.equal(post.params.get('refresh_token'),'synthetic-refresh');assert.equal(post.params.has('code'),false);
  const after=s.calls.slice(s.calls.indexOf(post)+1);assert.ok(after.every(c=>c.headers.get('authorization')==='Bearer synthetic-access-rotated'));assert.deepEqual(after.map(c=>c.path.split('/').at(-1)),['id','permissions','id']);
});
test('refresh deadline is bounded by the declared refresh lifetime, not the prose three-month claim',async t=>{
  const s=await setup(t,{},(c,next)=>c.path.endsWith('/oauth/token')?grant({refresh_token_expires_in:120}):next());await s.link();s.clock.now+=91000;const result=await s.sync('account');assert.ok(result.some(r=>r.code==='reauthorization-required'));assert.equal(s.calls.filter(c=>c.params.get('grant_type')==='refresh_token').length,0);
});
test('refresh responses require a newly rotated token and cannot silently reuse old grants',async t=>{
  const s=await setup(t,{},(c,next)=>c.params.get('grant_type')==='refresh_token'?grant():next());await s.link();s.clock.now+=85800000;assert.ok((await s.sync('account')).some(r=>r.code==='reauthorization-required'));
});
test('malformed token type/expiry/scope/refresh metadata fail before account calls',async t=>{
  for(const override of [{token_type:'basic'},{expires_in:0},{expires_in:Infinity},{refresh_token_expires_in:null},{scope:'UNRECOGNIZED_SCOPE'},{refresh_token:''}]){const s=await setup(t,{},(c,next)=>c.method==='POST'?grant(override):next());await assert.rejects(s.link());assert.equal(s.calls.length,1);}
});
test('caller-supplied bearer and altered HMAC metadata are rejected before network requests',async t=>{
  const s=await setup(t);await assert.rejects(s.engine.link({principalId:'owner',target:target(),credential:{kind:'oauth2',accessToken:'forged',refreshToken:'forged',expiresAtMs:NOW+1000,scopes:garminBusinessScopes,providerData:{raw:{},refreshExpiresAtMs:NOW+5000,binding:'0'.repeat(64)}}}),{code:'forbidden'});assert.equal(s.calls.length,0);
  const request=async()=>({data:grant(),headers:{}}),raw=await s.provider.exchangeCode({code:'synthetic',verifier:'a'.repeat(43),redirectUri:options().redirectUri,requestedScopes:garminBusinessScopes,request,nowMs:NOW});
  for(const changed of [{...raw,accessToken:'changed'},{...raw,expiresAtMs:raw.expiresAtMs+1},{...raw,providerData:{...raw.providerData,raw:{...raw.providerData.raw,jti:'changed'}}}])await assert.rejects(s.provider.verify({credential:changed,target:target(),request:async()=>assert.fail(),nowMs:NOW}),{code:'forbidden'});
});
test('wrong upstream account after refresh cannot deliver another user data',async t=>{
  let wrong=false;const s=await setup(t,{},(c,next)=>c.path.endsWith('/user/id')&&wrong?{userId:'another-user'}:next());await s.link();wrong=true;s.clock.now+=85800000;assert.ok((await s.sync('account')).some(r=>r.code==='forbidden'||r.code==='reauthorization-required'));assert.equal((await s.read('account')).length,0);
});
test('permission response shape is strict and optional duplicates are retained',async()=>{
  for(const data of [{permissions:['HEALTH_EXPORT']},['ok',4],new Array(129).fill('x')])await assert.rejects(createGarminBusinessAccountClient({accessToken:'synthetic',request:async()=>({data,headers:{}})}).permissions());
  assert.deepEqual(await createGarminBusinessAccountClient({accessToken:'synthetic',request:async()=>({data:['X','X'],headers:{}})}).permissions(),['X','X']);
});
test('remote registration deletion is explicit, identity checked and supports empty HTTP200 acknowledgements',async()=>{
  const calls=[],client=createGarminBusinessAccountClient({accessToken:'synthetic',request:async c=>{calls.push(c);return {data:c.method==='DELETE'?null:{userId:SUBJECT},headers:{}};}});
  await assert.rejects(client.deleteRegistration('wrong-user'),{code:'forbidden'});assert.equal(calls.length,1);await client.deleteRegistration(SUBJECT);assert.deepEqual(calls.slice(1).map(c=>c.method??'GET'),['GET','DELETE']);assert.equal(calls.at(-1).allowEmptyResponse,true);assert.equal(calls.at(-1).url,'https://apis.garmin.com/wellness-api/rest/user/registration');
});
test('local disconnect is not represented as automatic upstream deregistration',async t=>{
  const s=await setup(t);await s.link();await s.engine.disconnect(s.auth);assert.ok(!s.calls.some(c=>c.method==='DELETE'));
});
test('authorization denial and malformed configuration fail without leaking business secrets',async t=>{
  for(const extra of [{clientId:''},{clientSecret:'bad\nsecret'},{redirectUri:'http://host.example/callback'},{redirectUri:'https://host.example/#fragment'},{refreshLeewaySeconds:4000}])assert.throws(()=>createGarminBusinessAccountProvider(options(extra)));
  const s=await setup(t);await assert.rejects(s.engine.beginAuthorization({principalId:'intruder',target:target()}),{code:'forbidden'});assert.equal(s.calls.length,0);
});
test('quota backoff includes control reads and reports 429 without storing synthetic permission changes',async t=>{
  let throttle=false;const s=await setup(t,{},(c,next)=>throttle&&c.path.endsWith('/permissions')?new Response('',{status:429,headers:{'retry-after':'60'}}):next());await s.link();throttle=true;assert.ok((await s.sync('permissions')).some(r=>r.code==='rate-limited'));assert.equal((await s.read('permissions')).length,0);
});
test('unknown data metrics, non-null cursors and object notifications are rejected',async()=>{
  const p=createGarminBusinessAccountProvider(options()),ctx={request:async()=>({data:grant(),headers:{}}),nowMs:NOW};const credential=await p.exchangeCode({...ctx,code:'synthetic',verifier:'a'.repeat(43),redirectUri:options().redirectUri,requestedScopes:garminBusinessScopes});
  for(const changed of [{metric:'dailies',cursor:null},{metric:'account',cursor:{}},{metric:'account',cursor:null,notification:{objectId:'x'}}])await assert.rejects(p.fetchPage({...ctx,target:{...target(),providerUserId:SUBJECT},credential,...changed}));
});
test('early refresh follows configurable leeway and does not infer an advertised 90-day access token',async t=>{
  const s=await setup(t,{refreshLeewaySeconds:0});await s.link();s.clock.now+=85800000;await s.sync('account');assert.equal(s.calls.filter(c=>c.params.get('grant_type')==='refresh_token').length,0);s.clock.now+=600001;await s.sync('permissions');assert.equal(s.calls.filter(c=>c.params.get('grant_type')==='refresh_token').length,1);
});
test('throttled post-rotation verification resumes with the persisted new grant without a second refresh',async t=>{
  let rotated=false,denied=false;
  const s=await setup(t,{},(c,next)=>{if(c.params.get('grant_type')==='refresh_token')rotated=true;if(rotated&&!denied&&c.path.endsWith('/permissions')){denied=true;return new Response('',{status:429,headers:{'retry-after':'60'}});}return next();});
  await s.link();s.clock.now+=85800000;assert.ok((await s.sync('account')).some(r=>r.code==='rate-limited'));assert.equal((await s.engine.status(s.auth)).account.verificationPending,true);
  s.clock.now+=61000;assert.ok((await s.engine.runDue()).every(r=>r.code==='ok'));assert.equal(s.calls.filter(c=>c.params.get('grant_type')==='refresh_token').length,1);assert.equal((await s.read('account'))[0].data.userId,SUBJECT);
});
test('scope omission is explicit and invalid runtime configuration fails before token exchange',async t=>{
  const s=await setup(t);const provider={...s.provider,oauth:{...s.provider.oauth,omitScopeParameter:'invalid'}};
  const engine=createCloudEngine({providers:[provider],store:s.store,authorize(){},fetch:()=>assert.fail('No network')});
  t.after(()=>engine.stop());await assert.rejects(engine.beginAuthorization({principalId:'owner',target:target()}),{code:'invalid-input'});
});
