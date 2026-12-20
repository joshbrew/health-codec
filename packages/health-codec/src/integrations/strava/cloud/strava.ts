import type { CloudTypedClient } from '../../../cloud/types.js';
import type { StravaWireResponses } from './expected-strava.js';
export type * from './expected-strava.js';
import { CloudError, parseCloudJson, retryAfterMs } from '../../../cloud/helpers.js';
import type { CloudContext, CloudRequest, CloudResponse, Json } from '../../../cloud/types.js';

type Obj={ [key:string]:Json };
type Request=CloudContext['request'];
const origin='https://www.strava.com',api=origin+'/api/v3',encoder=new TextEncoder();
const object=(v:unknown):Obj=>{if(!v||typeof v!=='object'||Array.isArray(v))throw new CloudError('protocol');return v as Obj;};
function text(v:unknown,max=512):string{if(typeof v!=='string'||!v.length||v.length>max||/[\x00-\x1f\x7f]/.test(v))throw new CloudError('invalid-input');return v;}
function secret(v:unknown){const s=text(v,16384);if(/\s/.test(s))throw new CloudError('invalid-input');return s;}
function integer(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):number{if(!Number.isSafeInteger(v)||(v as number)<min||(v as number)>max)throw new CloudError('invalid-input');return v as number;}
/** Decimal wire identifiers stay strings; unsafe JS numbers are rejected rather than rounded. */
function id(v:unknown):string{if(typeof v==='number')return String(integer(v,1));const s=text(v,32);if(!/^[1-9][0-9]{0,31}$/.test(s))throw new CloudError('invalid-input');return s;}
const hex=(v:Uint8Array)=>Array.from(v,b=>b.toString(16).padStart(2,'0')).join('');
export const stravaReadScopes=Object.freeze(['read','read_all','profile:read_all','activity:read','activity:read_all'] as const);
export const stravaStreamKeys=Object.freeze(['time','distance','latlng','altitude','velocity_smooth','heartrate','cadence','watts','temp','moving','grade_smooth'] as const);
export type StravaStreamKey=typeof stravaStreamKeys[number];
function scopeList(v:unknown):string[]{
  const a=typeof v==='string'?v.trim().split(/[\s,]+/):v;
  if(!Array.isArray(a)||!a.length||a.length>5||a.some(s=>!stravaReadScopes.includes(s)))throw new CloudError('forbidden');
  return [...new Set(a)].sort();
}
const subset=(a:readonly string[],b:readonly string[])=>{if(a.some(s=>!b.includes(s)))throw new CloudError('forbidden');};
const nextQuarter=(n:number)=>(Math.floor(n/900000)+1)*900000;
const nextDay=(n:number)=>(Math.floor(n/86400000)+1)*86400000;
function allowedRoute(method:string,path:string):boolean{
  if(method==='POST')return ['/oauth/token','/oauth/revoke','/api/v3/push_subscriptions'].includes(path);
  if(method==='DELETE')return /^\/api\/v3\/push_subscriptions\/[1-9][0-9]{0,31}$/.test(path);
  return method==='GET'&&/^\/api\/v3\/(?:athlete(?:\/(?:activities|zones))?|athletes\/[1-9][0-9]{0,31}\/(?:stats|routes)|activities\/[1-9][0-9]{0,31}(?:\/(?:laps|zones|streams))?|segments\/(?:starred|[1-9][0-9]{0,31}(?:\/streams)?)|segment_efforts(?:\/[1-9][0-9]{0,31}(?:\/streams)?)?|gear\/[A-Za-z][A-Za-z0-9_-]{0,63}|routes\/[1-9][0-9]{0,31}(?:\/(?:streams|export_gpx|export_tcx))?|push_subscriptions)$/.test(path);
}
/** Both overall and non-upload header pairs apply. Returns a deadline, never sleeps/retries. */
export function stravaRetryAt(headers:Readonly<Record<string,string>>,nowMs:number,status?:number):number|null{
  integer(nowMs,0,8640000000000000-86400000);const h:Record<string,string>=Object.create(null);
  for(const [k,v]of Object.entries(headers))h[k.toLowerCase()]=v;
  let gate:number|null=null;
  for(const prefix of ['x-ratelimit','x-readratelimit']){
    const pair=(s:string|undefined)=>{if(!s||!/^\s*\d{1,9}\s*,\s*\d{1,9}\s*$/.test(s))return null;return s.split(',').map(Number);};
    const limit=pair(h[prefix+'-limit']),usage=pair(h[prefix+'-usage']);
    if(limit&&usage){if(usage[0]>=limit[0])gate=Math.max(gate??0,nextQuarter(nowMs));if(usage[1]>=limit[1])gate=Math.max(gate??0,nextDay(nowMs));}
  }
  if(status===429){const retryAt=retryAfterMs(h['retry-after'],nowMs);gate=Math.max(gate??nextQuarter(nowMs),retryAt??0);}
  return gate;
}
export interface StravaTransportOptions {
  readonly fetch?:typeof fetch; readonly clock?:()=>number; readonly timeoutMs?:number; readonly maxResponseBytes?:number;
  /** Local budget, not a quota increase. Shared hosts must reserve app-wide quota in their own request hook. */
  readonly readLimit15Minutes?:number; readonly readLimitPerDay?:number;
}
/** Fixed-origin, single-flight, no-queue transient transport. No data cache, scheduler, logs or automatic retry. */
export function createStravaTransport(options:StravaTransportOptions={}){
  const fetcher=options.fetch??globalThis.fetch,clock=options.clock??Date.now;
  if(typeof fetcher!=='function'||typeof clock!=='function')throw new CloudError('invalid-input');
  const timeout=integer(options.timeoutMs??15000,10,120000),maxBytes=integer(options.maxResponseBytes??1048576,1,4194304);
  const shortLimit=integer(options.readLimit15Minutes??100,1,1000000),dailyLimit=integer(options.readLimitPerDay??1000,1,10000000);
  let shortWindow=-1,dayWindow=-1,shortUsed=0,dayUsed=0,gate=0,busy=false,closed=false,active:AbortController|undefined;
  const request:Request=async(input:CloudRequest):Promise<CloudResponse>=>{
    if(closed)throw new CloudError('closed');if(busy)throw new CloudError('capacity');
    const now=integer(clock(),0,8640000000000000-86400000),quarter=Math.floor(now/900000),day=Math.floor(now/86400000);
    if(quarter!==shortWindow){shortWindow=quarter;shortUsed=0;}if(day!==dayWindow){dayWindow=day;dayUsed=0;}
    let until=gate;if(shortUsed>=shortLimit)until=Math.max(until,nextQuarter(now));if(dayUsed>=dailyLimit)until=Math.max(until,nextDay(now));
    if(until>now)throw new CloudError('rate-limited',until);
    let url:URL;try{url=new URL(input.url);}catch{throw new CloudError('invalid-input');}
    if(url.href.length>8192||url.origin!==origin||url.username||url.password||url.hash||!allowedRoute(input.method??'GET',url.pathname))throw new CloudError('forbidden');
    if(input.responseFormat!==undefined&&!['json','text'].includes(input.responseFormat))throw new CloudError('invalid-input');
    busy=true;shortUsed++;dayUsed++;const controller=new AbortController();active=controller;
    let timer:ReturnType<typeof setTimeout>|undefined,reader:ReadableStreamDefaultReader<Uint8Array>|undefined;
    // Remove each settled listener: one pending cancellation callback, even for tiny chunks.
    function withAbort<T>(operation:Promise<T>,onLate?:(value:T)=>void):Promise<T>{
      return new Promise<T>((resolve,reject)=>{
        let settled=false;
        const abort=()=>{if(settled)return;settled=true;controller.signal.removeEventListener('abort',abort);reject(new CloudError(closed?'closed':'deadline'));};
        controller.signal.addEventListener('abort',abort,{once:true});
        operation.then(value=>{controller.signal.removeEventListener('abort',abort);if(settled){onLate?.(value);return;}settled=true;resolve(value);},error=>{controller.signal.removeEventListener('abort',abort);if(!settled){settled=true;reject(error);}});
        if(controller.signal.aborted)abort();
      });
    }
    const deadline=performance.now()+timeout;timer=setTimeout(()=>controller.abort(),timeout);
    try{
      const response=await withAbort(fetcher(url.href,{method:input.method??'GET',headers:input.headers,body:input.body,redirect:'error',credentials:'omit',cache:'no-store',signal:controller.signal}),late=>{void late.body?.cancel().catch(()=>{});});
      const headers:Record<string,string>=Object.create(null);response.headers.forEach((v,k)=>{if(/^(?:content-type|retry-after|x-(?:read)?ratelimit-(?:limit|usage))$/.test(k))headers[k]=v;});
      gate=Math.max(gate,stravaRetryAt(headers,integer(clock(),0,8640000000000000-86400000),response.status)??0);
      if(!response.ok){void response.body?.cancel().catch(()=>{});throw new CloudError(response.status===429?'rate-limited':response.status===401?'unauthorized':response.status===403?'forbidden':response.status>=500?'transient':'provider-error',gate>now?gate:undefined,response.status);}
      if(Number(response.headers.get('content-length'))>maxBytes){void response.body?.cancel().catch(()=>{});throw new CloudError('capacity');}
      let bytes=new Uint8Array(Math.min(16384,maxBytes)),size=0,chunks=0;
      if(response.body){reader=response.body.getReader();for(;;){
        if(performance.now()>=deadline)throw new CloudError('deadline');
        const item=await withAbort(reader.read());if(item.done)break;
        if(++chunks>65536||size+item.value.byteLength>maxBytes)throw new CloudError('capacity');
        if(size+item.value.byteLength>bytes.length){const next=new Uint8Array(Math.min(maxBytes,Math.max(bytes.length*2,size+item.value.byteLength)));next.set(bytes.subarray(0,size));bytes=next;}
        bytes.set(item.value,size);size+=item.value.byteLength;
      }}
      let source:string;try{source=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,size));}catch{throw new CloudError('protocol');}
      if(input.allowEmptyResponse&&!source.trim())return {data:null,headers};
      if(input.responseFormat==='text')return {data:source,headers};
      if(!/^(?:application\/json|[^;]+\+json)(?:;|$)/i.test(headers['content-type']??''))throw new CloudError('protocol');
      try{return {data:parseCloudJson(source,input.numericMode??'lossless-integers') as Json,headers};}catch{throw new CloudError('protocol');}
    }catch(error){if(error instanceof CloudError)throw error;throw new CloudError(controller.signal.aborted?(closed?'closed':'deadline'):'transient');}
    finally{clearTimeout(timer);if(reader){void reader.cancel().catch(()=>{});reader.releaseLock();}active=undefined;busy=false;}
  };
  return Object.freeze({request,close(){closed=true;active?.abort();}});
}

