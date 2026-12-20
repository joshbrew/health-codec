import type { IntervalsWireResponses } from './expected-intervals.js';
export type * from './expected-intervals.js';
import { CloudError, parseCloudJson } from '../../../cloud/helpers.js';
import { intervalsRoutes } from './intervals-routes.js';
import type { IntervalsOperation, IntervalsParameters } from './intervals-routes.js';
import type { CloudContext, CloudCredential, CloudMetric, CloudPage, CloudProvider, CloudProviderRecord, CloudRatePolicy, CloudResponse, Json } from '../../../cloud/types.js';
export {intervalsRoutes};
export type {IntervalsOperation,IntervalsParameters};
type Obj={[key:string]:Json};
const origin='https://intervals.icu',base=origin+'/api/v1',day=86400000,encoder=new TextEncoder();
const object=(v:unknown):Obj=>{if(!v||typeof v!=='object'||Array.isArray(v))throw new CloudError('protocol');return v as Obj;};
function text(v:unknown,max=512):string{if(typeof v!=='string'||!v.length||v.length>max||/[\x00-\x1f\x7f]/.test(v))throw new CloudError('invalid-input');return v;}
function secret(v:unknown){const s=text(v,16384);if(/\s/.test(s))throw new CloudError('invalid-input');return s;}
function integer(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):number{if(!Number.isSafeInteger(v)||(v as number)<min||(v as number)>max)throw new CloudError('invalid-input');return v as number;}
function id(v:unknown):string{const s=typeof v==='number'?String(integer(v,1)):text(v,128);if(!/^[A-Za-z0-9_-]+$/.test(s)||s==='0')throw new CloudError('protocol');return s;}
const hex=(v:Uint8Array)=>Array.from(v,b=>b.toString(16).padStart(2,'0')).join('');
const hash=async(v:string)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(v))));
function localDate(v:unknown,dateOnly=false):string{
 const s=text(v,19);if(!/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d)?$/.test(s)||dateOnly&&s.length!==10)throw new CloudError('invalid-input');
 const value=Date.parse(s+(s.length===10?'T00:00:00Z':'Z'));if(!Number.isFinite(value)||new Date(value).toISOString().slice(0,s.length)!==s)throw new CloudError('invalid-input');return s;
}
// Arithmetic on a local calendar only. This is never used as a physiological observation time.
const calendarMs=(v:string)=>Date.parse(localDate(v)+(v.length===10?'T00:00:00Z':'Z'));
const dateAt=(ms:number)=>new Date(ms).toISOString().slice(0,10);
const localAt=(ms:number)=>new Date(ms).toISOString().slice(0,19);
export const intervalsReadScopes=Object.freeze(['ACTIVITY:READ','WELLNESS:READ','CALENDAR:READ','LIBRARY:READ','SETTINGS:READ']);
/** These documented fields contain credentials or bearer invitations, rather than sensor data. */
export const intervalsRedactedKeys=Object.freeze(['icu_api_key','icu_friend_invite_token','shareToken','password','access_token','refresh_token','client_secret']);
function clean(value:Json,depth=0):Json{
 if(depth>64)throw new CloudError('capacity');if(Array.isArray(value))return value.map(v=>clean(v,depth+1));
 if(value&&typeof value==='object'){const out:Obj=Object.create(null);for(const[k,v]of Object.entries(value))if(!intervalsRedactedKeys.includes(k))out[k]=clean(v,depth+1);return out;}return value;
}
function scopes(value:unknown):string[]{
 const list=typeof value==='string'?value.split(/[\s,]+/):value;
 if(!Array.isArray(list)||!list.length||list.length>5||list.some(s=>!intervalsReadScopes.includes(s)))throw new CloudError('forbidden');return [...new Set(list)].sort();
}
export type IntervalsAuthentication={readonly kind:'api-key';readonly apiKey:string}|{readonly kind:'oauth2';readonly accessToken:string;readonly scopes:readonly string[]};
function headers(auth:IntervalsAuthentication):Readonly<Record<string,string>>{
 if(auth?.kind==='api-key'){const key=secret(auth.apiKey);if(!/^[\x21-\x7e]+$/.test(key)||key.includes(':'))throw new CloudError('invalid-input');return Object.freeze({authorization:'Basic '+btoa('API_KEY:'+key),accept:'application/json'});}
 if(auth?.kind!=='oauth2')throw new CloudError('invalid-input');scopes(auth.scopes);return Object.freeze({authorization:'Bearer '+secret(auth.accessToken),accept:'application/json'});
}
interface Parameter {readonly location:string;readonly type:string;readonly format?:string;readonly values?:readonly string[];readonly items?:string;readonly required:boolean}
interface Route {readonly path:string;readonly scope:string;readonly kind:string;readonly parameters:Readonly<Record<string,Parameter>>}
function routeFor(operation:unknown):Route{if(typeof operation!=='string'||!Object.hasOwn(intervalsRoutes,operation))throw new CloudError('invalid-input');return intervalsRoutes[operation as IntervalsOperation];}
function parameter(name:string,value:unknown,p:Parameter):string{
 if(p.type==='boolean'){if(typeof value!=='boolean')throw new CloudError('invalid-input');return String(value);}
 if(p.type==='integer'){if(typeof value==='string'&&p.format==='int64'){if(!/^[0-9]{1,32}$/.test(value))throw new CloudError('invalid-input');return value;}return String(integer(value,0,p.format==='int32'?2147483647:Number.MAX_SAFE_INTEGER));}
 if(p.type==='number'){if(typeof value!=='number'||!Number.isFinite(value))throw new CloudError('invalid-input');return String(value);}
 if(p.type==='array'){
  if(!Array.isArray(value)||value.length>128)throw new CloudError('invalid-input');
  if(p.items==='json'){const s=JSON.stringify(value);if(s.length>8192)throw new CloudError('capacity');for(const v of value)object(v);return s;}
  return value.map(v=>{const s=p.items==='integer'?String(integer(v)):p.items==='number'?(typeof v==='number'&&Number.isFinite(v)?String(v):(()=>{throw new CloudError('invalid-input');})()):text(v,512);if(s.includes(','))throw new CloudError('invalid-input');return s;}).join(',');
 }
 const s=text(value,8192);if(p.values&&!p.values.includes(s))throw new CloudError('invalid-input');
 if(['oldest','newest','date','now','start','end'].includes(name))return localDate(s,name==='date');
 if(p.location==='path')return id(s);return s;
}
function urlFor(operation:IntervalsOperation,input:unknown,format:'json'|'csv'|'zwo'|'mrc'|'erg'|'fit'='json'){
 const route=routeFor(operation),params=input===undefined?{}:object(input);if(Object.keys(params).length>40)throw new CloudError('invalid-input');
 for(const key of Object.keys(params))if(!Object.hasOwn(route.parameters,key)||route.parameters[key].location==='path'&&['ext','format'].includes(key))throw new CloudError('invalid-input');
 let path=route.path.replace('{athleteId}','0');if(path.startsWith('/api/v1/athlete/{id}'))path=path.replace('{id}','0');const q=new URLSearchParams();
 for(const[name,p]of Object.entries(route.parameters)){
  if(p.location==='path'&&['ext','format'].includes(name)){const suffix=format==='json'?'':'.'+format;path=path.replace('{'+name+'}',suffix);continue;}
  const value=params[name];if(value===undefined){if(p.required)throw new CloudError('invalid-input');continue;}
  if(name==='ext'&&p.location==='query'&&!['zwo','mrc','erg','fit'].includes(value as string))throw new CloudError('invalid-input');
  // Bulk activity IDs are an explicit bounded list in one fixed path segment.
  const encoded=name==='ids'?(Array.isArray(value)&&value.length>0?value.map(id).join(','):(()=>{throw new CloudError('invalid-input');})()):parameter(name,value,p);
  if(name==='ids'&&encoded.split(',').length>100)throw new CloudError('capacity');
  if(p.location==='path')path=path.replace('{'+name+'}',encodeURIComponent(encoded));else q.set(name,encoded);
 }
 if(path.includes('{'))throw new CloudError('invalid-input');
 if(params.oldest!==undefined&&params.newest!==undefined&&String(params.oldest)>String(params.newest)||params.start!==undefined&&params.end!==undefined&&String(params.start)>String(params.end))throw new CloudError('invalid-input');
 if(params.limit!==undefined)integer(params.limit,1,10000);
 if(operation==='findBestEfforts'&&params.duration===undefined&&params.distance===undefined)throw new CloudError('invalid-input');
 if(params.start_index!==undefined&&params.end_index!==undefined&&(params.start_index as number)>(params.end_index as number))throw new CloudError('invalid-input');
 return origin+path+(q.size?'?'+q:'');
}
/** Provider supplies a pair: rolling 15-minute quota, UTC-day quota. The 15-minute reset is conservatively bounded. */
export function parseIntervalsRateHeaders(values:Readonly<Record<string,string>>,nowMs:number){
 integer(nowMs);const lower=Object.fromEntries(Object.entries(values).map(([k,v])=>[k.toLowerCase(),v]));
 const pair=(v:string|undefined)=>{if(!v||!/^\d+\s*,\s*\d+$/.test(v))return;const a=v.split(',').map(Number);return a.every(Number.isSafeInteger)?a:undefined;};
 const limit=pair(lower['x-ratelimit-limit']),remaining=pair(lower['x-ratelimit-remaining']);
 if(!limit||!remaining||limit.some((n,i)=>n<1||remaining[i]>n))return null;
 const notBeforeMs=Math.max(remaining[0]===0?nowMs+900000:0,remaining[1]===0?(Math.floor(nowMs/day)+1)*day:0);
 return {rolling15Minutes:{limit:limit[0],remaining:remaining[0]},utcDay:{limit:limit[1],remaining:remaining[1]},notBeforeMs};
}
export interface IntervalsClientOptions {
 readonly request:CloudContext['request'];readonly authentication:IntervalsAuthentication;
 /** Exact previously verified token subject. No coach/athlete selector is accepted by own-account routes. */
 readonly providerUserId?:string;
}
/** Fixed own-athlete routes and complete raw JSON. Host supplies bounded authenticated transport and access/quota policy. */
export function createIntervalsDataClient(options:IntervalsClientOptions){
 if(typeof options.request!=='function')throw new CloudError('invalid-input');const h=headers(options.authentication),subject=options.providerUserId===undefined?undefined:id(options.providerUserId);
 const allowed=(operation:IntervalsOperation)=>{const r=routeFor(operation);if(options.authentication.kind==='oauth2'&&!options.authentication.scopes.includes(r.scope)||operation==='getAthleteSummary'&&options.authentication.kind==='api-key')throw new CloudError('forbidden');return r;};
 const owned=(row:Obj,key:string,expected=subject)=>{if(expected!==undefined&&row[key]!==undefined&&id(row[key])!==expected)throw new CloudError('forbidden');};
 async function perform(operation:IntervalsOperation,input:unknown):Promise<CloudResponse>{const response=await options.request({url:urlFor(operation,input),headers:h,numericMode:'lossless-integers'});return {data:clean(response.data),headers:response.headers};}
 async function parent(activityId:unknown){
  allowed('getActivity');const key=id(activityId),row=object((await perform('getActivity',{id:key,intervals:false})).data);
  if(id(row.id)!==key||row.icu_athlete_id===undefined||subject===undefined)throw new CloudError('forbidden');owned(row,'icu_athlete_id');if(row.source==='STRAVA')throw new CloudError('forbidden');return row;
 }
 async function readRaw<K extends IntervalsOperation>(operation:K,input:IntervalsParameters[K]):Promise<CloudResponse>{
  const r=allowed(operation);if(r.kind!=='json')throw new CloudError('invalid-input');const p=input as unknown as Obj;
  // Validate all parameters before any parent/network request.
  urlFor(operation,input);
  if(r.path.startsWith('/api/v1/activity/')&&operation!=='getActivity')await parent(p.id);
  const result=await perform(operation,input),data=result.data;
  if(operation==='getAthlete'){const row=object(data);id(row.id);owned(row,'id');}
  if(operation==='getActivity'){const row=object(data);if(id(row.id)!==id(p.id))throw new CloudError('protocol');if(subject!==undefined){if(row.icu_athlete_id===undefined)throw new CloudError('forbidden');owned(row,'icu_athlete_id');}}
  if(['listActivities','getActivities','listActivitiesAround','listMatchingActivities','searchForActivitiesFull','searchForActivities'].includes(operation)&&Array.isArray(data))for(const v of data)owned(object(v),'icu_athlete_id');
  if(operation==='showEvent'||operation==='listEvents')for(const v of Array.isArray(data)?data:[data])owned(object(v),'athlete_id');
  if(operation==='getAthleteSummary'){if(subject===undefined||!Array.isArray(data))throw new CloudError('forbidden');for(const v of data){const row=object(v);if(row.athlete_id===undefined)throw new CloudError('protocol');owned(row,'athlete_id');}}
  // Shared library author IDs remain raw authorship, never confused with the connected subject.
  return result;
 }
 /** Expected response for this literal operation. Runtime identity, quota and envelope guards still apply. */
 const read=readRaw as <K extends IntervalsOperation>(operation:K,input:IntervalsParameters[K])=>Promise<CloudResponse<IntervalsWireResponses[K] & Json>>;
 const json=async<K extends IntervalsOperation>(operation:K,input:IntervalsParameters[K])=>(await read(operation,input)).data;
 return Object.freeze({read,
  athlete:Object.freeze({get:()=>json('getAthlete',{}),profile:()=>json('getAthleteProfile',{}),connections:()=>json('getAthleteConnections',{}),sportSettings:()=>json('listSettings',{}),trainingPlan:()=>json('getAthleteTrainingPlan',{}),gear:()=>json('listGear',{}),routes:()=>json('listAthleteRoutes',{}),customItems:()=>json('listCustomItems',{})}),
  activities:Object.freeze({list:(input:IntervalsParameters['listActivities'])=>json('listActivities',input),get:(activityId:string)=>json('getActivity',{id:activityId,intervals:true}),streams:(activityId:string,input:Omit<IntervalsParameters['getActivityStreams'],'id'>={})=>json('getActivityStreams',{...input,id:activityId}),intervals:(activityId:string)=>json('getIntervals',{id:activityId})}),
  wellness:Object.freeze({list:(input:IntervalsParameters['listWellnessRecords']={})=>json('listWellnessRecords',input),get:(date:string)=>json('getRecord',{date})}),
  calendar:Object.freeze({list:(input:IntervalsParameters['listEvents']={})=>json('listEvents',input),get:(eventId:number)=>json('showEvent',{eventId}),tags:()=>json('listTags_1',{})}),
  library:Object.freeze({folders:()=>json('listFolders',{}),workouts:()=>json('listWorkouts',{}),workout:(workoutId:number)=>json('showWorkout',{workoutId}),tags:()=>json('listTags',{})})
 });
}
export interface IntervalsBytesRequest {readonly url:string;readonly headers:Readonly<Record<string,string>>;readonly maxResponseBytes:number}
export interface IntervalsBytesResponse {readonly bytes:Uint8Array;readonly contentType:string}
export interface IntervalsFileOptions extends IntervalsClientOptions {
 /** Host must enforce no redirects/cookies, byte/deadline limits and quota BEFORE buffering. */
 readonly requestBytes:(input:IntervalsBytesRequest)=>Promise<IntervalsBytesResponse>;readonly maxResponseBytes?:number;
}
/** Explicit opaque bytes. Never follows vendor links or opens archives/XML/spreadsheets, and never auto-ingests a file. */
export function createIntervalsFileClient(options:IntervalsFileOptions){
 if(typeof options.requestBytes!=='function')throw new CloudError('invalid-input');const maxResponseBytes=integer(options.maxResponseBytes??8*1024*1024,1,32*1024*1024),api=createIntervalsDataClient(options),h=headers(options.authentication);
 return Object.freeze({async download<K extends IntervalsOperation>(operation:K,input:IntervalsParameters[K],format:'csv'|'zwo'|'mrc'|'erg'|'fit'='csv'){
  const r=routeFor(operation);if(options.authentication.kind==='oauth2'&&!options.authentication.scopes.includes(r.scope)||operation==='getAthleteSummary'&&options.authentication.kind==='api-key')throw new CloudError('forbidden');
  const extensible=/\{(?:ext|format)\}/.test(r.path);
  if(r.kind!=='bytes'&&!extensible)throw new CloudError('invalid-input');
  if(operation==='downloadWorkout_1'){if(!['zwo','mrc','erg','fit'].includes(format))throw new CloudError('invalid-input');}
  else if(!['csv'].includes(format))throw new CloudError('invalid-input');
  const url=urlFor(operation,input,r.kind==='bytes'&&operation!=='downloadWorkout_1'?'json':format);
  if(r.path.startsWith('/api/v1/activity/')){const p=input as unknown as Obj;const parent=object((await api.read('getActivity',{id:id(p.id),intervals:false})).data);if(parent.icu_athlete_id===undefined||options.providerUserId===undefined||id(parent.icu_athlete_id)!==id(options.providerUserId)||parent.source==='STRAVA')throw new CloudError('forbidden');}
  const result=await options.requestBytes({url,headers:{...h,accept:'application/octet-stream'},maxResponseBytes});if(!(result.bytes instanceof Uint8Array)||result.bytes.length>maxResponseBytes)throw new CloudError('capacity');
  return {bytes:result.bytes.slice(),contentType:text(result.contentType,256)};
 }});
}
export interface IntervalsOAuthOptions {readonly clientId:string;readonly redirectUri:string;readonly clientSecret?:string}
function oauthConfig(input:IntervalsOAuthOptions){
 const clientId=secret(input.clientId),clientSecret=input.clientSecret===undefined?undefined:secret(input.clientSecret);let u:URL;try{u=new URL(input.redirectUri);}catch{throw new CloudError('invalid-input');}
 if(u.username||u.password||u.hash||u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname)))throw new CloudError('invalid-input');return {clientId,clientSecret,redirectUri:u.href};
}
/** OAuth public/confidential code exchange. S256 verifier is mandatory; no refresh or expiry is fabricated. */
export function createIntervalsOAuthClient(input:IntervalsOAuthOptions){
 const config=oauthConfig(input);
 return Object.freeze({async exchange(options:{readonly request:CloudContext['request'];readonly code:string;readonly verifier:string;readonly requestedScopes?:readonly string[]}):Promise<CloudCredential>{
  if(!/^[A-Za-z0-9._~-]{43,128}$/.test(options.verifier))throw new CloudError('forbidden');const ceiling=scopes(options.requestedScopes??intervalsReadScopes);
  const fields={client_id:config.clientId,code:secret(options.code),code_verifier:options.verifier,...(config.clientSecret?{client_secret:config.clientSecret}:{})};
  const raw=object((await options.request({url:origin+'/api/oauth/token',method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams(fields).toString(),numericMode:'lossless-integers'})).data);
  if(raw.expires_in!==undefined||raw.expires_at!==undefined||raw.refresh_token!==undefined)throw new CloudError('protocol');
  if(typeof raw.token_type!=='string'||raw.token_type.toLowerCase()!=='bearer')throw new CloudError('protocol');const granted=scopes(raw.scope);if(granted.some(s=>!ceiling.includes(s)))throw new CloudError('forbidden');
  return {kind:'oauth2',accessToken:secret(raw.access_token),scopes:granted,providerData:{athlete:clean(object(raw.athlete))}};
 }});
}
/** Remote disconnect is explicit and separate from local disconnect/purge. */
export async function revokeIntervalsAccess(options:{readonly request:CloudContext['request'];readonly accessToken:string}){await options.request({url:base+'/disconnect-app',method:'DELETE',headers:{authorization:'Bearer '+secret(options.accessToken)},allowEmptyResponse:true});}

