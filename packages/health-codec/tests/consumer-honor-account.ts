import {createHonorOAuth,createHonorProvider,type HonorTokenInfo,type HonorProviderOptions} from 'health-codec/cloud/honor/account';
import type {CloudContext,Json} from 'health-codec/cloud';
declare const ctx:CloudContext;
const options={appId:'app',clientSecret:'host-only-oauth',secretId:'host-only-health',redirectUri:'https://host.example/callback',scopes:['https://www.hihonor.com/healthkit/sleep.read'],historyStartMs:1,rate:{app:[{limit:10,windowMs:60000}]},feeds:[{metric:'sleep',kind:'health-records',dataTypes:['SLEEP']}] as const} satisfies HonorProviderOptions;
async function hints(){
  const oauth=createHonorOAuth(options),info=await oauth.tokenInfo(ctx,'host-only-token');const native:HonorTokenInfo=info.data;const seconds:number=native.expire_in;void seconds;
  const credential=await oauth.refresh(ctx);const access:string=credential.accessToken;void access;
  const provider=createHonorProvider(options),page=await provider.fetchPage({...ctx,metric:'sleep',cursor:null});const rows=page.records[0]?.data?.data.sleepData;const stage:number|null|undefined=rows?.[0]?.nightSegment?.[0]?.t;void stage;
  // @ts-expect-error Native sleep is an array of typed optional fields, not a normalized duration scalar.
  const scalar:number=rows;void scalar;
  // @ts-expect-error No arbitrary token exchange without the engine's persisted callback/redirect/requested-scope context.
  oauth.exchange({code:'x'});
  // @ts-expect-error HONOR sample selectors are distinct from Huawei's type identifiers.
  createHonorProvider({...options,feeds:[{metric:'hr',kind:'samples',dataType:'com.huawei.instantaneous.heart_rate'}]});
  const cursor:Json|null=page.cursor;void cursor;
}
void hints;