export interface StravaCredential {
  readonly accessToken:string; readonly refreshToken:string; readonly expiresAtMs:number;
  readonly athleteId:string; readonly scopes:readonly string[];
}
export interface StravaAuthorizationOptions {
  readonly request:Request; readonly clientId:string; readonly clientSecret:string; readonly redirectUri:string;
  readonly clock?:()=>number;
}
function redirect(v:string):URL{
  let u:URL;try{u=new URL(v);}catch{throw new CloudError('invalid-input');}
  if((u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname)))||u.username||u.password||u.hash||u.search)throw new CloudError('invalid-input');return u;
}
/** Confidential host flow from the documented contract; PKCE is not advertised, so none is silently invented. */
export function createStravaAuthorization(options:StravaAuthorizationOptions){
  const clientId=id(options.clientId),clientSecret=secret(options.clientSecret),callback=redirect(options.redirectUri),clock=options.clock??Date.now;
  if(typeof options.request!=='function'||typeof clock!=='function')throw new CloudError('invalid-input');
  const flows=new Map<string,{scopes:readonly string[];expected?:string;expires:number}>();let closed=false;
  const now=()=>integer(clock(),0,8640000000000000-600000);
  const check=()=>{if(closed)throw new CloudError('closed');};
  const collect=()=>{const t=now();for(const [k,v]of flows)if(v.expires<=t)flows.delete(k);return t;};
  function grant(raw:Json,ceiling:readonly string[],athleteId:string,requireScope:boolean):StravaCredential{
    try{
      const data=object(raw);if(typeof data.token_type!=='string'||data.token_type.toLowerCase()!=='bearer')throw new CloudError('protocol');
      const scopes=data.scope===undefined&&!requireScope?[...ceiling]:scopeList(data.scope);subset(scopes,ceiling);
      const absolute=integer(data.expires_at,1,8640000000000)*1000,life=integer(data.expires_in,1,31536000)*1000;
      const expiresAtMs=Math.min(absolute,now()+life);if(expiresAtMs<=now())throw new CloudError('protocol');
      if(data.athlete!==undefined&&id(object(data.athlete).id)!==athleteId)throw new CloudError('forbidden');
      return Object.freeze({accessToken:secret(data.access_token),refreshToken:secret(data.refresh_token),expiresAtMs,athleteId,scopes:Object.freeze(scopes)});
    }catch(e){if(e instanceof CloudError&&e.code==='forbidden')throw e;throw new CloudError('protocol');}
  }
  const token=(fields:Record<string,string>)=>options.request({url:origin+'/oauth/token',method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,...fields}).toString(),numericMode:'lossless-integers'});
  return Object.freeze({
    begin(input:{readonly scopes:readonly string[];readonly expectedAthleteId?:string;readonly approvalPrompt?:'auto'|'force'}){
      check();const t=collect(),scopes=scopeList(input.scopes),expected=input.expectedAthleteId===undefined?undefined:id(input.expectedAthleteId);
      if(flows.size>=32)throw new CloudError('capacity');if(input.approvalPrompt!==undefined&&!['auto','force'].includes(input.approvalPrompt))throw new CloudError('invalid-input');
      const state=hex(crypto.getRandomValues(new Uint8Array(32)));flows.set(state,{scopes,expected,expires:t+600000});
      const url=new URL(origin+'/oauth/authorize');url.search=new URLSearchParams({client_id:clientId,redirect_uri:callback.href,response_type:'code',scope:scopes.join(','),state,approval_prompt:input.approvalPrompt??'auto'}).toString();
      return {url:url.href,state,expiresAtMs:t+600000};
    },
    async complete(callbackUrl:string):Promise<StravaCredential>{
      check();collect();let u:URL;try{u=new URL(callbackUrl);}catch{throw new CloudError('invalid-input');}
      if(u.origin!==callback.origin||u.pathname!==callback.pathname||u.hash||u.username||u.password)throw new CloudError('forbidden');
      for(const key of ['state','code','scope','error'])if(u.searchParams.getAll(key).length>1)throw new CloudError('forbidden');
      const state=text(u.searchParams.get('state'),64),flow=flows.get(state);if(!flow)throw new CloudError('forbidden');flows.delete(state);
      if(u.searchParams.has('error'))throw new CloudError('unauthorized');
      const accepted=scopeList(u.searchParams.get('scope'));subset(accepted,flow.scopes);
      const data=object((await token({grant_type:'authorization_code',code:secret(u.searchParams.get('code'))})).data);check();
      // The token response, not the browser callback, is authoritative for the final capability ceiling.
      const athleteId=id(object(data.athlete).id);if(flow.expected!==undefined&&flow.expected!==athleteId)throw new CloudError('forbidden');
      const credential=grant(data,accepted,athleteId,true);
      const profile=object((await options.request({url:api+'/athlete',headers:{authorization:'Bearer '+credential.accessToken},numericMode:'lossless-integers'})).data);
      if(id(profile.id)!==athleteId)throw new CloudError('forbidden');check();return credential;
    },
    async refresh(previous:StravaCredential):Promise<StravaCredential>{
      check();const ceiling=scopeList(previous.scopes),athleteId=id(previous.athleteId);
      const response=await token({grant_type:'refresh_token',refresh_token:secret(previous.refreshToken)});
      // The same refresh/access token is valid when Strava returns an existing grant with >1h left.
      const result=grant(response.data,ceiling,athleteId,false);check();return result;
    },
    async revoke(tokenValue:string,hint?:'access_token'|'refresh_token'){
      check();if(hint!==undefined&&!['access_token','refresh_token'].includes(hint))throw new CloudError('invalid-input');
      const basic=btoa(clientId+':'+clientSecret);
      await options.request({url:origin+'/oauth/revoke',method:'POST',headers:{authorization:'Basic '+basic,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({token:secret(tokenValue),...(hint?{token_type_hint:hint}:{})}).toString(),allowEmptyResponse:true});
    },
    close(){closed=true;flows.clear();}
  });
}

