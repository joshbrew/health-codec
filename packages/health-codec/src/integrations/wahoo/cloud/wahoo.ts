import type { CloudTypedClient } from '../../../cloud/types.js';
import type { WahooWireResponses } from './expected-wahoo.js';
export type * from './expected-wahoo.js';
import { CloudError, parseCloudJson } from '../../../cloud/helpers.js';
import type { CloudContext, CloudCredential, CloudMetric, CloudPage, CloudProvider, CloudProviderRecord, CloudRatePolicy, CloudRequest, Json } from '../../../cloud/types.js';

const origin='https://api.wahooligan.com',base=origin+'/v1',encoder=new TextEncoder(),day=86400000;
type Obj={ [key:string]:Json };
const object=(v:unknown):Obj=>{if(!v||typeof v!=='object'||Array.isArray(v))throw new CloudError('protocol');return v as Obj;};
function text(v:unknown,max=512):string{if(typeof v!=='string'||!v.length||v.length>max||/[\x00-\x1f\x7f]/.test(v))throw new CloudError('invalid-input');return v;}
function secret(v:unknown):string{const s=text(v,16384);if(/\s/.test(s))throw new CloudError('invalid-input');return s;}
function integer(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):number{if(!Number.isSafeInteger(v)||(v as number)<min||(v as number)>max)throw new CloudError('invalid-input');return v as number;}
function id(v:unknown):string{const s=typeof v==='number'?String(integer(v,1)):text(v,32);if(!/^[1-9][0-9]{0,31}$/.test(s))throw new CloudError('protocol');return s;}
const instant=(v:unknown):number|undefined=>{if(typeof v!=='string'||!/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(v))return;const n=Date.parse(v);return Number.isSafeInteger(n)&&n>=0?n:undefined;};
const hex=(v:Uint8Array)=>Array.from(v,b=>b.toString(16).padStart(2,'0')).join('');
const hash=async(v:string)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(v))));
export const wahooReadScopes=Object.freeze(['user_read','email','workouts_read','power_zones_read','plans_read','routes_read','offline_data']);
function scopeList(v:unknown):string[]{
  if(typeof v!=='string'||v.length>2048)throw new CloudError('protocol');const values=[...new Set(v.trim().split(/\s+/))].sort();
  if(!values.includes('user_read')||values.some(s=>!wahooReadScopes.includes(s)))throw new CloudError('forbidden');return values;
}
export interface WahooClientOptions {
  readonly request:CloudContext['request'];readonly accessToken:string;
  /** Expected verified subject. API routes themselves are scoped to the bearer account. */
  readonly providerUserId?:string;
}
/** All eleven public read-only health/training GETs. Host owns origin/quota/byte/deadline/authorization policy. */
export function createWahooDataClient(options:WahooClientOptions){
  if(typeof options.request!=='function')throw new CloudError('invalid-input');
  const headers=Object.freeze({authorization:'Bearer '+secret(options.accessToken)}),subject=options.providerUserId===undefined?undefined:id(options.providerUserId);
  const owner=(v:Obj,profile=false)=>{if(subject!==undefined&&(profile||v.user_id!==undefined)&&id(profile?v.id:v.user_id)!==subject)throw new CloudError('forbidden');return v;};
  const get=async(path:string,query:Record<string,string>={}):Promise<Json>=>{
    const q=new URLSearchParams(query),result=await options.request({url:base+path+(q.size?'?'+q:''),headers,numericMode:'lossless-integers'});return result.data;
  };
  const single=async(path:string,expected:string)=>{const row=owner(object(await get(path)));if(id(row.id)!==expected)throw new CloudError('protocol');return row;};
  const list=async(path:string,externalId?:string)=>{const rows=await get(path,externalId===undefined?{}:{external_id:text(externalId,512)});if(!Array.isArray(rows)||rows.length>500)throw new CloudError('capacity');return rows.map(row=>owner(object(row)));};
  const client=Object.freeze({
    async user(){return owner(object(await get('/user')),true);},
    async workouts(input:{readonly page?:number;readonly perPage?:number}={}){
      const page=integer(input.page??1,1,1000000),size=integer(input.perPage??30,1,100),data=object(await get('/workouts',{page:String(page),per_page:String(size)}));
      if(!Array.isArray(data.workouts)||data.workouts.length>size||integer(data.page,1)!==page||integer(data.per_page,1,100)>size)throw new CloudError('protocol');integer(data.total);
      if(data.workouts.length>(data.per_page as number))throw new CloudError('protocol');
      for(const row of data.workouts)owner(object(row));return data;
    },
    workout(value:string|number){const key=id(value);return single('/workouts/'+key,key);},
    async workoutSummary(value:string|number){const data=await get('/workouts/'+id(value)+'/workout_summary');return data===null?null:owner(object(data));},
    plans:(externalId?:string)=>list('/plans',externalId),
    plan(value:string|number){const key=id(value);return single('/plans/'+key,key);},
    plansForWorkout:(value:string|number)=>list('/workouts/'+id(value)+'/plans'),
    routes:(externalId?:string)=>list('/routes',externalId),
    route(value:string|number){const key=id(value);return single('/routes/'+key,key);},
    powerZones:()=>list('/power_zones'),
    powerZone(value:string|number){const key=id(value);return single('/power_zones/'+key,key);}
  });
 return client as CloudTypedClient<typeof client,{"plan":WahooWireResponses['plan'];"plans":WahooWireResponses['plans'];"plansForWorkout":WahooWireResponses['plansForWorkout'];"powerZone":WahooWireResponses['powerZone'];"powerZones":WahooWireResponses['powerZones'];"route":WahooWireResponses['route'];"routes":WahooWireResponses['routes'];"user":WahooWireResponses['user'];"workout":WahooWireResponses['workout'];"workouts":WahooWireResponses['workouts'];"workoutSummary":WahooWireResponses['workoutSummary'] | null}>;
}
/** Explicit remote revocation. Portal flags can also delete upcoming workouts or app-owned plans. */
export async function revokeWahooAccess(options:{readonly request:CloudContext['request'];readonly accessToken:string}){
  await options.request({url:base+'/permissions',method:'DELETE',headers:{authorization:'Bearer '+secret(options.accessToken)},allowEmptyResponse:true});
}
export interface WahooOptions {
  readonly clientId:string;readonly redirectUri:string;readonly environment:'sandbox'|'production';readonly id?:string;
  /** PKCE is for portal Confidential? No apps. Confidential mode is explicit and never an automatic downgrade. */
  readonly oauthMode?:'pkce'|'confidential';readonly clientSecret?:string;
  /** Host-only 32-byte sealing key required for PKCE; stable across restarts. Never the storage encryption key. */
  readonly credentialBindingKey?:Uint8Array;readonly scopes?:readonly string[];readonly rate?:CloudRatePolicy;
  readonly pageSize?:number;readonly recentPages?:number;readonly maxHistoryPages?:number;
  readonly minimumSyncIntervalMs?:number;readonly summarySyncIntervalMs?:number;readonly fullReconciliationMs?:number;
}
interface Cursor {v:1;tag:string;subject:string;metric:string;page:number;done:boolean;full:boolean;lastFullMs:number;fingerprint:string|null;more:boolean;pending:{id:string;stamp:string|null}[];memo:[string,string][]}
const scopesByMetric:Readonly<Record<string,readonly string[]>>=Object.freeze({profile:['user_read'],workouts:['user_read','workouts_read'],'workout-summaries':['user_read','workouts_read'],plans:['user_read','plans_read'],routes:['user_read','routes_read'],'power-zones':['user_read','power_zones_read']});
/** Six separately scheduled data branches. No import-time polling, file downloads, writes or trusted webhook payload ingestion. */
export function createWahooProvider(options:WahooOptions):CloudProvider{
  const clientId=secret(options.clientId),providerId=text(options.id??'wahoo',128),mode=options.oauthMode??'pkce';
  if(!['sandbox','production'].includes(options.environment)||!['pkce','confidential'].includes(mode)||!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(providerId))throw new CloudError('invalid-input');
  let redirect:URL;try{redirect=new URL(options.redirectUri);}catch{throw new CloudError('invalid-input');}
  if(redirect.username||redirect.password||redirect.hash||redirect.protocol!=='https:'&&!(redirect.protocol==='http:'&&['127.0.0.1','[::1]'].includes(redirect.hostname)))throw new CloudError('invalid-input');
  const appSecret=mode==='confidential'?secret(options.clientSecret):undefined;
  if(mode==='pkce'&&options.clientSecret!==undefined)throw new CloudError('invalid-input');
  const keyBytes=options.credentialBindingKey===undefined?(appSecret?encoder.encode(appSecret):undefined):options.credentialBindingKey;
  if(!keyBytes||options.credentialBindingKey!==undefined&&(!(keyBytes instanceof Uint8Array)||keyBytes.length!==32))throw new CloudError('invalid-input');
  const key=crypto.subtle.importKey('raw',new Uint8Array(keyBytes),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
  const requested=scopeList((options.scopes??['user_read','workouts_read','offline_data']).join(' '));
  const size=integer(options.pageSize??20,1,50),recent=integer(options.recentPages??1,1,100),maxPages=integer(options.maxHistoryPages??10000,recent,1000000);
  const interval=integer(options.minimumSyncIntervalMs??3600000,60000,31536000000),summaryInterval=integer(options.summarySyncIntervalMs??21600000,interval,31536000000),reconcile=integer(options.fullReconciliationMs??day,interval,31536000000);
  const metrics:Record<string,CloudMetric>=Object.create(null);for(const [metric,scopes]of Object.entries(scopesByMetric))metrics[metric]={scopes,minIntervalMs:metric==='workout-summaries'?summaryInterval:interval};
  const tag=hash(JSON.stringify([providerId,clientId,options.environment,size,recent,maxPages,reconcile]));
  const message=(c:CloudCredential,meta:Obj)=>encoder.encode(JSON.stringify([providerId,clientId,options.environment,mode,c.accessToken,c.refreshToken??null,c.expiresAtMs??null,c.scopes,meta]));
  async function metadata(c:CloudCredential):Promise<Obj>{
    const saved=object(c.providerData),binding=secret(saved.binding),meta=object(saved.meta);
    if(c.kind!=='oauth2'||!/^[a-f0-9]{64}$/.test(binding)||meta.mode!==mode||mode==='pkce'&&(typeof meta.verifier!=='string'||!/^[A-Za-z0-9._~-]{43,128}$/.test(meta.verifier)))throw new CloudError('forbidden');
    scopeList(c.scopes.join(' '));if(c.scopes.some(s=>!requested.includes(s)))throw new CloudError('forbidden');
    if(!await crypto.subtle.verify('HMAC',await key,Uint8Array.from(binding.match(/../g)!,s=>parseInt(s,16)),message(c,meta)))throw new CloudError('forbidden');return meta;
  }
  const request=async(ctx:Pick<CloudContext,'request'|'deferRequestsUntil'|'nowMs'>,input:CloudRequest)=>{
    const result=await ctx.request(input),remaining=result.headers['x-ratelimit-remaining'],reset=result.headers['x-ratelimit-reset'];
    if(remaining&&/^\s*\d{1,9}\s*,\s*\d{1,9}\s*,\s*\d{1,9}\s*$/.test(remaining)&&remaining.split(',').map(Number).includes(0)){
      // A missing/zero reset is ambiguous. Conservatively stop for one day rather than spin.
      const delay=reset&&/^\d{1,8}$/.test(reset)&&Number(reset)>0&&Number(reset)<=31536000?Number(reset)*1000:day;
      await ctx.deferRequestsUntil(ctx.nowMs+delay);
    }return result;
  };
  const client=(ctx:CloudContext)=>createWahooDataClient({request:r=>request(ctx,r),accessToken:ctx.credential.accessToken,...(ctx.target.providerUserId?{providerUserId:ctx.target.providerUserId}:{})});
  const token=async(ctx:Pick<CloudContext,'request'|'deferRequestsUntil'|'nowMs'>,fields:Record<string,string>,ceiling:readonly string[],verifier?:string):Promise<CloudCredential>=>{
    const raw=object((await request(ctx,{url:origin+'/oauth/token',method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({client_id:clientId,...(appSecret?{client_secret:appSecret}:{}),...fields}),numericMode:'lossless-integers'})).data);
    if(typeof raw.token_type!=='string'||raw.token_type.toLowerCase()!=='bearer')throw new CloudError('protocol');
    const scopes=scopeList(raw.scope);if(scopes.some(s=>!ceiling.includes(s)))throw new CloudError('forbidden');
    const life=integer(raw.expires_in,1,31536000),accessToken=secret(raw.access_token),refreshToken=raw.refresh_token===undefined?undefined:secret(raw.refresh_token);
    if(fields.grant_type==='refresh_token'&&!refreshToken)throw new CloudError('protocol');
    const extras:Obj=Object.create(null);for(const [k,v]of Object.entries(raw))if(!['access_token','refresh_token'].includes(k))extras[k]=v;
    const meta:Obj={mode,raw:extras,...(verifier?{verifier}:{})};
    const c:CloudCredential={kind:'oauth2',accessToken,...(refreshToken?{refreshToken}:{}),expiresAtMs:ctx.nowMs+life*1000,scopes};
    const binding=hex(new Uint8Array(await crypto.subtle.sign('HMAC',await key,message(c,meta))));return {...c,providerData:{meta,binding}};
  };
  function record(metric:string,row:Obj,expectedSubject:string,recordId?:string):CloudProviderRecord{
    if(row.user_id!==undefined&&id(row.user_id)!==expectedSubject)throw new CloudError('forbidden');
    const revision=row.updated_at,observed=instant(row.starts);if(revision!==undefined&&revision!==null&&instant(revision)===undefined)throw new CloudError('protocol');
    if(row.deleted!==undefined&&typeof row.deleted!=='boolean')throw new CloudError('protocol');
    return {id:recordId??id(row.id),...(revision==null?{}:{revision:revision as string}),...(observed===undefined?{}:{observedTimeMs:observed}),...(row.deleted===true?{deleted:true}:{}),data:row};
  }
  const stamp=(summary:Obj)=>{const revision=instant(summary.updated_at);return revision===undefined?null:id(summary.id)+':'+String(revision);};
  return {
    id:providerId,environment:options.environment,origins:[origin],authKinds:['oauth2'],metrics,maxConcurrency:1,
    rate:{...(options.rate??{app:options.environment==='sandbox'?[{limit:25,windowMs:300000},{limit:100,windowMs:3600000},{limit:250,windowMs:day}]:[{limit:200,windowMs:300000},{limit:1000,windowMs:3600000},{limit:5000,windowMs:day}]}),resetAfterHeader:'x-ratelimit-reset'},
    oauth:{authorizationUrl:origin+'/oauth/authorize',clientId,redirectUri:redirect.href,scopes:requested,pkce:mode==='pkce'?'S256':{unsupportedReason:'Wahoo documents PKCE for portal Confidential? No applications. This host explicitly selected the separate confidential client-secret flow.'}},
    async exchangeCode(ctx){
      if(ctx.redirectUri!==redirect.href||ctx.requestedScopes.some(s=>!requested.includes(s)))throw new CloudError('forbidden');
      if(mode==='pkce'&&(!ctx.verifier||!/^[A-Za-z0-9._~-]{43,128}$/.test(ctx.verifier))||mode==='confidential'&&ctx.verifier!==undefined)throw new CloudError('forbidden');
      return token(ctx,{grant_type:'authorization_code',code:secret(ctx.code),redirect_uri:redirect.href,...(ctx.verifier?{code_verifier:ctx.verifier}:{})},ctx.requestedScopes,ctx.verifier);
    },
    async refresh(ctx){const meta=await metadata(ctx.credential);return token(ctx,{grant_type:'refresh_token',refresh_token:secret(ctx.credential.refreshToken),...(mode==='pkce'?{code_verifier:meta.verifier as string}:{})},ctx.credential.scopes,typeof meta.verifier==='string'?meta.verifier:undefined);},
    async verify(ctx){await metadata(ctx.credential);const row=await client(ctx).user();return {providerUserId:id(row.id),scopes:[...ctx.credential.scopes]};},
    async fetchPage(ctx):Promise<CloudPage>{
      await metadata(ctx.credential);if(!Object.hasOwn(metrics,ctx.metric)||ctx.notification)throw new CloudError('invalid-input');
      const subject=id(ctx.target.providerUserId),api=client(ctx);
      if(!['workouts','workout-summaries'].includes(ctx.metric)){
        if(ctx.metric==='profile'){const row=await api.user();if(id(row.id)!==subject)throw new CloudError('forbidden');return {records:[record(ctx.metric,row,subject)],cursor:null,hasMore:false};}
        const rows=ctx.metric==='plans'?await api.plans():ctx.metric==='routes'?await api.routes():await api.powerZones();
        return {records:rows.map(row=>record(ctx.metric,row,subject)),cursor:null,hasMore:false};
      }
      let cursor:Cursor;
      const fresh=(lastFullMs=ctx.nowMs,full=true,memo:[string,string][]=[]):Cursor=>({v:1,tag:'',subject,metric:ctx.metric,page:1,done:false,full,lastFullMs,fingerprint:null,more:false,pending:[],memo});
      if(ctx.cursor===null)cursor=fresh();else{
        const saved=object(ctx.cursor);
        if(saved.v!==1||saved.tag!==await tag||saved.subject!==subject||saved.metric!==ctx.metric||typeof saved.done!=='boolean'||typeof saved.full!=='boolean'||typeof saved.more!=='boolean'||!Array.isArray(saved.pending)||saved.pending.length>size||!Array.isArray(saved.memo)||saved.memo.length>64||saved.fingerprint!==null&&(typeof saved.fingerprint!=='string'||!/^[a-f0-9]{64}$/.test(saved.fingerprint)))throw new CloudError('protocol');
        integer(saved.page,1,maxPages+1);integer(saved.lastFullMs,0,ctx.nowMs);
        for(const p of saved.pending){const value=object(p);id(value.id);if(value.stamp!==null)text(value.stamp,128);}
        for(const entry of saved.memo){if(!Array.isArray(entry)||entry.length!==2)throw new CloudError('protocol');id(entry[0]);text(entry[1],128);}
        cursor=structuredClone(saved) as unknown as Cursor;
        if(cursor.done){const full=ctx.nowMs-cursor.lastFullMs>=reconcile;cursor=fresh(full?ctx.nowMs:cursor.lastFullMs,full,cursor.memo);}
      }
      cursor.tag=await tag;
      if(cursor.pending.length){
        const pending=cursor.pending[0],summary=await api.workoutSummary(pending.id);cursor.pending.shift();
        if(summary!==null)record(ctx.metric,summary,subject);
        if(summary!==null&&summary.workout!==undefined&&id(object(summary.workout).id)!==pending.id)throw new CloudError('forbidden');
        const currentStamp=summary===null?null:stamp(summary);
        cursor.memo=cursor.memo.filter(([key])=>key!==pending.id);if(currentStamp!==null)cursor.memo.push([pending.id,currentStamp]);if(cursor.memo.length>64)cursor.memo.shift();
        cursor.done=!cursor.pending.length&&!cursor.more;
        if(cursor.done&&cursor.full)cursor.lastFullMs=ctx.nowMs;
        const data:Obj={workoutId:pending.id,summary};
        return {records:[{...record(ctx.metric,data,subject,pending.id),...(summary&&typeof summary.updated_at==='string'?{revision:summary.updated_at}:{})}],cursor:cursor as unknown as Json,hasMore:!cursor.done};
      }
      if(cursor.page>maxPages)throw new CloudError('capacity');
      const data=await api.workouts({page:cursor.page,perPage:size}),rows=(data.workouts as Json[]).map(object),fingerprint=await hash(JSON.stringify(rows.map(r=>id(r.id))));
      if(rows.length&&cursor.fingerprint===fingerprint)throw new CloudError('protocol');cursor.fingerprint=fingerprint;
      cursor.more=rows.length>0&&cursor.page*(data.per_page as number)<(data.total as number)&&(cursor.full||cursor.page<recent);cursor.page++;
      let records:CloudProviderRecord[]=[];
      if(ctx.metric==='workouts')records=rows.map(row=>record(ctx.metric,row,subject));else{
        for(const row of rows){
          const workoutId=id(row.id);record('workouts',row,subject);
          // Missing nested summary is different from an explicitly pending null result.
          if(row.workout_summary===null){cursor.memo=cursor.memo.filter(([key])=>key!==workoutId);records.push({id:workoutId,data:{workoutId,summary:null}});continue;}
          const currentStamp=row.workout_summary===undefined?null:stamp(object(row.workout_summary));
          if(!cursor.full&&currentStamp!==null&&cursor.memo.some(([key,rev])=>key===workoutId&&rev===currentStamp))continue;
          cursor.pending.push({id:workoutId,stamp:currentStamp});
        }
      }
      cursor.done=!cursor.more&&!cursor.pending.length;
      if(cursor.done&&cursor.full)cursor.lastFullMs=ctx.nowMs;
      return {records,cursor:cursor as unknown as Json,hasMore:!cursor.done};
    }
  };
}

export interface WahooWebhookHint {readonly id:string;readonly providerUserId:string;readonly workoutId:string;readonly summaryId:string;readonly updatedAt?:string;readonly authentication:'shared-token-no-signed-freshness'}
/** Authenticate the portal shared token; return IDs only, never authoritative health data or a VerifiedCloudEvent. */
export async function parseWahooWebhookHint(input:{readonly body:Uint8Array;readonly webhookToken:string}):Promise<WahooWebhookHint>{
  if(!(input.body instanceof Uint8Array)||input.body.length>65536)throw new CloudError('capacity');
  let raw:Obj;try{raw=object(parseCloudJson(new TextDecoder('utf-8',{fatal:true}).decode(input.body),'lossless-integers'));}catch{throw new CloudError('protocol');}
  const expected=await crypto.subtle.digest('SHA-256',encoder.encode(secret(input.webhookToken))),actual=await crypto.subtle.digest('SHA-256',encoder.encode(secret(raw.webhook_token)));
  let difference=0;const a=new Uint8Array(expected),b=new Uint8Array(actual);for(let i=0;i<a.length;i++)difference|=a[i]^b[i];
  if(difference!==0)throw new CloudError('forbidden');if(raw.event_type!=='workout_summary')throw new CloudError('protocol');
  const providerUserId=id(object(raw.user).id),summary=object(raw.workout_summary),summaryId=id(summary.id),workoutId=id(object(summary.workout).id);
  if(summary.user_id!==undefined&&id(summary.user_id)!==providerUserId)throw new CloudError('forbidden');
  const updatedAt=instant(summary.updated_at)===undefined?undefined:summary.updated_at as string;
  return {id:await hash(JSON.stringify([providerUserId,workoutId,summaryId,updatedAt??null])),providerUserId,workoutId,summaryId,...(updatedAt?{updatedAt}:{}),authentication:'shared-token-no-signed-freshness'};
}
export type WahooFileKind='activity-fit'|'route-fit'|'plan-json';
export interface WahooFileOptions {
  readonly allowedOrigins:readonly string[];readonly maxResponseBytes?:number;
  readonly authorizeFile:(input:{readonly url:string;readonly kind:WahooFileKind})=>void|Promise<void>;
  /** Host must enforce no redirects/cookies/auth forwarding, DNS/origin policy, byte cap and deadline before buffering. */
  readonly requestBytes:(input:{readonly url:string;readonly maxResponseBytes:number})=>Promise<{readonly bytes:Uint8Array;readonly contentType:string}>;
}
/** Explicit downloads only, using a freshly authorized API record's file.url. OAuth credentials are never forwarded. */
export function createWahooFileClient(options:WahooFileOptions){
  if(!Array.isArray(options.allowedOrigins)||!options.allowedOrigins.length||options.allowedOrigins.length>8||typeof options.authorizeFile!=='function'||typeof options.requestBytes!=='function')throw new CloudError('invalid-input');
  const origins=options.allowedOrigins.map(value=>{let u:URL;try{u=new URL(value);}catch{throw new CloudError('invalid-input');}if(u.protocol!=='https:'||u.href!==u.origin+'/'||u.username||u.password)throw new CloudError('invalid-input');return u.origin;});
  const maxResponseBytes=integer(options.maxResponseBytes??8388608,1,33554432);
  return Object.freeze({async download(record:Json,kind:WahooFileKind){
    if(!['activity-fit','route-fit','plan-json'].includes(kind))throw new CloudError('invalid-input');
    const raw=text(object(object(record).file).url,8192);let u:URL;try{u=new URL(raw);}catch{throw new CloudError('invalid-input');}
    if(u.protocol!=='https:'||!origins.includes(u.origin)||u.username||u.password||u.hash)throw new CloudError('forbidden');
    await options.authorizeFile({url:u.href,kind});const result=await options.requestBytes({url:u.href,maxResponseBytes});
    if(!(result.bytes instanceof Uint8Array)||result.bytes.length>maxResponseBytes)throw new CloudError('capacity');
    return {kind,bytes:result.bytes.slice(),contentType:text(result.contentType,256)};
  }});
}
/** Wire-preserving bounded JSON reader. Does not expand repeats, calculate prescriptions or execute device controls. */
export function readWahooPlan(bytes:Uint8Array):Obj{
  if(!(bytes instanceof Uint8Array)||bytes.length>1048576)throw new CloudError('capacity');let raw:Obj;
  try{raw=object(parseCloudJson(new TextDecoder('utf-8',{fatal:true}).decode(bytes),'lossless-integers'));}catch{throw new CloudError('protocol');}
  const header=object(raw.header);if(typeof header.version!=='string'||!/^\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.-]+)?$/.test(header.version)||!Array.isArray(raw.intervals))throw new CloudError('protocol');
  let nodes=0;const stack:{value:Json;depth:number}[]=[{value:raw,depth:0}];
  while(stack.length){const {value,depth}=stack.pop()!;if(++nodes>65536||depth>32)throw new CloudError('capacity');if(value&&typeof value==='object'){const items=Array.isArray(value)?value:Object.values(value);if(items.length+stack.length>65536)throw new CloudError('capacity');for(const item of items)stack.push({value:item,depth:depth+1});}}
  return raw;
}
