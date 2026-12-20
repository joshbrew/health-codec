import type { RideWithGpsWireResponses } from './expected-ridewithgps.js';
export type * from './expected-ridewithgps.js';
import { CloudError, parseCloudJson } from '../../../cloud/helpers.js';
import { rideWithGpsRoutes } from './ridewithgps-routes.js';
import type { RideWithGpsOperation, RideWithGpsParameters } from './ridewithgps-routes.js';
import type { CloudContext, CloudCredential, CloudMetric, CloudPage, CloudProvider, CloudProviderRecord, CloudRatePolicy, CloudResponse, Json } from '../../../cloud/types.js';
export {rideWithGpsRoutes};
export type {RideWithGpsOperation,RideWithGpsParameters};
type Obj={[key:string]:Json};
const origin='https://ridewithgps.com',base=origin+'/api/v1',encoder=new TextEncoder(),day=86400000;
const object=(v:unknown):Obj=>{if(!v||typeof v!=='object'||Array.isArray(v))throw new CloudError('protocol');return v as Obj;};
function text(v:unknown,max=512):string{if(typeof v!=='string'||!v.length||v.length>max||/[\x00-\x1f\x7f]/.test(v))throw new CloudError('invalid-input');return v;}
function secret(v:unknown){const s=text(v,16384);if(/\s/.test(s))throw new CloudError('invalid-input');return s;}
function integer(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):number{if(!Number.isSafeInteger(v)||(v as number)<min||(v as number)>max)throw new CloudError('invalid-input');return v as number;}
function id(v:unknown):string{const s=typeof v==='number'?String(integer(v,1)):text(v,32);if(!/^[1-9][0-9]{0,31}$/.test(s))throw new CloudError('protocol');return s;}
const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const hash=async(v:string)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(v))));
function timestamp(v:unknown,allowDate=false):string{
 const s=text(v,64),m=/^(\d{4}-\d\d-\d\d)(?:T(\d\d:\d\d:\d\d)(?:\.\d{1,9})?(Z|[+-]\d\d:\d\d))?$/.exec(s);
 if(!m||!allowDate&&!m[2])throw new CloudError('protocol');
 const local=m[1]+'T'+(m[2]??'00:00:00'),n=Date.parse(local+'Z');if(!Number.isFinite(n)||new Date(n).toISOString().slice(0,19)!==local||!Number.isFinite(Date.parse(s)))throw new CloudError('protocol');return s;
}
export const rideWithGpsScopes=Object.freeze(['user']);
function scopes(value:unknown):string[]{const list=typeof value==='string'?value.trim().split(/[\s,]+/):value;if(!Array.isArray(list)||list.length!==1||list[0]!=='user')throw new CloudError('forbidden');return ['user'];}
export const rideWithGpsRedactedKeys=Object.freeze(['api_key','auth_token','access_token','refresh_token','client_secret','password','privacy_code','guest_code','guide_code','invite_url']);
const urlSecrets=new Set([...rideWithGpsRedactedKeys,'token']);
function clean(value:Json,depth=0):Json{
 if(depth>64)throw new CloudError('capacity');if(Array.isArray(value))return value.map(v=>clean(v,depth+1));
 if(value&&typeof value==='object'){const out:Obj=Object.create(null);for(const[k,v]of Object.entries(value))if(!rideWithGpsRedactedKeys.includes(k))out[k]=clean(v,depth+1);return out;}
 if(typeof value==='string'&&/^https?:\/\//i.test(value)){try{const url=new URL(value);let changed=false;for(const k of [...url.searchParams.keys()])if(urlSecrets.has(k.toLowerCase())){url.searchParams.delete(k);changed=true;}if(changed)return url.href;}catch{/* Preserve opaque non-URL data. */}}return value;
}
/** Native fields are not converted. Course-point t is a cue string; trip-point t is Unix seconds. */
export const rideWithGpsTrackUnits=Object.freeze({trip:Object.freeze({x:'longitude degrees',y:'latitude degrees',d:'metres',e:'metres',t:'Unix seconds',s:'km/h',T:'degrees Celsius',h:'bpm',c:'rpm',p:'watts',pb:'percent L/R',lap:'boolean',k:'exclude-from-metrics boolean',m:'user-modified boolean'}),route:Object.freeze({x:'longitude degrees',y:'latitude degrees',d:'metres',e:'metres',S:'surface enum',R:'highway enum'}),course:Object.freeze({x:'longitude degrees',y:'latitude degrees',d:'metres',i:'track index string',t:'cue type string',n:'cue text',_e:'user-edited boolean'})});
export type RideWithGpsAuthentication={readonly kind:'basic';readonly apiKey:string;readonly authToken:string}|{readonly kind:'oauth2';readonly accessToken:string};
function authHeaders(auth:RideWithGpsAuthentication):Readonly<Record<string,string>>{
 if(auth?.kind==='oauth2')return Object.freeze({authorization:'Bearer '+secret(auth.accessToken),accept:'application/json'});
 if(auth?.kind!=='basic')throw new CloudError('invalid-input');const key=secret(auth.apiKey),token=secret(auth.authToken);if(!/^[\x21-\x7e]+$/.test(key+token)||key.includes(':'))throw new CloudError('invalid-input');return Object.freeze({authorization:'Basic '+btoa(key+':'+token),accept:'application/json'});
}
interface Parameter {readonly location:string;readonly type:string;readonly required:boolean;readonly values?:readonly string[];readonly minimum?:number;readonly maximum?:number}
interface Route {readonly path:string;readonly root:string|null;readonly kind:string;readonly organization:boolean;readonly parameters:Readonly<Record<string,Parameter>>}
function routeFor(operation:unknown):Route{if(typeof operation!=='string'||!Object.hasOwn(rideWithGpsRoutes,operation))throw new CloudError('invalid-input');return rideWithGpsRoutes[operation as RideWithGpsOperation];}
function urlFor(operation:RideWithGpsOperation,input:unknown={}){
 const route=routeFor(operation),params=object(input);if(Object.keys(params).length>20)throw new CloudError('invalid-input');for(const k of Object.keys(params))if(!Object.hasOwn(route.parameters,k))throw new CloudError('invalid-input');
 let path=route.path;const query=new URLSearchParams();
 for(const[name,p]of Object.entries(route.parameters)){
  const raw=params[name];if(raw===undefined){if(p.required)throw new CloudError('invalid-input');continue;}
  let value:string;if(p.location==='path'&&name!=='format')value=id(raw);
  else if(p.type==='integer'){if(typeof raw==='string'&&!/^(?:0|[1-9][0-9]{0,15})$/.test(raw))throw new CloudError('invalid-input');value=String(integer(typeof raw==='string'?Number(raw):raw,p.minimum??0,p.maximum??Number.MAX_SAFE_INTEGER));}
  else{value=name==='since'?timestamp(raw,true):text(raw,name==='privacy_code'?2048:512);if(p.values&&!p.values.includes(value)&&!(name==='visibility'&&['members_only','managers_only'].includes(value)))throw new CloudError('invalid-input');}
  if(p.location==='path')path=path.replace('{'+name+'}',encodeURIComponent(value));else query.set(name,value);
 }
 if(path.includes('{'))throw new CloudError('invalid-input');for(const pair of [['distance_min','distance_max'],['elevation_gain_min','elevation_gain_max']])if(params[pair[0]]!==undefined&&params[pair[1]]!==undefined&&Number(params[pair[0]])>Number(params[pair[1]]))throw new CloudError('invalid-input');
 return origin+path+(query.size?'?'+query:'');
}
export interface RideWithGpsClientOptions {
 readonly request:CloudContext['request'];readonly authentication:RideWithGpsAuthentication;readonly providerUserId?:string;
 /** Explicit host policy for visible/shared assets; never enabled by a raw URL or pinned author. Default owned. */
 readonly assetAccess?:'owned'|'visible';readonly organizationContent?:boolean;
}
/** Complete raw envelopes. The host enforces bounded origin/quota/deadline/no-cookie/no-redirect transport. */
export function createRideWithGpsDataClient(options:RideWithGpsClientOptions){
 if(typeof options.request!=='function'||options.assetAccess!==undefined&&!['owned','visible'].includes(options.assetAccess)||options.organizationContent!==undefined&&typeof options.organizationContent!=='boolean')throw new CloudError('invalid-input');
 const headers=authHeaders(options.authentication),subject=options.providerUserId===undefined?undefined:id(options.providerUserId),access=options.assetAccess??'owned';
 const owner=(row:Obj,required=false)=>{if(required&&(subject===undefined||row.user_id===undefined))throw new CloudError('forbidden');if(subject!==undefined&&row.user_id!==undefined&&id(row.user_id)!==subject)throw new CloudError('forbidden');};
 async function readRaw<K extends RideWithGpsOperation>(operation:K,input:RideWithGpsParameters[K]):Promise<CloudResponse>{
  const r=routeFor(operation);if(r.kind!=='json')throw new CloudError('invalid-input');if(r.organization&&!options.organizationContent)throw new CloudError('forbidden');const url=urlFor(operation,input),p=input as unknown as Obj;
  if(operation==='getRoutePolyline'||operation==='getTripPolyline')await readRaw(operation==='getRoutePolyline'?'getRoute':'getTrip',{id:id(p.id),...(p.privacy_code?{privacy_code:text(p.privacy_code)}:{})});
  const response=await options.request({url,headers,numericMode:'lossless-integers'}),data=object(clean(response.data));if(r.root===null||!Object.hasOwn(data,r.root))throw new CloudError('protocol');
  if(operation==='getCurrentUser'){const row=object(data.user);if(subject!==undefined&&id(row.id)!==subject)throw new CloudError('forbidden');id(row.id);}
  if(['getRoute','getTrip','getCollection','getEvent','getTask'].includes(operation)){
   const row=object(data[r.root]);if(id(row.id)!==id(p.id))throw new CloudError('protocol');if(access==='owned'||operation==='getTask')owner(row,true);
  }
  if(operation==='getPinnedCollection')owner(object(data.collection),true);
  if(operation==='getRoutePolyline'||operation==='getTripPolyline'){const row=object(data.polyline);if(id(row.parent_id)!==id(p.id)||row.parent_type!==(operation==='getRoutePolyline'?'route':'trip'))throw new CloudError('protocol');}
  if(operation==='getExperienceGuidePage'||operation==='getExperiencePackage'){const row=object(data[r.root]);if(id(row.id)!==id(p.id)||id(row.experience_id)!==id(p.experience_id))throw new CloudError('protocol');}
  if(['listExperienceGuidePages','listExperiencePackages'].includes(operation)){const rows=data[r.root];if(!Array.isArray(rows))throw new CloudError('protocol');for(const raw of rows)if(id(object(raw).experience_id)!==id(p.experience_id))throw new CloudError('protocol');}
  if(operation==='getExperience'||operation==='getPointOfInterest'){const row=object(data[r.root]);if(id(row.id)!==id(p.id))throw new CloudError('protocol');}
  return {data,headers:response.headers};
 }
 /** Expected response for this literal operation. Runtime identity, quota and envelope guards still apply. */
 const read=readRaw as <K extends RideWithGpsOperation>(operation:K,input:RideWithGpsParameters[K])=>Promise<CloudResponse<RideWithGpsWireResponses[K] & Json>>;
 const json=async<K extends RideWithGpsOperation>(op:K,input:RideWithGpsParameters[K])=>(await read(op,input)).data;
 return Object.freeze({read,
  user:()=>json('getCurrentUser',{}),sync:(since:string,assets?:'routes'|'trips'|'routes,trips')=>json('getSyncInfo',{since,...(assets?{assets}:{})}),
  routes:Object.freeze({list:(input:RideWithGpsParameters['listRoutes']={})=>json('listRoutes',input),get:(value:string|number)=>json('getRoute',{id:value}),polyline:(value:string|number)=>json('getRoutePolyline',{id:value})}),
  trips:Object.freeze({list:(input:RideWithGpsParameters['listTrips']={})=>json('listTrips',input),get:(value:string|number)=>json('getTrip',{id:value}),polyline:(value:string|number)=>json('getTripPolyline',{id:value})}),
  collections:Object.freeze({list:(input:RideWithGpsParameters['listCollections']={})=>json('listCollections',input),get:(value:string|number)=>json('getCollection',{id:value}),pinned:()=>json('getPinnedCollection',{})}),
  events:Object.freeze({list:(input:RideWithGpsParameters['listEvents']={})=>json('listEvents',input),get:(value:string|number)=>json('getEvent',{id:value})}),
  experiences:Object.freeze({list:(input:RideWithGpsParameters['listExperiences']={})=>json('listExperiences',input),get:(value:string|number)=>json('getExperience',{id:value}),guidePages:(experienceId:string|number)=>json('listExperienceGuidePages',{experience_id:experienceId}),packages:(experienceId:string|number,input:Omit<RideWithGpsParameters['listExperiencePackages'],'experience_id'>={})=>json('listExperiencePackages',{...input,experience_id:experienceId})}),
  pointsOfInterest:Object.freeze({list:(input:RideWithGpsParameters['listPointsOfInterest']={})=>json('listPointsOfInterest',input),get:(value:string|number)=>json('getPointOfInterest',{id:value})}),
  task:(value:string|number)=>json('getTask',{id:value})
 });
}
export interface RideWithGpsBytesRequest {readonly url:string;readonly headers:Readonly<Record<string,string>>;readonly maxResponseBytes:number}
export interface RideWithGpsBytesResponse {readonly bytes:Uint8Array;readonly contentType:string}
export function createRideWithGpsFileClient(options:RideWithGpsClientOptions&{readonly requestBytes:(input:RideWithGpsBytesRequest)=>Promise<RideWithGpsBytesResponse>;readonly maxResponseBytes?:number}){
 if(typeof options.requestBytes!=='function')throw new CloudError('invalid-input');const api=createRideWithGpsDataClient(options),headers=authHeaders(options.authentication),maxResponseBytes=integer(options.maxResponseBytes??8*1024*1024,1,32*1024*1024);
 return Object.freeze({async download(kind:'route'|'trip',value:string|number,format:'gpx'|'tcx'|'fit'|'kml',privacyCode?:string){
  if(!['route','trip'].includes(kind)||!['gpx','tcx','fit','kml'].includes(format))throw new CloudError('invalid-input');const key=id(value),params={id:key,format,...(privacyCode===undefined?{}:{privacy_code:secret(privacyCode)})};
  const url=urlFor(kind==='route'?'downloadRoute':'downloadTrip',params);await api.read(kind==='route'?'getRoute':'getTrip',{id:key,...(privacyCode===undefined?{}:{privacy_code:privacyCode})});
  const result=await options.requestBytes({url,headers:{...headers,accept:'application/octet-stream'},maxResponseBytes});if(!(result.bytes instanceof Uint8Array)||result.bytes.length>maxResponseBytes)throw new CloudError('capacity');return {format,bytes:result.bytes.slice(),contentType:text(result.contentType,256)};
 }});
}
/** Separate explicit remote revocation; never triggered by import, local disconnect or a callback. */
export async function revokeRideWithGpsAccess(options:{readonly request:CloudContext['request'];readonly clientId:string;readonly clientSecret:string;readonly accessToken:string}){
 await options.request({url:origin+'/oauth/revoke.json',method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({client_id:secret(options.clientId),client_secret:secret(options.clientSecret),token:secret(options.accessToken)}),allowEmptyResponse:true});
}
export type RideWithGpsProviderAuthentication={readonly kind:'personal-token';readonly apiKey:string}|{readonly kind:'oauth2';readonly clientId:string;readonly clientSecret:string;readonly redirectUri:string};
export interface RideWithGpsProviderOptions {
 readonly id?:string;readonly authentication:RideWithGpsProviderAuthentication;readonly pageSize?:number;readonly maxPagesPerCycle?:number;readonly maxSyncChanges?:number;
 readonly minimumSyncIntervalMs?:number;readonly fullReconciliationMs?:number;readonly syncOverlapMs?:number;readonly rate?:CloudRatePolicy;
 /** Only an actual entitled organization account can use experiences/POIs. No member, guest, code or message management. */
 readonly organizationContent?:boolean;
}
interface Cursor {v:1;tag:string;subject:string;metric:string;done:boolean;full:boolean;phase:'anchor'|'list'|'sync';page:number;more:boolean;archived:boolean;pending:string[];fingerprint:string|null;since:string|null;nextSince:string|null;syncLoaded:boolean;lastFullMs:number;pagesRead:number}
/** Six own-account branches, plus two explicitly enabled organization branches. */
export function createRideWithGpsProvider(options:RideWithGpsProviderOptions):CloudProvider{
 const providerId=text(options.id??'ridewithgps',128),kind=options.authentication?.kind;if(!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(providerId)||!['personal-token','oauth2'].includes(kind))throw new CloudError('invalid-input');
 const size=integer(options.pageSize??50,20,200),maxPages=integer(options.maxPagesPerCycle??10000,1,1000000),maxChanges=integer(options.maxSyncChanges??200,1,250),interval=integer(options.minimumSyncIntervalMs??3600000,60000,31536000000),fullEvery=integer(options.fullReconciliationMs??Math.max(7*day,interval),interval,31536000000),overlap=integer(options.syncOverlapMs??300000,1000,day);
 if(options.organizationContent!==undefined&&typeof options.organizationContent!=='boolean')throw new CloudError('invalid-input');
 const oauth=options.authentication.kind==='oauth2'?options.authentication:undefined,apiKey=options.authentication.kind==='personal-token'?secret(options.authentication.apiKey):undefined;
 const clientId=oauth?secret(oauth.clientId):'',clientSecret=oauth?secret(oauth.clientSecret):'';let redirectUri='';
 if(oauth){let u:URL;try{u=new URL(oauth.redirectUri);}catch{throw new CloudError('invalid-input');}if(u.username||u.password||u.hash||u.protocol!=='https:'&&!(u.protocol==='http:'&&['127.0.0.1','[::1]'].includes(u.hostname)))throw new CloudError('invalid-input');redirectUri=u.href;}
 const key=oauth?crypto.subtle.importKey('raw',encoder.encode(clientSecret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']):undefined;
 const tag=hash(JSON.stringify([providerId,kind,clientId,apiKey??null,size,maxPages,maxChanges,overlap,fullEvery,!!options.organizationContent]));
 const message=(c:CloudCredential,metadata:Json)=>encoder.encode(JSON.stringify([providerId,clientId,redirectUri,c.kind,c.accessToken,c.refreshToken??null,c.expiresAtMs??null,c.scopes,metadata]));
 async function validate(c:CloudCredential){scopes(c.scopes);if(c.kind!==kind||c.refreshToken!==undefined||c.expiresAtMs!==undefined)throw new CloudError('forbidden');if(oauth){const p=object(c.providerData),meta=object(p.meta),signature=text(p.binding,64);if(!/^[a-f0-9]{64}$/.test(signature)||!await crypto.subtle.verify('HMAC',await key!,Uint8Array.from(signature.match(/../g)!,s=>parseInt(s,16)),message(c,meta)))throw new CloudError('forbidden');}}
 const api=(ctx:CloudContext)=>createRideWithGpsDataClient({request:ctx.request,authentication:ctx.credential.kind==='personal-token'?{kind:'basic',apiKey:apiKey!,authToken:ctx.credential.accessToken}:{kind:'oauth2',accessToken:ctx.credential.accessToken},...(ctx.target.providerUserId?{providerUserId:ctx.target.providerUserId}:{}),organizationContent:!!options.organizationContent});
 const list:Record<string,{operation:RideWithGpsOperation;root:string;detail:RideWithGpsOperation;single:string;archive:boolean}>={
  routes:{operation:'listRoutes',root:'routes',detail:'getRoute',single:'route',archive:true},trips:{operation:'listTrips',root:'trips',detail:'getTrip',single:'trip',archive:false},collections:{operation:'listCollections',root:'collections',detail:'getCollection',single:'collection',archive:false},events:{operation:'listEvents',root:'events',detail:'getEvent',single:'event',archive:true},
  ...(options.organizationContent?{experiences:{operation:'listExperiences' as const,root:'experiences',detail:'getExperience' as const,single:'experience',archive:true},'points-of-interest':{operation:'listPointsOfInterest' as const,root:'points_of_interest',detail:'getPointOfInterest' as const,single:'point_of_interest',archive:false}}:{})
 };
 const metrics:Record<string,CloudMetric>={profile:{scopes:['user'],minIntervalMs:interval},pinned:{scopes:['user'],minIntervalMs:interval}};for(const name of Object.keys(list))metrics[name]={scopes:['user'],minIntervalMs:interval,objectReconciliation:true};
 async function record(raw:Json,key:string):Promise<CloudProviderRecord>{const row=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:undefined;let observed:number|undefined;try{if(row?.departed_at!==undefined&&row.departed_at!==null)observed=Date.parse(timestamp(row.departed_at));}catch{/* Retain the upstream clock; do not invent a UTC observation. */}return {id:key,revision:await hash(JSON.stringify(raw)),...(observed!==undefined?{observedTimeMs:observed}:{}),data:raw};}
 async function exact(ctx:CloudContext,metric:string,value:string):Promise<CloudProviderRecord>{const entry=list[metric];if(!entry)throw new CloudError('invalid-input');try{const response=await api(ctx).read(entry.detail,{id:value} as never),row=object(object(response.data)[entry.single]);return record(row,value);}catch(error){if(error instanceof CloudError&&error.upstreamStatus===404)return {id:value,deleted:true};throw error;}}
 function sync(raw:Json,metric:string,previous:string|null){const response=object(raw),meta=object(response.meta),stamp=timestamp(meta.rwgps_datetime);if(previous!==null&&Date.parse(stamp)<Date.parse(previous))throw new CloudError('protocol');if(!Array.isArray(response.items))throw new CloudError('protocol');const pending=new Set<string>();
  for(const item of response.items){const row=object(item);if(!['route','trip'].includes(row.item_type as string)||!['created','updated','deleted','added','removed'].includes(row.action as string)||row.item_type!==(metric==='routes'?'route':'trip'))throw new CloudError('protocol');id(row.item_id);id(row.item_user_id);timestamp(row.datetime);if(!['added','removed'].includes(row.action as string))pending.add(id(row.item_id));}
  return {raw:response,stamp,pending};
 }
 const provider:CloudProvider={id:providerId,environment:'production',origins:[origin],authKinds:[kind],metrics,maxConcurrency:1,
  // Host budget, not a claimed upstream fixed quota. Current API terms ask for restrained caching/webhook-first access.
  rate:options.rate??{app:[{limit:60,windowMs:60000},{limit:2000,windowMs:day}],minRequestSpacingMs:150},
  async verify(ctx){await validate(ctx.credential);const user=object(object((await api(ctx).read('getCurrentUser',{})).data).user),subject=id(user.id);if(ctx.target.providerUserId!==undefined&&subject!==ctx.target.providerUserId)throw new CloudError('forbidden');if(oauth&&id(object(object(ctx.credential.providerData).meta).user_id)!==subject)throw new CloudError('forbidden');return {providerUserId:subject,scopes:['user']};},
  async fetchPage(ctx):Promise<CloudPage>{
   await validate(ctx.credential);const subject=id(ctx.target.providerUserId),client=api(ctx);if(!Object.hasOwn(metrics,ctx.metric))throw new CloudError('invalid-input');
   if(ctx.notification){if(!metrics[ctx.metric].objectReconciliation)throw new CloudError('forbidden');return {records:[await exact(ctx,ctx.metric,id(ctx.notification.objectId))],cursor:ctx.cursor,hasMore:false};}
   if(ctx.metric==='profile'||ctx.metric==='pinned'){const response=await client.read(ctx.metric==='profile'?'getCurrentUser':'getPinnedCollection',{}),row=object(object(response.data)[ctx.metric==='profile'?'user':'collection']);return {records:[await record(row,subject)],cursor:null,hasMore:false};}
   const entry=list[ctx.metric],incremental=ctx.metric==='routes'||ctx.metric==='trips';
   const fresh=(since:string|null=null,lastFullMs=0):Cursor=>{const full=!incremental||since===null||ctx.nowMs-lastFullMs>=fullEvery;return {v:1,tag:'',subject,metric:ctx.metric,done:false,full,phase:incremental&&since===null?'anchor':full?'list':'sync',page:1,more:true,archived:false,pending:[],fingerprint:null,since,nextSince:null,syncLoaded:false,lastFullMs,pagesRead:0};};
   let cursor:Cursor;if(ctx.cursor===null)cursor=fresh();else{
    const saved=object(ctx.cursor);if(saved.v!==1||saved.tag!==await tag||saved.subject!==subject||saved.metric!==ctx.metric||!['anchor','list','sync'].includes(saved.phase as string)||typeof saved.done!=='boolean'||typeof saved.full!=='boolean'||typeof saved.more!=='boolean'||typeof saved.archived!=='boolean'||typeof saved.syncLoaded!=='boolean'||!Array.isArray(saved.pending)||saved.pending.length>Math.max(size,maxChanges))throw new CloudError('protocol');
    integer(saved.page,1,maxPages+1);integer(saved.pagesRead,0,maxPages);integer(saved.lastFullMs,0,ctx.nowMs);for(const k of saved.pending)id(k);if(saved.since!==null)timestamp(saved.since);if(saved.nextSince!==null)timestamp(saved.nextSince);if(saved.fingerprint!==null&&(typeof saved.fingerprint!=='string'||!/^[a-f0-9]{64}$/.test(saved.fingerprint)))throw new CloudError('protocol');
    cursor=structuredClone(saved) as unknown as Cursor;if(cursor.done)cursor=fresh(cursor.since,cursor.lastFullMs);
   }
   cursor.tag=await tag;
   const finish=()=>{if(cursor.pending.length)return;if(cursor.phase==='sync'&&cursor.syncLoaded){cursor.done=true;cursor.since=cursor.nextSince;if(cursor.full)cursor.lastFullMs=ctx.nowMs;}else if(cursor.phase==='list'&&!cursor.more&&!incremental){cursor.done=true;cursor.lastFullMs=ctx.nowMs;}};
   if(cursor.pending.length){const value=cursor.pending[0],result=await exact(ctx,ctx.metric,value);cursor.pending.shift();finish();return {records:[result],cursor:cursor as unknown as Json,hasMore:!cursor.done};}
   if(cursor.phase==='anchor'){
    const raw=(await client.read('getSyncInfo',{since:new Date(Math.max(0,ctx.nowMs-overlap)).toISOString(),assets:ctx.metric as 'routes'|'trips'})).data,result=sync(raw,ctx.metric,null);
    cursor.since=result.stamp;cursor.phase='list';return {records:[],cursor:cursor as unknown as Json,hasMore:true};
   }
   if(cursor.phase==='list'&&!cursor.more){if(!incremental){finish();return {records:[],cursor:cursor as unknown as Json,hasMore:false};}cursor.phase='sync';}
   if(cursor.phase==='sync'){
    if(cursor.syncLoaded){finish();return {records:[],cursor:cursor as unknown as Json,hasMore:false};}
    if(cursor.since===null)throw new CloudError('protocol');const since=new Date(Math.max(0,Date.parse(cursor.since)-overlap)).toISOString();
    const raw=(await client.read('getSyncInfo',{since,assets:ctx.metric as 'routes'|'trips'})).data,result=sync(raw,ctx.metric,cursor.since);
    if((result.raw.items as Json[]).length>maxChanges||result.pending.size>maxChanges)throw new CloudError('capacity');
    for(const rawItem of result.raw.items as Json[]){const item=object(rawItem);if(!['added','removed'].includes(item.action as string)&&id(item.item_user_id)!==subject)throw new CloudError('forbidden');}
    cursor.pending=[...result.pending];cursor.nextSince=result.stamp;cursor.syncLoaded=true;finish();return {records:[],cursor:cursor as unknown as Json,hasMore:!cursor.done};
   }
   if(cursor.page>maxPages||cursor.pagesRead>=maxPages)throw new CloudError('capacity');
   const response=object((await client.read(entry.operation,{page:cursor.page,page_size:size,...(entry.archive?{archived:cursor.archived?'true':'false'}:{})} as never)).data),rows=response[entry.root];if(!Array.isArray(rows)||rows.length>size)throw new CloudError('protocol');
   const ids=rows.map(v=>id(object(v).id));if(new Set(ids).size!==ids.length)throw new CloudError('protocol');const fingerprint=await hash(JSON.stringify(ids));if(rows.length&&fingerprint===cursor.fingerprint)throw new CloudError('protocol');cursor.fingerprint=fingerprint;
   const pagination=response.meta===undefined?undefined:object(response.meta).pagination;
   if(pagination!==undefined){const p=object(pagination),pages=integer(p.page_count,0,maxPages),perPage=integer(p.page_size,20,200);integer(p.record_count);if(perPage>size||rows.length>perPage||pages>0&&cursor.page>pages||p.next_page_url!==undefined&&p.next_page_url!==null&&typeof p.next_page_url!=='string')throw new CloudError('protocol');if(p.next_page_url===null&&cursor.page<pages)throw new CloudError('protocol');cursor.more=cursor.page<pages;}
   else cursor.more=rows.length===size;
   cursor.pagesRead++;cursor.page++;for(let index=0;index<rows.length;index++){const row=object(rows[index]);if(row.user_id!==undefined&&id(row.user_id)!==subject){if(ctx.metric==='events'||ctx.metric==='collections')continue;throw new CloudError('forbidden');}cursor.pending.push(ids[index]);}
   if(!cursor.more&&entry.archive&&!cursor.archived){cursor.archived=true;cursor.page=1;cursor.more=true;cursor.fingerprint=null;}
   finish();return {records:[],cursor:cursor as unknown as Json,hasMore:!cursor.done};
  }
 };
 if(oauth)return {...provider,oauth:{authorizationUrl:origin+'/oauth/authorize',clientId,redirectUri,scopes:['user'],omitScopeParameter:true,pkce:'S256'},async exchangeCode(ctx){
  if(ctx.redirectUri!==redirectUri||!ctx.verifier||!/^[A-Za-z0-9._~-]{43,128}$/.test(ctx.verifier))throw new CloudError('forbidden');scopes(ctx.requestedScopes);
  const raw=object((await ctx.request({url:origin+'/oauth/token.json',method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({grant_type:'authorization_code',code:secret(ctx.code),client_id:clientId,client_secret:clientSecret,redirect_uri:redirectUri,code_verifier:ctx.verifier}),numericMode:'lossless-integers'})).data);
  if(typeof raw.token_type!=='string'||raw.token_type.toLowerCase()!=='bearer'||raw.expires_in!==undefined||raw.expires_at!==undefined||raw.refresh_token!==undefined)throw new CloudError('protocol');
  const granted=scopes(raw.scope),metadata=object(clean(Object.fromEntries(Object.entries(raw).filter(([k])=>k!=='access_token')) as Json));id(metadata.user_id);
  const credential:CloudCredential={kind:'oauth2',accessToken:secret(raw.access_token),scopes:granted},binding=hex(new Uint8Array(await crypto.subtle.sign('HMAC',await key!,message(credential,metadata))));return {...credential,providerData:{meta:metadata,binding}};
 }};
 return provider;
}
export interface RideWithGpsWebhookHint {readonly actorUserId:string;readonly itemOwnerUserId:string;readonly itemType:'route'|'trip';readonly itemId:string;readonly action:'created'|'updated'|'deleted'|'added'|'removed';readonly collection:Json}
/** HMAC authenticity only. Upstream provides no timestamp/event ID; host replay control and fresh reads remain required. */
export async function verifyRideWithGpsWebhook(input:{readonly body:Uint8Array;readonly headers:Readonly<Record<string,string>>;readonly apiKey:string;readonly clientSecret:string}):Promise<{readonly bodySha256:string;readonly authentication:'hmac-sha256';readonly freshness:'not-provided';readonly authoritative:false;readonly notifications:readonly RideWithGpsWebhookHint[]}>{
 if(!(input.body instanceof Uint8Array)||input.body.length>65536)throw new CloudError('capacity');const body=new Uint8Array(input.body),headers=Object.fromEntries(Object.entries(input.headers).map(([k,v])=>[k.toLowerCase(),v])),signature=headers['x-rwgps-signature'];
 if(headers['x-rwgps-api-key']!==secret(input.apiKey)||typeof signature!=='string'||!/^[a-fA-F0-9]{64}$/.test(signature))throw new CloudError('forbidden');
 const key=await crypto.subtle.importKey('raw',encoder.encode(secret(input.clientSecret)),{name:'HMAC',hash:'SHA-256'},false,['verify']);if(!await crypto.subtle.verify('HMAC',key,Uint8Array.from(signature.match(/../g)!,s=>parseInt(s,16)),body))throw new CloudError('forbidden');
 let root:Obj;try{root=object(parseCloudJson(new TextDecoder('utf-8',{fatal:true}).decode(body),'lossless-integers'));}catch{throw new CloudError('protocol');}if(!Array.isArray(root.notifications)||root.notifications.length>100)throw new CloudError('protocol');
 const notifications=root.notifications.map(raw=>{const row=object(raw),actorUserId=id(row.user_id),itemOwnerUserId=id(row.item_user_id);if(!['route','trip'].includes(row.item_type as string)||!['created','updated','deleted','added','removed'].includes(row.action as string)||!['added','removed'].includes(row.action as string)&&actorUserId!==itemOwnerUserId)throw new CloudError('protocol');return {actorUserId,itemOwnerUserId,itemType:row.item_type as 'route'|'trip',itemId:id(row.item_id),action:row.action as RideWithGpsWebhookHint['action'],collection:clean(row.collection??null)};});
 return {bodySha256:hex(new Uint8Array(await crypto.subtle.digest('SHA-256',body))),authentication:'hmac-sha256',freshness:'not-provided',authoritative:false,notifications};
}