export interface StravaPageOptions {readonly page?:number;readonly perPage?:number}
export interface StravaActivitiesOptions extends StravaPageOptions {readonly before?:number;readonly after?:number}
export interface StravaEffortsOptions {readonly segmentId:string;readonly startDateLocal?:string;readonly endDateLocal?:string;readonly perPage?:number}
export interface StravaClientOptions {
  readonly request:Request; readonly credential:StravaCredential; readonly clock?:()=>number;
  /** Required acknowledgement that subscription-only endpoints may fail without the athlete's entitlement. */
  readonly allowSubscriberEndpoints?:boolean;
}
function page(v:StravaPageOptions={}):Record<string,string>{return {page:String(integer(v.page??1,1,1000000)),per_page:String(integer(v.perPage??30,1,200))};}
const localComparable=(s:string)=>Date.parse(s.endsWith('Z')||/[+-]\d\d:\d\d$/.test(s)?s:s+'Z');
function dateLocal(v:string):string{
  const s=text(v,64),m=/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.\d{1,9})?(?:Z|[+-](\d\d):(\d\d))?$/.exec(s);
  if(!m)throw new CloudError('invalid-input');
  const year=+m[1],month=+m[2],day=+m[3],leap=year%4===0&&(year%100!==0||year%400===0),days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
  if(month<1||month>12||day<1||day>days[month-1]||+m[4]>23||+m[5]>59||+m[6]>59||(m[7]!==undefined&&(+m[7]>23||+m[8]>59))||!Number.isFinite(localComparable(s)))throw new CloudError('invalid-input');return s;
}
/** Twenty own-account read operations, one explicitly requested page/object per call. No durable engine provider. */
export function createStravaClient(options:StravaClientOptions){
  if(typeof options.request!=='function')throw new CloudError('invalid-input');
  const c=options.credential,athlete=id(c.athleteId),accessToken=secret(c.accessToken),scopes=scopeList(c.scopes),expires=integer(c.expiresAtMs,1,8640000000000000),clock=options.clock??Date.now;
  const scopesAny=(a:readonly string[])=>{if(!a.some(s=>scopes.includes(s)))throw new CloudError('forbidden');};
  const activityGrant=()=>scopesAny(['activity:read','activity:read_all']);
  const subscriber=()=>{if(options.allowSubscriberEndpoints!==true)throw new CloudError('forbidden');};
  let closed=false;
  const read=async(path:string,query:Record<string,string>={},format:'json'|'text'='json'):Promise<Json>=>{
    if(closed)throw new CloudError('closed');if(integer(clock(),0,8640000000000000)>=expires)throw new CloudError('reauthorization-required');
    const url=new URL(api+path);url.search=new URLSearchParams(query).toString();
    const r=await options.request({url:url.href,headers:{authorization:'Bearer '+accessToken},numericMode:'lossless-integers',responseFormat:format});
    if(closed)throw new CloudError('closed');return r.data;
  };
  const owner=(value:Json,key:'athlete'|'id'='athlete')=>{const o=object(value);if(id(key==='id'?o.id:object(o.athlete).id)!==athlete)throw new CloudError('forbidden');return o;};
  const ownedActivity=async(value:string,all=false)=>{activityGrant();const pathId=id(value);const raw=owner(await read('/activities/'+pathId,{include_all_efforts:String(all)}));if(id(raw.id)!==pathId)throw new CloudError('protocol');return raw;};
  const ownedRoute=async(value:string)=>{scopesAny(['read','read_all']);const pathId=id(value),raw=owner(await read('/routes/'+pathId));if(id(raw.id)!==pathId)throw new CloudError('protocol');return raw;};
  const ownedEffort=async(value:string)=>{subscriber();activityGrant();const pathId=id(value),raw=owner(await read('/segment_efforts/'+pathId));if(id(raw.id)!==pathId)throw new CloudError('protocol');return raw;};
  const list=(v:Json,max=200)=>{if(!Array.isArray(v)||v.length>max)throw new CloudError('protocol');return v;};
  const xml=(v:Json)=>{if(typeof v!=='string'||!v.length||v.length>4194304||v.includes('\0'))throw new CloudError('protocol');return v;};
  const streams=(keys:readonly StravaStreamKey[],segment=false)=>{
    const allowed:readonly string[]=segment?['distance','latlng','altitude']:stravaStreamKeys;
    if(!Array.isArray(keys)||!keys.length||keys.length>11||keys.some(k=>!allowed.includes(k)))throw new CloudError('invalid-input');
    return {keys:[...new Set(keys)].join(','),key_by_type:'true'};
  };
  const client=Object.freeze({
    async athlete(){return owner(await read('/athlete'),'id');},
    async stats(){scopesAny(['read','read_all']);return object(await read('/athletes/'+athlete+'/stats'));},
    async zones(){scopesAny(['profile:read_all']);return object(await read('/athlete/zones'));},
    async activities(input:StravaActivitiesOptions={}){
      activityGrant();const q=page(input);if(input.before!==undefined)q.before=String(integer(input.before));if(input.after!==undefined)q.after=String(integer(input.after));
      if(input.before!==undefined&&input.after!==undefined&&input.before<=input.after)throw new CloudError('invalid-input');
      const data=list(await read('/athlete/activities',q));for(const row of data)owner(row);return data;
    },
    async activity(activityId:string,includeAllEfforts=false){if(typeof includeAllEfforts!=='boolean')throw new CloudError('invalid-input');return ownedActivity(activityId,includeAllEfforts);},
    async laps(activityId:string){await ownedActivity(activityId);const data=list(await read('/activities/'+id(activityId)+'/laps'),10000);for(const row of data)owner(row);return data;},
    async activityZones(activityId:string){subscriber();await ownedActivity(activityId);return list(await read('/activities/'+id(activityId)+'/zones'));},
    async activityStreams(activityId:string,keys:readonly StravaStreamKey[]){const q=streams(keys);await ownedActivity(activityId);return read('/activities/'+id(activityId)+'/streams',q);},
    async starredSegments(input:StravaPageOptions={}){scopesAny(['read','read_all']);return list(await read('/segments/starred',page(input)));},
    async segment(segmentId:string){scopesAny(['read','read_all']);const raw=object(await read('/segments/'+id(segmentId)));if(id(raw.id)!==id(segmentId))throw new CloudError('protocol');return raw;},
    async segmentStreams(segmentId:string,keys:readonly StravaStreamKey[]){scopesAny(['read','read_all']);return read('/segments/'+id(segmentId)+'/streams',streams(keys,true));},
    async segmentEfforts(input:StravaEffortsOptions){
      subscriber();activityGrant();const q:Record<string,string>={segment_id:id(input.segmentId),per_page:String(integer(input.perPage??30,1,200))};
      if(input.startDateLocal!==undefined)q.start_date_local=dateLocal(input.startDateLocal);if(input.endDateLocal!==undefined)q.end_date_local=dateLocal(input.endDateLocal);
      if(q.start_date_local&&q.end_date_local&&localComparable(q.start_date_local)>=localComparable(q.end_date_local))throw new CloudError('invalid-input');
      const data=list(await read('/segment_efforts',q));for(const row of data)owner(row);return data;
    },
    segmentEffort:ownedEffort,
    async segmentEffortStreams(effortId:string,keys:readonly StravaStreamKey[]){scopesAny(['read_all']);const q=streams(keys);await ownedEffort(effortId);return read('/segment_efforts/'+id(effortId)+'/streams',q);},
    async gear(gearId:string){
      // Gear has no owner field. Prove membership using the detailed own-athlete inventory first.
      scopesAny(['profile:read_all']);const value=text(gearId,64);if(!/^[A-Za-z][A-Za-z0-9_-]*$/.test(value))throw new CloudError('invalid-input');
      const profile=owner(await read('/athlete'),'id');
      const inventory=[...(Array.isArray(profile.bikes)?profile.bikes:[]),...(Array.isArray(profile.shoes)?profile.shoes:[])];
      if(!inventory.some(g=>object(g).id===value))throw new CloudError('forbidden');
      const raw=object(await read('/gear/'+value));if(raw.id!==value)throw new CloudError('protocol');return raw;
    },
    async routes(input:StravaPageOptions={}){scopesAny(['read','read_all']);const data=list(await read('/athletes/'+athlete+'/routes',page(input)));for(const row of data)owner(row);return data;},
    route:ownedRoute,
    async routeStreams(routeId:string){await ownedRoute(routeId);return read('/routes/'+id(routeId)+'/streams');},
    async routeGPX(routeId:string){await ownedRoute(routeId);return xml(await read('/routes/'+id(routeId)+'/export_gpx',{},'text'));},
    async routeTCX(routeId:string){await ownedRoute(routeId);return xml(await read('/routes/'+id(routeId)+'/export_tcx',{},'text'));},
    close(){closed=true;}
  });
 return client as CloudTypedClient<typeof client,StravaReadOutputs>;
}

