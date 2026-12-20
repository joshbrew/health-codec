import type { CloudTypedClient } from '../../../cloud/types.js';
import type { PolarAccessLinkWireGetResponses, PolarAccessLinkWireResponses } from './expected-polar-accesslink.js';
export type * from './expected-polar-accesslink.js';
import { CloudError, parseCloudJson, verifyHmacSha256 } from '../../../cloud/helpers.js';
import type { CloudContext, CloudCredential, CloudMetric, CloudOAuthConfig, CloudPage, CloudProvider, CloudProviderRecord, CloudRatePolicy, CloudRequest, CloudTarget, Json } from '../../../cloud/types.js';
const origin = 'https://www.polaraccesslink.com', base = `${origin}/v3`, day = 86400000, encoder = new TextEncoder();
type Obj = { [key: string]: Json };
const object = (v: unknown): Obj => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw new CloudError('protocol'); return v as Obj; };
const text = (v: unknown, max = 512): string => { if (typeof v !== 'string' || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw new CloudError('invalid-input'); return v; };
const integer = (v: unknown, min: number, max: number): number => { if (!Number.isSafeInteger(v) || (v as number) < min || (v as number) > max) throw new CloudError('invalid-input'); return v as number; };
const opaque = (v: unknown): string => { const s = text(v,128); if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new CloudError('invalid-input'); return s; };
const decimal = (v: unknown): string => { const s = typeof v === 'number' ? String(integer(v,1,Number.MAX_SAFE_INTEGER)) : text(v,19); if (!/^[1-9][0-9]{0,18}$/.test(s) || BigInt(s)>9223372036854775807n) throw new CloudError('protocol'); return s; };
const date = (v: unknown): string => { const s=text(v,10); if (!/^\d{4}-\d\d-\d\d$/.test(s) || !Number.isFinite(Date.parse(s+'T00:00:00Z')) || new Date(s+'T00:00:00Z').toISOString().slice(0,10)!==s) throw new CloudError('invalid-input'); return s; };
const time = (v: unknown): number | undefined => { if (typeof v !== 'string' || !/(Z|[+-]\d\d:\d\d)$/.test(v)) return; const n=Date.parse(v); return Number.isSafeInteger(n) && n>=0 ? n : undefined; };
const hex = (b: Uint8Array) => Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
const digest = async (s: string) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(s))));
const basic = (id: string, secret: string) => { if (id.includes(':')) throw new CloudError('invalid-input'); return `Basic ${btoa(String.fromCharCode(...encoder.encode(text(id,256)+':'+text(secret,4096))))}`; };
function queryRange(input: PolarDateRange = {}, required = false, maxDays = 28) {
  const query = new URLSearchParams();
  if (input.from === undefined && input.to === undefined && !required) return query;
  const from=date(input.from),to=date(input.to);
  if (from>to || (Date.parse(to)-Date.parse(from))/day >= maxDays) throw new CloudError('invalid-input');
  query.set('from',from);query.set('to',to);return query;
}
function flags(query: URLSearchParams, input: object, names: readonly string[]) {
  for (const name of names) { const v=(input as Record<string,unknown>)[name]; if (v!==undefined) {if (typeof v!=='boolean')throw new CloudError('invalid-input');query.set(name,String(v));} } return query;
}
function subject(value: unknown): string {
  if (typeof value === 'number' || typeof value === 'string' && /^\d+$/.test(value)) return decimal(value);
  const u=new URL(text(value));
  if (!['https://www.polaraccesslink.com','https://polaraccesslink.com'].includes(u.origin) || u.search || u.hash || !/^\/v3\/users\/[1-9][0-9]*$/.test(u.pathname)) throw new CloudError('protocol');
  return decimal(u.pathname.split('/').at(-1));
}
export const polarAccessLinkScope = 'accesslink.read_all';
export const polarWebhookEvents = Object.freeze(['EXERCISE','SLEEP','CONTINUOUS_HEART_RATE','SLEEP_WISE_CIRCADIAN_BEDTIME','SLEEP_WISE_ALERTNESS','ACTIVITY_SUMMARY','PHYSICAL_INFORMATION']);
export interface PolarDateRange { readonly from?: string; readonly to?: string }
export interface PolarExerciseOptions { readonly samples?: boolean; readonly zones?: boolean; readonly route?: boolean }
export interface PolarActivityOptions extends PolarDateRange { readonly steps?: boolean; readonly activity_zones?: boolean; readonly inactivity_stamps?: boolean }
export type PolarExportFormat = 'fit' | 'tcx' | 'gpx';
export type PolarTransactionKind = 'exercise' | 'activity' | 'physical';
export interface PolarAccessLinkClientOptions {
  readonly request: CloudContext['request']; readonly accessToken: string; readonly userId: string;
  /** Host must enforce the same origin/deadline/streaming byte limits, app quotas and participant policy as JSON requests. */
  readonly requestBytes?: (input: CloudRequest & { readonly maxResponseBytes: number }) => Promise<{ bytes: Uint8Array; contentType: string }>;
  readonly maxExportBytes?: number;
}
/** Whole declared user read surface; raw JSON retained, all writes/exports are explicit calls. No timers or discovery. */
export function createPolarAccessLinkClient(options: PolarAccessLinkClientOptions) {
  const request=options.request, user=decimal(options.userId), headers=Object.freeze({authorization:`Bearer ${text(options.accessToken,16384)}`}), limit=integer(options.maxExportBytes??8388608,1,33554432);
  if(typeof request!=='function')throw new CloudError('invalid-input');
  const send=async(path:string,method:CloudRequest['method']='GET',body?:Json,query?:URLSearchParams)=>(await request({url:base+path+(query?.size?'?'+query:''),method,headers:{...headers,...(body===undefined?{}:{'content-type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)}),numericMode:'lossless-integers',...(method==='PUT'?{allowEmptyResponse:true}:{})})).data;
  const download=async(path:string,query?:URLSearchParams)=>{
    if(!options.requestBytes)throw new CloudError('invalid-input');
    const result=await options.requestBytes({url:base+path+(query?.size?'?'+query:''),headers:{...headers,accept:path.endsWith('/fit')?'application/octet-stream':'application/xml'},maxResponseBytes:limit});
    if(!(result.bytes instanceof Uint8Array) || result.bytes.length>limit)throw new CloudError('capacity');
    return {bytes:new Uint8Array(result.bytes),contentType:text(result.contentType,256)};
  };
  const transaction=(kind:PolarTransactionKind,id?:string|number)=>{
    if(!['exercise','activity','physical'].includes(kind))throw new CloudError('invalid-input');
    const name=kind==='physical'?'physical-information':kind;
    return `/users/${user}/${name}-transactions`+(id===undefined?'':'/'+decimal(id));
  };
  const resource=(kind:PolarTransactionKind,tx:string|number,id:string|number)=>transaction(kind,tx)+'/'+(kind==='physical'?'physical-informations':kind==='activity'?'activities':'exercises')+'/'+decimal(id);
  const biosensing=(kind:string,input?:PolarDateRange)=>send('/users/biosensing/'+kind,'GET',undefined,queryRange(input));
  const client=Object.freeze({
    user:()=>send('/users/'+user), register:(memberId:string)=>send('/users','POST',{'member-id':text(memberId,128)}), unregister:()=>send('/users/'+user,'DELETE'),
    physicalInfo:()=>send('/users/physical-info'),
    exercises:(input:PolarExerciseOptions={})=>send('/exercises','GET',undefined,flags(new URLSearchParams(),input,['samples','zones','route'])),
    exercise:(id:string,input:PolarExerciseOptions={})=>send('/exercises/'+opaque(id),'GET',undefined,flags(new URLSearchParams(),input,['samples','zones','route'])),
    exportExercise:(id:string,format:PolarExportFormat)=>{if(!['fit','tcx','gpx'].includes(format))throw new CloudError('invalid-input');return download('/exercises/'+opaque(id)+'/'+format);},
    activities:(input:PolarActivityOptions={})=>send('/users/activities','GET',undefined,flags(queryRange(input),input,['steps','activity_zones','inactivity_stamps'])),
    activity:(d:string,input:Omit<PolarActivityOptions,'from'|'to'>={})=>send('/users/activities/'+date(d),'GET',undefined,flags(new URLSearchParams(),input,['steps','activity_zones','inactivity_stamps'])),
    activitySamples:(input:PolarDateRange={})=>send('/users/activities/samples','GET',undefined,queryRange(input)),
    activitySamplesForDate:(d:string)=>send('/users/activities/samples/'+date(d)),
    sleep:()=>send('/users/sleep'),sleepForDate:(d:string)=>send('/users/sleep/'+date(d)),availableSleep:()=>send('/users/sleep/available'),
    nightlyRecharge:()=>send('/users/nightly-recharge'),nightlyRechargeForDate:(d:string)=>send('/users/nightly-recharge/'+date(d)),
    continuousHeartRate:(input:PolarDateRange)=>send('/users/continuous-heart-rate','GET',undefined,queryRange(input,true)),continuousHeartRateForDate:(d:string)=>send('/users/continuous-heart-rate/'+date(d)),
    cardioLoad:()=>send('/users/cardio-load'),cardioLoadForDate:(d:string)=>send('/users/cardio-load/'+date(d)),cardioLoadRange:(input:PolarDateRange)=>send('/users/cardio-load/date','GET',undefined,queryRange(input,true)),
    cardioLoadDays:(days:number)=>send('/users/cardio-load/period/days/'+integer(days,1,180)),cardioLoadMonths:(months:number)=>send('/users/cardio-load/period/months/'+integer(months,1,6)),
    alertness:(input?:PolarDateRange)=>send('/users/sleepwise/alertness'+(input?'/date':''),'GET',undefined,input?queryRange(input,true):undefined),
    circadianBedtime:(input?:PolarDateRange)=>send('/users/sleepwise/circadian-bedtime'+(input?'/date':''),'GET',undefined,input?queryRange(input,true):undefined),
    bodyTemperature:(input?:PolarDateRange)=>biosensing('bodytemperature',input),skinTemperature:(input?:PolarDateRange)=>biosensing('skintemperature',input),skinContacts:(input?:PolarDateRange)=>biosensing('skincontacts',input),ecg:(input?:PolarDateRange)=>biosensing('ecg',input),spo2:(input?:PolarDateRange)=>biosensing('spo2',input),
    legacy:Object.freeze({
      create:(kind:PolarTransactionKind)=>send(transaction(kind),'POST'),list:(kind:PolarTransactionKind,tx:string|number)=>send(transaction(kind,tx)),
      /** Acknowledges consumption upstream. Call only after durable persistence; never used by the poller. */
      commit:(kind:PolarTransactionKind,tx:string|number)=>send(transaction(kind,tx),'PUT'),
      read:(kind:PolarTransactionKind,tx:string|number,id:string|number)=>send(resource(kind,tx,id)),
      activitySteps:(tx:string|number,id:string|number)=>send(resource('activity',tx,id)+'/step-samples'),activityZones:(tx:string|number,id:string|number)=>send(resource('activity',tx,id)+'/zone-samples'),
      heartRateZones:(tx:string|number,id:string|number)=>send(resource('exercise',tx,id)+'/heart-rate-zones'),availableSamples:(tx:string|number,id:string|number)=>send(resource('exercise',tx,id)+'/samples'),
      sample:(tx:string|number,id:string|number,type:number)=>send(resource('exercise',tx,id)+'/samples/'+integer(type,0,65535)),
      export:(tx:string|number,id:string|number,format:PolarExportFormat,includePauseTimes?:boolean)=>{if(!['fit','tcx','gpx'].includes(format)||includePauseTimes!==undefined&&(format!=='gpx'||typeof includePauseTimes!=='boolean'))throw new CloudError('invalid-input');return download(resource('exercise',tx,id)+'/'+format,includePauseTimes===undefined?undefined:new URLSearchParams({includePauseTimes:String(includePauseTimes)}));}
    })
  });
 return client as CloudTypedClient<typeof client,PolarAccessLinkReadOutputs>;
}
/** Client-wide notifications/webhook administration. Host must authorize these app-wide operations. */
export function createPolarAccessLinkAdministration(options:{request:CloudContext['request'];clientId:string;clientSecret:string}) {
  const headers={authorization:basic(options.clientId,options.clientSecret),'content-type':'application/json'};
  const send=async(path:string,method:CloudRequest['method']='GET',body?:Json)=>(await options.request({url:base+path,method,headers,...(body===undefined?{}:{body:JSON.stringify(body)}),numericMode:'lossless-integers',...(['/webhooks/activate','/webhooks/deactivate'].includes(path)?{allowEmptyResponse:true}:{})})).data;
  const config=(input:{events?:readonly string[];url?:string},partial=false):Obj=>{
    const value:Obj={};if(!partial||input.events!==undefined){if(!input.events?.length||input.events.length>7||new Set(input.events).size!==input.events.length||input.events.some(e=>!polarWebhookEvents.includes(e)))throw new CloudError('invalid-input');value.events=[...input.events];}
    if(!partial||input.url!==undefined){const u=new URL(text(input.url,2048));if(u.protocol!=='https:'||u.username||u.password||u.hash)throw new CloudError('invalid-input');value.url=u.href;}
    if(!Object.keys(value).length)throw new CloudError('invalid-input');return value;
  };
  const client=Object.freeze({notifications:()=>send('/notifications'),webhook:()=>send('/webhooks'),createWebhook:(input:{events:readonly string[];url:string})=>send('/webhooks','POST',config(input)),updateWebhook:(id:string,input:{events?:readonly string[];url?:string})=>send('/webhooks/'+opaque(id),'PATCH',config(input,true)),activateWebhook:()=>send('/webhooks/activate','POST'),deactivateWebhook:()=>send('/webhooks/deactivate','POST'),deleteWebhook:(id:string)=>send('/webhooks/'+opaque(id),'DELETE')});
 return client as CloudTypedClient<typeof client,{notifications:PolarAccessLinkWireResponses['list'];webhook:PolarAccessLinkWireResponses['getWebhook'];createWebhook:PolarAccessLinkWireResponses['createWebhook'];updateWebhook:PolarAccessLinkWireResponses['updateWebhook'];activateWebhook:PolarAccessLinkWireResponses['POST /v3/webhooks/activate'];deactivateWebhook:PolarAccessLinkWireResponses['POST /v3/webhooks/deactivate'];deleteWebhook:PolarAccessLinkWireResponses['deleteWebhook']}>;
}
export interface PolarAccessLinkOptions {
  readonly clientId:string;readonly clientSecret:string;readonly redirectUri:string;readonly historyStartDate:string;
  readonly id?:string;readonly minimumSyncIntervalMs?:number;readonly windowDays?:number;readonly reconciliationDays?:number;
  /** Explicit consent to create a missing Polar app registration, with a stable host-owned opaque member ID. */
  readonly registerMemberId?:(target:CloudTarget)=>string|Promise<string>;
  readonly webhookSigningSecret?:string;readonly webhookMaxAgeMs?:number;
  readonly registeredUsers?:number;readonly rate?:CloudRatePolicy;
  /** S256 by default. No automatic downgrade; any host override must carry its documented reason. */
  readonly oauthPkce?:CloudOAuthConfig['pkce'];
}
export const polarAccessLinkMetrics=Object.freeze(['profile','physical-info','exercises','activities','activity-samples','continuous-heart-rate','sleep','available-sleep','nightly-recharge','cardio-load','alertness','circadian-bedtime','body-temperature','skin-temperature','skin-contacts','ecg','spo2']);
const ranged=new Set(['activities','activity-samples','continuous-heart-rate','cardio-load','body-temperature','skin-temperature','skin-contacts','ecg','spo2']);
function rows(metric:string,value:Json):Obj[] {
  if(value===null)return [];
  if(Array.isArray(value))return value.map(object);
  const root=object(value),key=({sleep:'nights','nightly-recharge':'recharges','available-sleep':'available'} as Record<string,string>)[metric];
  if(key){if(!Array.isArray(root[key]))throw new CloudError('protocol');return (root[key] as Json[]).map(object);}
  if(metric==='continuous-heart-rate'&&typeof root.date==='string')return [root];
  if(['profile','physical-info'].includes(metric))return [root];
  throw new CloudError('protocol');
}
/** Independent server-side Polar V3 adapter. Nothing registers, polls or uploads at construction. */
export function createPolarAccessLinkProvider(options:PolarAccessLinkOptions):CloudProvider {
  const clientId=text(options.clientId,256),secret=text(options.clientSecret,4096),id=text(options.id??'polar-accesslink',128),auth=basic(clientId,secret),start=date(options.historyStartDate);
  if(!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(id))throw new CloudError('invalid-input');
  const redirect=new URL(options.redirectUri);
  if(redirect.username||redirect.password||redirect.hash||redirect.protocol!=='https:'&&!(redirect.protocol==='http:'&&['127.0.0.1','[::1]'].includes(redirect.hostname)))throw new CloudError('invalid-input');
  const windowDays=integer(options.windowDays??28,1,28),overlap=integer(options.reconciliationDays??7,1,365),spacing=integer(options.minimumSyncIntervalMs??900000,1000,31536000000),users=integer(options.registeredUsers??0,0,9000);
  const signing=options.webhookSigningSecret===undefined?undefined:text(options.webhookSigningSecret,4096),age=integer(options.webhookMaxAgeMs??8*day,60000,31*day),register=options.registerMemberId;
  const metrics:Record<string,CloudMetric>=Object.fromEntries([...polarAccessLinkMetrics,'events'].map(key=>[key,{scopes:[polarAccessLinkScope],minIntervalMs:spacing}]));
  const binding=async(access:string,user:string)=>{
    const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
    return hex(new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(JSON.stringify([id,clientId,user,access])))));
  };
  const request=async(ctx:Pick<CloudContext,'request'|'deferRequestsUntil'|'nowMs'>,input:CloudRequest)=>{
    const result=await ctx.request(input);
    const pair=(v:string|undefined)=>v&&/^\d{1,8}\s*,\s*\d{1,8}$/.test(v)?v.split(',').map(Number):undefined;
    const usage=pair(result.headers['ratelimit-usage']),limits=pair(result.headers['ratelimit-limit']),resets=pair(result.headers['ratelimit-reset']);
    if(usage&&limits&&resets&&resets.every(n=>n<=31536000)){
      const exhausted=resets.filter((_,i)=>usage[i]>=limits[i]);if(exhausted.length)await ctx.deferRequestsUntil(ctx.nowMs+Math.max(...exhausted)*1000);
    }
    return result;
  };
  const identity=async(ctx:CloudContext)=>{
    const data=object(ctx.credential.providerData),user=decimal(data.userId);
    if(ctx.credential.kind!=='oauth2'||ctx.credential.scopes.length!==1||ctx.credential.scopes[0]!==polarAccessLinkScope||data.binding!==await binding(ctx.credential.accessToken,user)||ctx.target.providerUserId!==undefined&&ctx.target.providerUserId!==user)throw new CloudError('forbidden');
    return user;
  };
  const dataClient=(ctx:CloudContext,user:string)=>createPolarAccessLinkClient({request:input=>request(ctx,input),accessToken:ctx.credential.accessToken,userId:user});
  const record=async(ctx:CloudContext,metric:string,row:Obj):Promise<CloudProviderRecord>=>{
    for(const key of ['polar_user','polar-user','polar-user-id'])if(row[key]!==undefined&&subject(row[key])!==ctx.target.providerUserId)throw new CloudError('forbidden');
    let key:string;
    if(['profile','physical-info'].includes(metric))key=text(ctx.target.providerUserId);
    else if(metric==='exercises')key=opaque(row.id);
    else if(['activities','activity-samples','continuous-heart-rate','sleep','available-sleep','nightly-recharge','cardio-load','skin-temperature'].includes(metric))key=date(metric==='activities'?text(row.start_time).slice(0,10):metric==='skin-temperature'?row.sleep_date:row.date);
    else {
      const stamp=['body-temperature','skin-contacts'].includes(metric)?text(row.start_time):['ecg','spo2'].includes(metric)?row.test_time:text(row.period_start_time);
      if(stamp===undefined||stamp===null||typeof stamp!=='string'&&typeof stamp!=='number')throw new CloudError('protocol');
      key=await digest(JSON.stringify([metric,stamp,row.source_device_id??null,row.measurement_type??null,row.sensor_location??null,row.result_type??null]));
    }
    let observed=time(row.sleep_start_time)??time(row.period_start_time)??time(row.start_time);
    // Only these two documented fields explicitly declare UTC despite omitting the Z in examples.
    const utcBare=(v:Json|undefined)=>typeof v==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?$/.test(v)?time(v+'Z'):time(v);
    const knownUtc=['body-temperature','skin-contacts'].includes(metric),revision=knownUtc?utcBare(row.modified_time):undefined;
    if(knownUtc)observed=utcBare(row.start_time);
    return {id:key,...(observed===undefined?{}:{observedTimeMs:observed}),...(revision===undefined?{}:{revision:new Date(revision).toISOString()}),data:row};
  };
  return {
    id,environment:'production',authKinds:['oauth2'],origins:[origin,'https://polarremote.com'],metrics,maxConcurrency:1,
    rate:options.rate??{app:[{limit:500+users*20,windowMs:900000},{limit:5000+users*100,windowMs:day}],resetAfterHeader:'ratelimit-reset',resetAfterHeaderFormat:'polar-pairs'},
    oauth:{authorizationUrl:'https://flow.polar.com/oauth2/authorization',clientId,redirectUri:redirect.href,scopes:[polarAccessLinkScope],pkce:options.oauthPkce??'S256'},
    async exchangeCode(ctx):Promise<CloudCredential>{
      if(ctx.redirectUri!==redirect.href||ctx.requestedScopes.length!==1||ctx.requestedScopes[0]!==polarAccessLinkScope)throw new CloudError('forbidden');
      const row=object((await request(ctx,{url:'https://polarremote.com/v2/oauth2/token',method:'POST',headers:{authorization:auth,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',code:text(ctx.code,4096),redirect_uri:ctx.redirectUri,...(ctx.verifier?{code_verifier:ctx.verifier}:{})}).toString(),numericMode:'lossless-integers'})).data);
      if(typeof row.token_type!=='string'||row.token_type.toLowerCase()!=='bearer'||row.scope!==undefined&&row.scope!==polarAccessLinkScope)throw new CloudError('protocol');
      const access=text(row.access_token,16384),user=decimal(row.x_user_id),expires=row.expires_in===undefined?undefined:ctx.nowMs+integer(row.expires_in,1,315360000)*1000;
      if(ctx.target.providerUserId!==undefined&&ctx.target.providerUserId!==user)throw new CloudError('forbidden');
      return {kind:'oauth2',accessToken:access,scopes:[polarAccessLinkScope],...(expires===undefined?{}:{expiresAtMs:expires}),providerData:{userId:user,binding:await binding(access,user),...(row.expires_in===undefined?{}:{expires_in:row.expires_in})}};
    },
    async verify(ctx){
      const user=await identity(ctx),client=dataClient(ctx,user),member=register?text(await register(Object.freeze({...ctx.target})),128):undefined;
      let value:Json;
      try{value=await client.user();}catch(error){if(!(error instanceof CloudError)||error.upstreamStatus!==404)throw error;value=null;}
      if(value===null){
        if(member===undefined)throw new CloudError('forbidden');
        try{value=await client.register(member);}catch(error){if(!(error instanceof CloudError)||error.upstreamStatus!==409)throw error;value=await client.user();}
      }
      const row=object(value);
      if(decimal(row['polar-user-id'])!==user||member!==undefined&&row['member-id']!==member)throw new CloudError('forbidden');
      return {providerUserId:user,scopes:[polarAccessLinkScope]};
    },
    async fetchPage(ctx):Promise<CloudPage>{
      const user=await identity(ctx),client=dataClient(ctx,user),metric=ctx.metric;
      if(metric==='events')return {records:[],cursor:ctx.cursor,hasMore:false};
      if(!polarAccessLinkMetrics.includes(metric))throw new CloudError('invalid-input');
      if(ctx.notification){
        const n=ctx.notification;if(n.deleted)throw new CloudError('protocol');let value:Json;
        try{value=metric==='exercises'?await client.exercise(opaque(n.objectId),{samples:true,zones:true,route:true}):metric==='sleep'?await client.sleepForDate(date(n.objectId)):metric==='continuous-heart-rate'?await client.continuousHeartRateForDate(date(n.objectId)):metric==='activities'?await client.activity(date(n.objectId),{steps:true,activity_zones:true,inactivity_stamps:true}):metric==='activity-samples'?await client.activitySamplesForDate(date(n.objectId)):(()=>{throw new CloudError('invalid-input');})();}
        catch(error){if(error instanceof CloudError&&error.upstreamStatus===404)throw new CloudError('transient',undefined,404);throw error;}
        if(value===null)throw new CloudError('transient');
        const result=await record(ctx,metric,object(value));if(result.id!==n.objectId)throw new CloudError('protocol');return {records:[result],cursor:ctx.cursor,hasMore:false};
      }
      const today=new Date(ctx.nowMs).toISOString().slice(0,10),tag=await digest(JSON.stringify([start,windowDays,overlap]));
      let cursor:Obj|null=null,input:PolarDateRange|undefined;
      if(ranged.has(metric)){
        const floor=metric==='activities'||metric==='activity-samples'?new Date(ctx.nowMs-364*day).toISOString().slice(0,10):start;
        if(ctx.cursor===null)cursor={v:1,tag,user,metric,from:start<floor?floor:start,until:today,done:false};
        else{cursor=structuredClone(object(ctx.cursor));if(cursor.v!==1||cursor.tag!==tag||cursor.user!==user||cursor.metric!==metric||typeof cursor.done!=='boolean')throw new CloudError('protocol');date(cursor.from);date(cursor.until);if((cursor.until as string)>today)throw new CloudError('protocol');if(cursor.done)cursor={...cursor,from:new Date(Math.max(Date.parse(start),Date.parse(cursor.until as string)-(overlap-1)*day)).toISOString().slice(0,10),until:today,done:false};}
        let from=date(cursor.from);if(from<floor)from=floor;const until=date(cursor.until);if(from>until)throw new CloudError('invalid-input');
        const to=new Date(Math.min(Date.parse(until),Date.parse(from)+(windowDays-1)*day)).toISOString().slice(0,10);input={from,to};
        cursor={...cursor,from:to===until?from:new Date(Date.parse(to)+day).toISOString().slice(0,10),done:to===until};
      }
      let value:Json;
      switch(metric){
        case 'profile':value=await client.user();break;case 'physical-info':value=await client.physicalInfo();break;
        case 'exercises':value=await client.exercises({samples:true,zones:true,route:true});break;
        case 'activities':value=await client.activities({...input,steps:true,activity_zones:true,inactivity_stamps:true});break;case 'activity-samples':value=await client.activitySamples(input);break;
        case 'continuous-heart-rate':value=await client.continuousHeartRate(input!);break;case 'cardio-load':value=await client.cardioLoadRange(input!);break;
        case 'sleep':value=await client.sleep();break;case 'available-sleep':value=await client.availableSleep();break;case 'nightly-recharge':value=await client.nightlyRecharge();break;
        case 'alertness':value=await client.alertness();break;case 'circadian-bedtime':value=await client.circadianBedtime();break;
        case 'body-temperature':value=await client.bodyTemperature(input);break;case 'skin-temperature':value=await client.skinTemperature(input);break;case 'skin-contacts':value=await client.skinContacts(input);break;
        case 'ecg':value=await client.ecg(input);break;case 'spo2':value=await client.spo2(input);break;default:throw new CloudError('invalid-input');
      }
      const list=rows(metric,value);if(list.length>1000)throw new CloudError('capacity');
      const records=[];for(const row of list)records.push(await record(ctx,metric,row));
      return {records,cursor:cursor as Json,hasMore:cursor?.done===false};
    },
    ...(signing?{async verifyWebhook(input:Parameters<NonNullable<CloudProvider['verifyWebhook']>>[0]){
      const event=await verifyPolarAccessLinkWebhook({...input,signingSecret:signing,maxAgeMs:age});if(event.ping)throw new CloudError('invalid-input');
      const metrics:string[]=[],objects:{metric:string;notification:{objectId:string;eventTimeMs:number;deleted:boolean}}[]=[];
      const route=(metric:string,key:string)=>objects.push({metric,notification:{objectId:key,eventTimeMs:event.eventTimeMs,deleted:false}});
      if(event.event==='EXERCISE')route('exercises',opaque(event.data.entity_id));
      else if(event.event==='SLEEP')route('sleep',date(event.data.date));
      else if(event.event==='CONTINUOUS_HEART_RATE')route('continuous-heart-rate',date(event.data.date));
      else if(event.event==='ACTIVITY_SUMMARY'){route('activities',date(event.data.date));route('activity-samples',date(event.data.date));}
      else if(event.event==='PHYSICAL_INFORMATION')metrics.push('physical-info');
      else{queryRange({from:event.data.from as string,to:event.data.to as string},true);metrics.push(event.event==='SLEEP_WISE_ALERTNESS'?'alertness':'circadian-bedtime');}
      return {id:event.id,providerUserId:event.userId,metrics,objects,records:[{metric:'events',record:{id:event.id,observedTimeMs:event.eventTimeMs,data:event.data}}]};
    }}:{})
  };
}
/** Call for PING before engine ingestion; returns no subject for that app-wide challenge. */
export async function verifyPolarAccessLinkWebhook(input:{headers:Readonly<Record<string,string>>;body:Uint8Array;nowMs:number;signingSecret:string;maxAgeMs?:number}) {
  const secret=text(input.signingSecret,4096),age=integer(input.maxAgeMs??8*day,60000,31*day),now=integer(input.nowMs,0,Number.MAX_SAFE_INTEGER);
  if(!(input.body instanceof Uint8Array)||input.body.length>65536)throw new CloudError('forbidden');const body=new Uint8Array(input.body);
  if(!await verifyHmacSha256(encoder.encode(secret),body,input.headers['polar-webhook-signature']??''))throw new CloudError('forbidden');
  let event:Obj;try{event=object(parseCloudJson(new TextDecoder('utf-8',{fatal:true}).decode(body),'lossless-integers'));}catch{throw new CloudError('protocol');}
  const stamp=time(event.timestamp),kind=text(event.event,64);
  if(stamp===undefined||now-stamp>age||stamp>now+300000||input.headers['polar-webhook-event']!==kind)throw new CloudError('forbidden');
  if(kind==='PING')return {ping:true as const,event:kind,eventTimeMs:stamp,id:await digest(JSON.stringify(['PING',event.timestamp])),data:event};
  if(!polarWebhookEvents.includes(kind))throw new CloudError('protocol');const user=decimal(event.user_id);
  return {ping:false as const,event:kind,eventTimeMs:stamp,userId:user,id:await digest(JSON.stringify([user,kind,event.entity_id??null,event.date??null,event.from??null,event.to??null,event.timestamp])),data:event};
}

/** Expected native read responses. Transaction controls and binary exports retain their original declarations. */
export interface PolarAccessLinkReadOutputs {
/** GET /v3/users/{user-id}. Native clocks/units and source-specific score definitions are preserved. */
readonly user:PolarAccessLinkWireGetResponses["/v3/users/{user-id}"];
/** GET /v3/users/physical-info. Native clocks/units and source-specific score definitions are preserved. */
readonly physicalInfo:PolarAccessLinkWireGetResponses["/v3/users/physical-info"];
/** GET /v3/exercises. Native clocks/units and source-specific score definitions are preserved. */
readonly exercises:PolarAccessLinkWireGetResponses["/v3/exercises"];
/** GET /v3/exercises/{exerciseId}. Native clocks/units and source-specific score definitions are preserved. */
readonly exercise:PolarAccessLinkWireGetResponses["/v3/exercises/{exerciseId}"];
/** GET /v3/users/activities. Native clocks/units and source-specific score definitions are preserved. */
readonly activities:PolarAccessLinkWireGetResponses["/v3/users/activities"];
/** GET /v3/users/activities/{date}. Native clocks/units and source-specific score definitions are preserved. */
readonly activity:PolarAccessLinkWireGetResponses["/v3/users/activities/{date}"];
/** GET /v3/users/activities/samples. Native clocks/units and source-specific score definitions are preserved. */
readonly activitySamples:PolarAccessLinkWireGetResponses["/v3/users/activities/samples"];
/** GET /v3/users/activities/samples/{date}. Native clocks/units and source-specific score definitions are preserved. */
readonly activitySamplesForDate:PolarAccessLinkWireGetResponses["/v3/users/activities/samples/{date}"];
/** GET /v3/users/sleep. Native clocks/units and source-specific score definitions are preserved. */
readonly sleep:PolarAccessLinkWireGetResponses["/v3/users/sleep"];
/** GET /v3/users/sleep/{date}. Native clocks/units and source-specific score definitions are preserved. */
readonly sleepForDate:PolarAccessLinkWireGetResponses["/v3/users/sleep/{date}"];
/** GET /v3/users/sleep/available. Native clocks/units and source-specific score definitions are preserved. */
readonly availableSleep:PolarAccessLinkWireGetResponses["/v3/users/sleep/available"];
/** GET /v3/users/nightly-recharge. Native clocks/units and source-specific score definitions are preserved. */
readonly nightlyRecharge:PolarAccessLinkWireGetResponses["/v3/users/nightly-recharge"];
/** GET /v3/users/nightly-recharge/{date}. Native clocks/units and source-specific score definitions are preserved. */
readonly nightlyRechargeForDate:PolarAccessLinkWireGetResponses["/v3/users/nightly-recharge/{date}"];
/** GET /v3/users/continuous-heart-rate. Native clocks/units and source-specific score definitions are preserved. */
readonly continuousHeartRate:PolarAccessLinkWireGetResponses["/v3/users/continuous-heart-rate"];
/** GET /v3/users/continuous-heart-rate/{date}. Native clocks/units and source-specific score definitions are preserved. */
readonly continuousHeartRateForDate:PolarAccessLinkWireGetResponses["/v3/users/continuous-heart-rate/{date}"];
/** GET /v3/users/cardio-load. Native clocks/units and source-specific score definitions are preserved. */
readonly cardioLoad:PolarAccessLinkWireGetResponses["/v3/users/cardio-load"];
/** GET /v3/users/cardio-load/{date}. Native clocks/units and source-specific score definitions are preserved. */
readonly cardioLoadForDate:PolarAccessLinkWireGetResponses["/v3/users/cardio-load/{date}"];
/** GET /v3/users/cardio-load/date. Native clocks/units and source-specific score definitions are preserved. */
readonly cardioLoadRange:PolarAccessLinkWireGetResponses["/v3/users/cardio-load/date"];
/** GET /v3/users/cardio-load/period/days/{days}. Native clocks/units and source-specific score definitions are preserved. */
readonly cardioLoadDays:PolarAccessLinkWireGetResponses["/v3/users/cardio-load/period/days/{days}"];
/** GET /v3/users/cardio-load/period/months/{months}. Native clocks/units and source-specific score definitions are preserved. */
readonly cardioLoadMonths:PolarAccessLinkWireGetResponses["/v3/users/cardio-load/period/months/{months}"];
/** GET /v3/users/sleepwise/alertness. Native clocks/units and source-specific score definitions are preserved. */
readonly alertness:PolarAccessLinkWireGetResponses["/v3/users/sleepwise/alertness"];
/** GET /v3/users/sleepwise/circadian-bedtime. Native clocks/units and source-specific score definitions are preserved. */
readonly circadianBedtime:PolarAccessLinkWireGetResponses["/v3/users/sleepwise/circadian-bedtime"];
/** GET /v3/users/biosensing/bodytemperature. Native clocks/units and source-specific score definitions are preserved. */
readonly bodyTemperature:PolarAccessLinkWireGetResponses["/v3/users/biosensing/bodytemperature"];
/** GET /v3/users/biosensing/skintemperature. Native clocks/units and source-specific score definitions are preserved. */
readonly skinTemperature:PolarAccessLinkWireGetResponses["/v3/users/biosensing/skintemperature"];
/** GET /v3/users/biosensing/skincontacts. Native clocks/units and source-specific score definitions are preserved. */
readonly skinContacts:PolarAccessLinkWireGetResponses["/v3/users/biosensing/skincontacts"];
/** GET /v3/users/biosensing/ecg. Native clocks/units and source-specific score definitions are preserved. */
readonly ecg:PolarAccessLinkWireGetResponses["/v3/users/biosensing/ecg"];
/** GET /v3/users/biosensing/spo2. Native clocks/units and source-specific score definitions are preserved. */
readonly spo2:PolarAccessLinkWireGetResponses["/v3/users/biosensing/spo2"];
readonly legacy:{
readonly activitySteps:PolarAccessLinkWireResponses['getStepSamples'];
readonly activityZones:PolarAccessLinkWireResponses['getZoneSamples'];
readonly heartRateZones:PolarAccessLinkWireResponses['getHeartRateZones'];
readonly availableSamples:PolarAccessLinkWireResponses['getAvailableSamples'];
readonly sample:PolarAccessLinkWireResponses['getSamples'];
};
}