export type IntervalsProviderAuthentication={readonly kind:'api-key'}|({readonly kind:'oauth2'}&IntervalsOAuthOptions&{/** Public clients need a stable host-only sealing key; never embed it in an SPA/mobile app. */readonly credentialBindingKey?:Uint8Array});
export interface IntervalsProviderOptions {
 readonly id?:string;readonly authentication:IntervalsProviderAuthentication;readonly scopes?:readonly string[];
 /** Explicit lower bound for initial/full scans; default 90 local-calendar days before the cycle. */
 readonly historyStart?:string;readonly overlapDays?:number;readonly futureCalendarDays?:number;readonly windowDays?:number;
 readonly pageSize?:number;readonly maxWindowsPerCycle?:number;readonly minimumSyncIntervalMs?:number;readonly fullReconciliationMs?:number;readonly rate?:CloudRatePolicy;
 /** Expensive full activity streams are opt-in; preserve anomalies, data2 and irregular timing. */
 readonly streamTypes?:readonly string[];
}
interface Window {from:string;to:string}
interface Cursor {v:1;tag:string;subject:string;metric:string;done:boolean;full:boolean;cycleStartMs:number;lastCompletedStartMs:number;lastFullMs:number;windows:Window[];pending:string[];windowsRead:number}
/** Durable worker-backed own-account acquisition. Snapshots and date windows never infer deletions from a missing collection row. */
export function createIntervalsProvider(options:IntervalsProviderOptions):CloudProvider{
 const providerId=text(options.id??'intervals',128),kind=options.authentication?.kind;if(!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(providerId)||!['api-key','oauth2'].includes(kind))throw new CloudError('invalid-input');
 const requested=scopes(options.scopes??intervalsReadScopes);if(!requested.includes('SETTINGS:READ'))throw new CloudError('forbidden');
 const historyStart=options.historyStart===undefined?undefined:localDate(options.historyStart,true),overlap=integer(options.overlapDays??7,1,3660),future=integer(options.futureCalendarDays??42,0,3660),windowDays=integer(options.windowDays??30,1,366),size=integer(options.pageSize??100,1,250),maxWindows=integer(options.maxWindowsPerCycle??10000,1,1000000),interval=integer(options.minimumSyncIntervalMs??3600000,60000,31536000000),fullEvery=integer(options.fullReconciliationMs??Math.max(7*day,interval),interval,31536000000);
 const streamTypes=options.streamTypes===undefined?undefined:[...options.streamTypes];if(streamTypes){if(!streamTypes.length||streamTypes.length>64||streamTypes.some(t=>!text(t,128)||t.includes(',')))throw new CloudError('invalid-input');}
 const oauth=options.authentication.kind==='oauth2'?oauthConfig(options.authentication):undefined;
 const sealingBytes=options.authentication.kind==='oauth2'?(options.authentication.credentialBindingKey?.slice()??(oauth?.clientSecret?encoder.encode(oauth.clientSecret):undefined)):undefined;
 if(oauth&&(!sealingBytes||sealingBytes.length<16||sealingBytes.length>16384))throw new CloudError('invalid-input');
 const key=sealingBytes?crypto.subtle.importKey('raw',sealingBytes,{name:'HMAC',hash:'SHA-256'},false,['sign','verify']):undefined;
 const tag=hash(JSON.stringify([providerId,kind,oauth?.clientId??null,historyStart??null,overlap,future,windowDays,size,maxWindows,fullEvery,streamTypes??null]));
 const message=(c:CloudCredential,athlete:Json)=>encoder.encode(JSON.stringify([providerId,oauth?.clientId??null,oauth?.redirectUri??null,c.kind,c.accessToken,c.refreshToken??null,c.expiresAtMs??null,c.scopes,athlete]));
 async function validate(c:CloudCredential){
  const granted=scopes(c.scopes);if(c.kind!==kind||granted.some(s=>!requested.includes(s))||c.refreshToken!==undefined||c.expiresAtMs!==undefined)throw new CloudError('forbidden');
  if(oauth){const p=object(c.providerData),binding=text(p.binding,64),athlete=object(p.athlete);if(!/^[a-f0-9]{64}$/.test(binding)||!await crypto.subtle.verify('HMAC',await key!,Uint8Array.from(binding.match(/../g)!,s=>parseInt(s,16)),message(c,athlete)))throw new CloudError('forbidden');}
 }
 function api(ctx:CloudContext){return createIntervalsDataClient({request:async input=>{const response=await ctx.request(input),quota=parseIntervalsRateHeaders(response.headers,ctx.nowMs);if(quota?.notBeforeMs)await ctx.deferRequestsUntil(quota.notBeforeMs);return response;},authentication:ctx.credential.kind==='api-key'?{kind:'api-key',apiKey:ctx.credential.accessToken}:{kind:'oauth2',accessToken:ctx.credential.accessToken,scopes:ctx.credential.scopes},...(ctx.target.providerUserId?{providerUserId:ctx.target.providerUserId}:{})});}
 const snapshots:Record<string,{op:IntervalsOperation;scope:string}>={
  profile:{op:'getAthlete',scope:'SETTINGS:READ'},connections:{op:'getAthleteConnections',scope:'SETTINGS:READ'},'sport-settings':{op:'listSettings',scope:'SETTINGS:READ'},'training-plan':{op:'getAthleteTrainingPlan',scope:'SETTINGS:READ'},gear:{op:'listGear',scope:'SETTINGS:READ'},'custom-items':{op:'listCustomItems',scope:'SETTINGS:READ'},'fitness-model-events':{op:'listFitnessModelEvents',scope:'CALENDAR:READ'},'library-folders':{op:'listFolders',scope:'LIBRARY:READ'},'library-workouts':{op:'listWorkouts',scope:'LIBRARY:READ'}
 };
 const metrics:Record<string,CloudMetric>={};for(const[name,entry]of Object.entries(snapshots))metrics[name]={scopes:[entry.scope],minIntervalMs:interval};
 for(const[name,scope]of Object.entries({activities:'ACTIVITY:READ','activity-details':'ACTIVITY:READ','activity-intervals':'ACTIVITY:READ',wellness:'WELLNESS:READ',calendar:'CALENDAR:READ',...(streamTypes?{'activity-streams':'ACTIVITY:READ'}:{})}))metrics[name]={scopes:[scope],minIntervalMs:interval,objectReconciliation:true};
 async function record(raw:Json,key:string):Promise<CloudProviderRecord>{const row=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:undefined,stamp=row?.start_date;const observed=typeof stamp==='string'&&/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(stamp)?Date.parse(stamp):undefined;return {id:key,revision:await hash(JSON.stringify(raw)),...(observed!==undefined&&Number.isSafeInteger(observed)?{observedTimeMs:observed}:{}),data:raw};}
 async function exact(ctx:CloudContext,metric:string,key:string):Promise<CloudProviderRecord>{
  const client=api(ctx);try{
   if(metric==='wellness'){const value=object((await client.read('getRecord',{date:localDate(key,true)})).data);if(value.id!==key)throw new CloudError('protocol');return record(value,key);}
   if(metric==='calendar'){const value=object((await client.read('showEvent',{eventId:integer(Number(key),1,2147483647)})).data);if(id(value.id)!==key)throw new CloudError('protocol');return record(value,key);}
   const value=object((await client.read('getActivity',{id:key,intervals:metric==='activity-details'})).data);
   if(metric==='activities'||metric==='activity-details')return record(value,key);
   // Parent ownership was just checked. Reuse that one response for this job; never cache it across jobs.
   const request:CloudContext['request']=async input=>input.url===base+'/activity/'+encodeURIComponent(key)+'?intervals=false'?{data:value,headers:{}}:ctx.request(input);
   const detailClient=api({...ctx,request});
   const response=metric==='activity-intervals'?await detailClient.read('getIntervals',{id:key}):await detailClient.read('getActivityStreams',{id:key,types:streamTypes,includeDefaults:false});
   return record({activityId:key,response:response.data},key);
  }catch(error){
   if(!(error instanceof CloudError)||error.upstreamStatus!==404)throw error;
   if(['activity-intervals','activity-streams'].includes(metric)){
    try{await client.read('getActivity',{id:key,intervals:false});return record({activityId:key,availability:'unavailable',response:null},key);}catch(parent){if(!(parent instanceof CloudError)||parent.upstreamStatus!==404)throw parent;}
   }
   return {id:key,deleted:true};
  }
 }
 const provider:CloudProvider={id:providerId,environment:'production',origins:[origin],authKinds:[kind],metrics,maxConcurrency:1,
  // Conservative local sliding budgets, below the documented minimum app/personal limits and per-IP cap.
  rate:options.rate??{app:[{limit:120,windowMs:60000},{limit:2000,windowMs:900000},{limit:4000,windowMs:day}],minRequestSpacingMs:150},
  async verify(ctx){
   await validate(ctx.credential);const row=object((await api(ctx).read('getAthlete',{})).data),subject=id(row.id);
   if(ctx.target.providerUserId!==undefined&&subject!==ctx.target.providerUserId)throw new CloudError('forbidden');
   if(oauth&&id(object(object(ctx.credential.providerData).athlete).id)!==subject)throw new CloudError('forbidden');
   return {providerUserId:subject,scopes:[...ctx.credential.scopes]};
  },
  async fetchPage(ctx):Promise<CloudPage>{
   await validate(ctx.credential);if(!Object.hasOwn(metrics,ctx.metric))throw new CloudError('invalid-input');const subject=id(ctx.target.providerUserId),client=api(ctx);
   if(ctx.notification)return {records:[await exact(ctx,ctx.metric,ctx.metric==='wellness'?localDate(ctx.notification.objectId,true):id(ctx.notification.objectId))],cursor:ctx.cursor,hasMore:false};
   if(Object.hasOwn(snapshots,ctx.metric)){const response=await client.read(snapshots[ctx.metric].op,{} as never);return {records:[await record(response.data,subject)],cursor:null,hasMore:false};}
   function fresh(lastCompletedStartMs=0,lastFullMs=0):Cursor{
    const full=lastFullMs===0||ctx.nowMs-lastFullMs>=fullEvery,earliest=historyStart??dateAt(ctx.nowMs-90*day),start=full?earliest:dateAt(Math.max(calendarMs(earliest),lastCompletedStartMs-overlap*day)),end=dateAt(ctx.nowMs+(ctx.metric==='calendar'?future+1:1)*day);
    return {v:1,tag:'',subject,metric:ctx.metric,done:false,full,cycleStartMs:ctx.nowMs,lastCompletedStartMs,lastFullMs,windows:start>end?[]:[{from:start,to:end}],pending:[],windowsRead:0};
   }
   let cursor:Cursor;if(ctx.cursor===null)cursor=fresh();else{
    const saved=object(ctx.cursor);if(saved.v!==1||saved.tag!==await tag||saved.subject!==subject||saved.metric!==ctx.metric||typeof saved.done!=='boolean'||typeof saved.full!=='boolean'||!Array.isArray(saved.windows)||saved.windows.length>128||!Array.isArray(saved.pending)||saved.pending.length>size)throw new CloudError('protocol');
    integer(saved.cycleStartMs,0,ctx.nowMs);integer(saved.lastCompletedStartMs,0,ctx.nowMs);integer(saved.lastFullMs,0,ctx.nowMs);integer(saved.windowsRead,0,maxWindows);
    for(const w of saved.windows){const win=object(w);if(localDate(win.from)>localDate(win.to))throw new CloudError('protocol');}for(const k of saved.pending)id(k);
    cursor=structuredClone(saved) as unknown as Cursor;if(cursor.done)cursor=fresh(cursor.lastCompletedStartMs,cursor.lastFullMs);
   }
   cursor.tag=await tag;const finish=()=>{cursor.done=!cursor.windows.length&&!cursor.pending.length;if(cursor.done){cursor.lastCompletedStartMs=cursor.cycleStartMs;if(cursor.full)cursor.lastFullMs=ctx.nowMs;}};
   if(cursor.pending.length){const key=cursor.pending[0],value=await exact(ctx,ctx.metric,key);cursor.pending.shift();finish();return {records:[value],cursor:cursor as unknown as Json,hasMore:!cursor.done};}
   if(!cursor.windows.length){finish();return {records:[],cursor:cursor as unknown as Json,hasMore:false};}
   if(cursor.windowsRead>=maxWindows)throw new CloudError('capacity');
   let window=cursor.windows[0],from=calendarMs(window.from),to=calendarMs(window.to);
   // Split the first calendar chunk lazily; durable state is logarithmic rather than proportional to history length.
   if(window.from.length===10&&to-from>=windowDays*day){const end=from+(windowDays-1)*day;cursor.windows.splice(0,1,{from:window.from,to:dateAt(end)},{from:dateAt(end+day),to:window.to});window=cursor.windows[0];from=calendarMs(window.from);to=calendarMs(window.to);}
   const operation=ctx.metric==='wellness'?'listWellnessRecords':ctx.metric==='calendar'?'listEvents':'listActivities';
   const input={oldest:operation==='listActivities'&&window.from.length===10?window.from+'T00:00:00':window.from,newest:operation==='listActivities'&&window.to.length===10?dateAt(to+day)+'T00:00:00':window.to,...(ctx.metric==='wellness'?{}:{limit:size+1}),...(ctx.metric==='calendar'?{resolve:false}:{})};
   const response=await client.read(operation,input),rows=response.data;if(!Array.isArray(rows))throw new CloudError('protocol');cursor.windowsRead++;
   if(rows.length>size){
    if(window.from.length===10&&to>from){const middle=from+Math.floor((to-from)/day/2)*day;cursor.windows.splice(0,1,{from:window.from,to:dateAt(middle)},{from:dateAt(middle+day),to:window.to});}
    else if(ctx.metric!=='calendar'&&ctx.metric!=='wellness'){
     const lo=window.from.length===10?from:calendarMs(window.from),hi=window.to.length===10?to+day:calendarMs(window.to);if(hi-lo<=1000)throw new CloudError('capacity');const middle=lo+Math.floor((hi-lo)/2000)*1000;cursor.windows.splice(0,1,{from:localAt(lo),to:localAt(middle)},{from:localAt(middle),to:localAt(hi)});
    }else throw new CloudError('capacity');
    if(cursor.windows.length>128)throw new CloudError('capacity');return {records:[],cursor:cursor as unknown as Json,hasMore:true};
   }
   cursor.windows.shift();const records:CloudProviderRecord[]=[],keys=new Set<string>();
   for(const raw of rows){const row=object(raw),key=ctx.metric==='wellness'?localDate(row.id,true):id(row.id);if(keys.has(key))throw new CloudError('protocol');keys.add(key);
    const rawLocal=row.start_date_local;
    if(typeof rawLocal==='string'&&!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?$/.test(rawLocal))throw new CloudError('protocol');
    const local=ctx.metric==='wellness'?key:typeof rawLocal==='string'?localDate(rawLocal.slice(0,19)):undefined;
    if(local!==undefined&&(operation==='listActivities'?Date.parse(String(rawLocal)+'Z')<calendarMs(input.oldest)||Date.parse(String(rawLocal)+'Z')>calendarMs(input.newest):local.slice(0,window.from.length)<window.from||local.slice(0,window.to.length)>window.to))throw new CloudError('protocol');
    if(ctx.metric.startsWith('activity-')){
     if(row.source==='STRAVA'||row.icu_athlete_id===undefined)records.push(await record({activityId:key,availability:'restricted-or-incomplete',response:row},key));else cursor.pending.push(key);
    }else records.push(await record(row,key));
   }
   finish();return {records,cursor:cursor as unknown as Json,hasMore:!cursor.done};
  }
 };
 if(oauth)return {...provider,oauth:{authorizationUrl:origin+'/oauth/authorize',clientId:oauth.clientId,redirectUri:oauth.redirectUri,scopes:requested,scopeSeparator:',',pkce:'S256'},async exchangeCode(ctx){
  if(ctx.redirectUri!==oauth.redirectUri||!ctx.verifier||ctx.requestedScopes.some(s=>!requested.includes(s)))throw new CloudError('forbidden');
  const c=await createIntervalsOAuthClient(oauth).exchange({request:ctx.request,code:ctx.code,verifier:ctx.verifier,requestedScopes:ctx.requestedScopes}),athlete=object(object(c.providerData).athlete),binding=hex(new Uint8Array(await crypto.subtle.sign('HMAC',await key!,message(c,athlete))));
  return {...c,providerData:{athlete,binding}};
 }};
 return provider;
}
export interface IntervalsWebhookHint {readonly claimedProviderUserId:string;readonly type:string;readonly timestamp:string;readonly objectIds:readonly string[];readonly authentication:'body-shared-secret';readonly authoritative:false}
/** Secret-checked hints only: no cryptographic body signature, trusted mutation, deletion or raw callback persistence. */
export async function parseIntervalsWebhookHints(body:Uint8Array,options:{readonly secret:string;readonly nowMs:number;readonly maxAgeMs?:number}):Promise<readonly IntervalsWebhookHint[]>{
 if(!(body instanceof Uint8Array)||body.length>65536)throw new CloudError('capacity');let raw:Obj;try{raw=object(parseCloudJson(new TextDecoder('utf-8',{fatal:true}).decode(body),'lossless-integers'));}catch{throw new CloudError('protocol');}
 const digest=(v:string)=>crypto.subtle.digest('SHA-256',encoder.encode(v)),expected=new Uint8Array(await digest(secret(options.secret))),actual=new Uint8Array(await digest(secret(raw.secret)));let difference=0;for(let i=0;i<expected.length;i++)difference|=expected[i]^actual[i];if(difference)throw new CloudError('forbidden');
 integer(options.nowMs);const age=integer(options.maxAgeMs??15*60000,60000,day);if(!Array.isArray(raw.events)||raw.events.length>100)throw new CloudError('capacity');
 return raw.events.map(value=>{const event=object(value),stamp=text(event.timestamp,64),time=Date.parse(stamp);if(!/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(stamp)||!Number.isFinite(time)||time>options.nowMs+60000||time<options.nowMs-age)throw new CloudError('forbidden');const type=text(event.type,128);if(!/^[A-Z_]+$/.test(type))throw new CloudError('protocol');const ids=new Set<string>();
  if(event.activity&&typeof event.activity==='object'&&!Array.isArray(event.activity)&&event.activity.id!==undefined)ids.add(id(event.activity.id));
  for(const name of ['events','deleted_events'])if(Array.isArray(event[name])){if(event[name].length>100)throw new CloudError('capacity');for(const row of event[name])ids.add(id(row&&typeof row==='object'&&!Array.isArray(row)?row.id:row));}
  return {claimedProviderUserId:id(event.athlete_id),type,timestamp:stamp,objectIds:[...ids],authentication:'body-shared-secret',authoritative:false};
 });
}