export interface StravaEvent {
  readonly id:string;readonly ownerId:string;readonly objectId:string;readonly subscriptionId:string;readonly eventTimeMs:number;
  readonly action:'purge-account'|'evict-activity'|'refresh-activity'|'athlete-update';readonly raw:Json;
}
/** Signed POST only. The independent signing secret is not assumed to be the OAuth secret or GET verify token. */
export async function verifyStravaWebhook(input:{readonly body:Uint8Array;readonly signature:string;readonly signingSecret:string;readonly nowMs:number;readonly subscriptionId:string;readonly expectedAthleteId:string}):Promise<StravaEvent>{
  if(!(input.body instanceof Uint8Array)||input.body.length>16384)throw new CloudError('capacity');
  const body=input.body.slice(),now=integer(input.nowMs,0,8640000000000000),signature=text(input.signature,160);
  const parts=signature.split(',').map(s=>s.trim()),t=parts.find(s=>s.startsWith('t='))?.slice(2),sig=parts.find(s=>s.startsWith('v1='))?.slice(3);
  if(parts.length!==2||!t||!/^\d{1,13}$/.test(t)||!sig||!/^[a-fA-F0-9]{64}$/.test(sig)||Math.abs(now/1000-Number(t))>300)throw new CloudError('forbidden');
  const key=await crypto.subtle.importKey('raw',encoder.encode(secret(input.signingSecret)),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  const prefix=encoder.encode(t+'.'),message=new Uint8Array(prefix.length+body.length);message.set(prefix);message.set(body,prefix.length);
  if(!await crypto.subtle.verify('HMAC',key,Uint8Array.from(sig.match(/../g)!,x=>parseInt(x,16)),message))throw new CloudError('forbidden');
  let raw:Obj;try{raw=object(parseCloudJson(new TextDecoder('utf-8',{fatal:true}).decode(body),'lossless-integers'));}catch{throw new CloudError('protocol');}
  const ownerId=id(raw.owner_id),objectId=id(raw.object_id),subscriptionId=id(raw.subscription_id),eventTimeMs=integer(raw.event_time,0,8640000000000)*1000;
  if(ownerId!==id(input.expectedAthleteId)||subscriptionId!==id(input.subscriptionId)||eventTimeMs>now+300000)throw new CloudError('forbidden');
  if(!['activity','athlete'].includes(raw.object_type as string)||!['create','update','delete'].includes(raw.aspect_type as string))throw new CloudError('protocol');
  const updates=object(raw.updates);
  if(raw.object_type==='athlete'&&objectId!==ownerId)throw new CloudError('forbidden');
  const action:StravaEvent['action']=raw.object_type==='athlete'?(updates.authorized==='false'||raw.aspect_type==='delete'?'purge-account':'athlete-update'):(raw.aspect_type==='delete'||updates.private!==undefined?'evict-activity':'refresh-activity');
  // Canonical logical identity survives a newly signed retry and JSON key reordering.
  let nodes=0;
  const canonical=(v:Json,depth=0):string=>{
    if(++nodes>4096||depth>32)throw new CloudError('capacity');
    return Array.isArray(v)?'['+v.map(x=>canonical(x,depth+1)).join(',')+']':(v&&typeof v==='object')?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k],depth+1)).join(',')+'}':JSON.stringify(v);
  };
  const eventId=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(canonical(raw)))));
  return {id:eventId,ownerId,objectId,subscriptionId,eventTimeMs,action,raw};
}
/** HTTP GET subscription challenge; host must send returned JSON within two seconds. */
export function stravaWebhookChallenge(query:URLSearchParams,expectedVerifyToken:string){
  const expected=secret(expectedVerifyToken);
  for(const name of ['hub.mode','hub.verify_token','hub.challenge'])if(query.getAll(name).length!==1)throw new CloudError('forbidden');
  if(query.get('hub.mode')!=='subscribe'||query.get('hub.verify_token')!==expected)throw new CloudError('forbidden');
  return {'hub.challenge':text(query.get('hub.challenge'),1024)};
}
/** Explicit host administration only. Listing/deletion credentials are query parameters in Strava's contract. */
export function createStravaSubscriptionClient(options:{readonly request:Request;readonly clientId:string;readonly clientSecret:string}){
  if(typeof options.request!=='function')throw new CloudError('invalid-input');const credentials={client_id:id(options.clientId),client_secret:secret(options.clientSecret)};
  return Object.freeze({
    async list(){const url=new URL(api+'/push_subscriptions');url.search=new URLSearchParams(credentials).toString();const raw=(await options.request({url:url.href,numericMode:'lossless-integers'})).data;if(!Array.isArray(raw)||raw.length>1)throw new CloudError('protocol');return raw;},
    async create(callbackUrl:string,verifyToken:string){const callback=redirect(callbackUrl);if(callback.protocol!=='https:'||callback.href.length>255)throw new CloudError('invalid-input');return object((await options.request({url:api+'/push_subscriptions',method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...credentials,callback_url:callback.href,verify_token:secret(verifyToken)}).toString(),numericMode:'lossless-integers'})).data);},
    async delete(subscriptionId:string){const url=new URL(api+'/push_subscriptions/'+id(subscriptionId));url.search=new URLSearchParams(credentials).toString();await options.request({url:url.href,method:'DELETE',allowEmptyResponse:true});}
  });
}

/** Native read outputs; key_by_type stream objects preserve channel-specific arrays and units. */
export interface StravaReadOutputs {"athlete":StravaWireResponses["getLoggedInAthlete"];
"stats":StravaWireResponses["getStats"];
"zones":StravaWireResponses["getLoggedInAthleteZones"];
"activities":StravaWireResponses["getLoggedInAthleteActivities"];
"activity":StravaWireResponses["getActivityById"];
"laps":StravaWireResponses["getLapsByActivityId"];
"activityZones":StravaWireResponses["getZonesByActivityId"];
"activityStreams":StravaWireResponses["getActivityStreams"];
"starredSegments":StravaWireResponses["getLoggedInAthleteStarredSegments"];
"segment":StravaWireResponses["getSegmentById"];
"segmentStreams":StravaWireResponses["getSegmentStreams"];
"segmentEfforts":StravaWireResponses["getEffortsBySegmentId"];
"segmentEffort":StravaWireResponses["getSegmentEffortById"];
"segmentEffortStreams":StravaWireResponses["getSegmentEffortStreams"];
"gear":StravaWireResponses["getGearById"];
"routes":StravaWireResponses["getRoutesByAthleteId"];
"route":StravaWireResponses["getRouteById"];
"routeStreams":StravaWireResponses["getRouteStreams"]}
