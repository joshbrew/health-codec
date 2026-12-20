import type * as Native from './expected-suunto.js';
import type { CloudTypedClient } from '../../../cloud/types.js';
export type * from './expected-suunto.js';
import { CloudError } from '../../../cloud/helpers.js';
import { suuntoWorkoutExtensions } from './suunto-extensions.js';
import type { SuuntoWorkoutExtension } from './suunto-extensions.js';
import type { CloudContext, CloudCredential, CloudMetric, CloudPage, CloudProvider, CloudProviderRecord, CloudRatePolicy, Json } from '../../../cloud/types.js';
export {suuntoWorkoutExtensions};
export type {SuuntoWorkoutExtension};
type Obj={[key:string]:Json};
const origin='https://cloudapi.suunto.com',oauthOrigin='https://cloudapi-oauth.suunto.com',day=86400000,week=7*day,encoder=new TextEncoder();
const object=(v:unknown):Obj=>{if(!v||typeof v!=='object'||Array.isArray(v))throw new CloudError('protocol');return v as Obj;};
function text(v:unknown,max=512){if(typeof v!=='string'||!v.length||v.length>max||/[\x00-\x1f\x7f]/.test(v))throw new CloudError('invalid-input');return v;}
function integer(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):number{if(!Number.isSafeInteger(v)||(v as number)<min||(v as number)>max)throw new CloudError('invalid-input');return v as number;}
function secret(v:unknown){const s=text(v,16384);if(/\s/.test(s))throw new CloudError('invalid-input');return s;}
function username(v:unknown){const s=text(v,256);if(s.trim()!==s)throw new CloudError('protocol');return s;}
function identifier(v:unknown){const s=text(v,128);if(!/^[A-Za-z0-9_-]+$/.test(s))throw new CloudError('invalid-input');return s;}
function workoutFileId(v:unknown){const s=typeof v==='number'?String(integer(v,1)):text(v,32);if(!/^(?:[a-fA-F0-9]{24}|[1-9][0-9]{0,31})$/.test(s))throw new CloudError('invalid-input');return s;}
function workoutKey(v:unknown){const s=text(v,24);if(!/^[a-fA-F0-9]{24}$/.test(s))throw new CloudError('invalid-input');return s;}
const hex=(v:Uint8Array)=>Array.from(v,b=>b.toString(16).padStart(2,'0')).join('');
const hash=async(v:string)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(v))));
const scope='workout';
export const suuntoReadScopes=Object.freeze([scope]);
export const suuntoRedactedKeys=Object.freeze(['access_token','refresh_token','authorization','ocp-apim-subscription-key','subscription-key','client_secret','password','notificationsecret']);
function clean(v:Json,depth=0):Json{if(depth>32)throw new CloudError('capacity');if(Array.isArray(v))return v.map(x=>clean(x,depth+1));if(v&&typeof v==='object'){const out:Obj=Object.create(null);for(const[k,x]of Object.entries(v))if(!suuntoRedactedKeys.includes(k.toLowerCase()))out[k]=clean(x,depth+1);return out;}if(typeof v==='string'&&/^https?:\/\//i.test(v)){try{const u=new URL(v);let changed=!!(u.username||u.password);u.username='';u.password='';for(const k of [...u.searchParams.keys()])if(suuntoRedactedKeys.includes(k.toLowerCase())){u.searchParams.delete(k);changed=true;}return changed?u.href:v;}catch{/* Preserve opaque strings. */}}return v;}
function extensions(v:readonly SuuntoWorkoutExtension[]){if(!Array.isArray(v)||v.length>37||new Set(v).size!==v.length||v.some(x=>!suuntoWorkoutExtensions.includes(x)))throw new CloudError('invalid-input');return v.join(',');}
function range(fromMs:unknown,toMs:unknown){const from=integer(fromMs),to=integer(toMs);if(to<=from||to-from>28*day)throw new CloudError('invalid-input');return {from:String(from),to:String(to)};}
function iso(v:unknown){const s=text(v,64),m=/^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(?:\.\d{1,9})?(Z|[+-]\d\d:\d\d)$/.exec(s);if(!m||!Number.isFinite(Date.parse(s))||new Date(m[1]+'Z').toISOString().slice(0,19)!==m[1])throw new CloudError('invalid-input');return s;}
function listQuery(input:{readonly limit?:number;readonly offset?:number},max=100){return {limit:String(integer(input.limit??20,1,max)),offset:String(integer(input.offset??0,0,10000000))};}
function unwrap(raw:Json){const v=object(raw);if(v.error!==null&&v.error!==undefined)throw new CloudError('provider-error');if(v.payload===undefined)throw new CloudError('protocol');return v.payload;}
export interface SuuntoClientOptions {readonly request:CloudContext['request'];readonly accessToken:string;readonly subscriptionKey:string;readonly providerUserId?:string}
export interface SuuntoWorkoutQuery {readonly since?:number;readonly until?:number;readonly limit?:number;readonly offset?:number;readonly filterByModificationTime?:boolean}
/** Complete native JSON envelopes; no endpoint can select a different user or follow a raw URL. */
export function createSuuntoDataClient(options:SuuntoClientOptions){
 if(typeof options.request!=='function')throw new CloudError('invalid-input');const headers=Object.freeze({authorization:'Bearer '+secret(options.accessToken),'Ocp-Apim-Subscription-Key':secret(options.subscriptionKey),accept:'application/json','content-type':'application/json'}),subject=options.providerUserId===undefined?undefined:username(options.providerUserId);
 const owner=(row:Obj)=>{if(subject!==undefined&&row.username!==undefined&&username(row.username)!==subject)throw new CloudError('forbidden');return row;};
 const get=async(path:string,query:Record<string,string>={})=>{const q=new URLSearchParams(query);return clean((await options.request({url:origin+path+(q.size?'?'+q:''),headers,numericMode:'lossless-integers'})).data);};
 const listWorkouts=async(input:SuuntoWorkoutQuery={},legacy=false)=>{const q:Record<string,string>=listQuery(input);if(input.since!==undefined)q.since=String(integer(input.since));if(input.until!==undefined)q.until=String(integer(input.until));if(input.since!==undefined&&input.until!==undefined&&input.since>=input.until)throw new CloudError('invalid-input');if(input.filterByModificationTime!==undefined&&typeof input.filterByModificationTime!=='boolean')throw new CloudError('invalid-input');q['filter-by-modification-time']=(input.filterByModificationTime??true)?'True':'False';const raw=get(legacy?'/v2/workouts':'/v3/workouts',q);const envelope=await raw,rows=unwrap(envelope);if(!Array.isArray(rows)||rows.length>Number(q.limit))throw new CloudError('protocol');for(const row of rows){const r=owner(object(row));workoutKey(r.workoutKey??r.key);}return envelope;};
 const workout=async(key:string,select:readonly SuuntoWorkoutExtension[]=[],legacy=false,summary=false)=>{const id=workoutKey(key),raw=await get((legacy?'/v2/workouts/':'/v3/workouts/')+id+(summary?'/summary':''),!legacy&&select.length?{extensions:extensions(select)}:{}),row=owner(object(unwrap(raw)));if(workoutKey(row.workoutKey??row.key)!==id)throw new CloudError('protocol');if(row.accessible===false)throw new CloudError('forbidden');return raw;};
 const samples=async(kind:'activity'|'sleep'|'recovery',fromMs:number,toMs:number)=>{const raw=await get('/247samples/'+kind,range(fromMs,toMs));if(!Array.isArray(raw))throw new CloudError('protocol');for(const item of raw){const row=owner(object(item));if(typeof row.timestamp!=='string'||row.entryData===undefined)throw new CloudError('protocol');object(row.entryData);}return raw;};
 const statistics=async(from:string,to:string,legacy=false)=>{const start=iso(from),end=iso(to);range(Date.parse(start),Date.parse(end));const raw=await get((legacy?'/247':'/247samples')+'/daily-activity-statistics',{startdate:start,enddate:end});if(!Array.isArray(raw))throw new CloudError('protocol');return raw;};
 const client=Object.freeze({
  workouts:Object.freeze({list:(input:SuuntoWorkoutQuery={})=>listWorkouts(input),get:(key:string,select:readonly SuuntoWorkoutExtension[]=[])=>workout(key,select)}),
  samples:Object.freeze({activity:(fromMs:number,toMs:number)=>samples('activity',fromMs,toMs),sleep:(fromMs:number,toMs:number)=>samples('sleep',fromMs,toMs),recovery:(fromMs:number,toMs:number)=>samples('recovery',fromMs,toMs),dailyStatistics:(from:string,to:string)=>statistics(from,to)}),
  routes:Object.freeze({async list(input:{readonly page?:number;readonly size?:number;readonly since?:number;readonly sort?:'asc'|'desc'}={}){const q:Record<string,string>={page:String(integer(input.page??0,0,1000000)),size:String(integer(input.size??20,1,100)),sort:input.sort??'asc'};if(!['asc','desc'].includes(q.sort))throw new CloudError('invalid-input');if(input.since!==undefined)q.since=String(integer(input.since));const raw=await get('/v2/route/',q);if(!Array.isArray(raw)||raw.length>Number(q.size))throw new CloudError('protocol');for(const r of raw){owner(object(r));identifier(object(r).id);}return raw;},async get(value:string){const id=identifier(value),raw=owner(object(await get('/v2/route/'+id)));if(identifier(raw.id)!==id)throw new CloudError('protocol');return raw;}}),
  pointsOfInterest:Object.freeze({async list(input:{readonly limit?:number;readonly offset?:number}={}){const q=listQuery(input),raw=await get('/v2/poi/',q);if(!Array.isArray(raw)||raw.length>Number(q.limit))throw new CloudError('protocol');for(const r of raw)identifier(owner(object(object(r).pointOfInterest)).key);return raw;},async get(value:string){const key=identifier(value),raw=await get('/v2/poi/detail',{poiKey:key}),row=owner(object(object(raw).pointOfInterest));if(identifier(row.key)!==key)throw new CloudError('protocol');return raw;}}),
  guides:Object.freeze({async list(input:{readonly limit?:number;readonly offset?:number;readonly fileSince?:number}={}){const q:Record<string,string>=listQuery(input);if(input.fileSince!==undefined)q.fileSince=String(integer(input.fileSince));const raw=await get('/v2/guides/items',q),rows=unwrap(raw);if(!Array.isArray(rows)||rows.length>Number(q.limit))throw new CloudError('protocol');for(const row of rows){owner(object(row));identifier(object(row).id);}return raw;}}),
  async uploadStatus(value:string){const key=identifier(value),raw=await get('/v2/upload/'+key),row=owner(object(raw));if(identifier(row.id)!==key)throw new CloudError('protocol');return raw;},
  legacy:Object.freeze({workouts:(input:SuuntoWorkoutQuery={})=>listWorkouts(input,true),workout:(key:string)=>workout(key,[],true),summary:(key:string)=>workout(key,[],true,true),dailyStatistics:(from:string,to:string)=>statistics(from,to,true)})
 });
 return client as CloudTypedClient<typeof client,SuuntoReadOutputs>;
}
export function createSuuntoFileClient(options:SuuntoClientOptions&{readonly maxResponseBytes?:number;readonly requestBytes:(input:{readonly url:string;readonly headers:Readonly<Record<string,string>>;readonly maxResponseBytes:number})=>Promise<{readonly bytes:Uint8Array;readonly contentType:string}>}){
 const api=createSuuntoDataClient(options),max=integer(options.maxResponseBytes??8*1024*1024,1,32*1024*1024);if(typeof options.requestBytes!=='function')throw new CloudError('invalid-input');
 const get=async(path:string,kind:'fit'|'gpx'|'zip')=>{const raw=await options.requestBytes({url:origin+path,headers:{authorization:'Bearer '+secret(options.accessToken),'Ocp-Apim-Subscription-Key':secret(options.subscriptionKey),accept:'application/octet-stream'},maxResponseBytes:max});if(!(raw.bytes instanceof Uint8Array)||raw.bytes.length>max)throw new CloudError('capacity');return {format:kind,bytes:Uint8Array.from(raw.bytes),contentType:text(raw.contentType,256)};};
 return Object.freeze({async workoutFit(key:string|number){const id=workoutFileId(key);if(/^[a-fA-F0-9]{24}$/.test(id))await api.workouts.get(id);return get('/v3/workouts/'+id+'/fit','fit');},async routeGpx(value:string){const id=identifier(value);await api.routes.get(id);return get('/v2/route/'+id+'/export','gpx');},guideZip:(value:string)=>get('/v2/guides/files/'+identifier(value),'zip'),async legacyWorkoutFit(key:string|number){const id=workoutFileId(key);if(/^[a-fA-F0-9]{24}$/.test(id))await api.legacy.summary(id);return get('/v2/workout/exportFit/'+id,'fit');}});
}
/** Explicit remote deauthorization per public catalog; live acceptance is unvalidated. */
export async function deauthorizeSuuntoAccess(options:{readonly request:CloudContext['request'];readonly accessToken:string;readonly clientId:string}){await options.request({url:oauthOrigin+'/oauth/deauthorize?'+new URLSearchParams({client_id:secret(options.clientId)}),headers:{authorization:'Bearer '+secret(options.accessToken)},allowEmptyResponse:true});}

export type SuuntoMetric='workouts'|'activity'|'sleep'|'recovery'|'daily-statistics'|'routes'|'points-of-interest'|'guides';
export interface SuuntoProviderOptions {
 readonly id?:string;readonly clientId:string;readonly clientSecret:string;readonly redirectUri:string;readonly subscriptionKey:string;
 readonly metrics?:readonly SuuntoMetric[];readonly workoutExtensions?:readonly SuuntoWorkoutExtension[];
 readonly workoutHistoryStartMs?:number;readonly sampleHistoryStartMs?:number;readonly sampleOverlapMs?:number;readonly workoutOverlapMs?:number;
 readonly pageSize?:number;readonly maxPagesPerCycle?:number;readonly minimumSyncIntervalMs?:number;readonly fullReconciliationMs?:number;readonly rate?:CloudRatePolicy;
}
interface Cursor {v:1;tag:string;subject:string;metric:string;done:boolean;full:boolean;lastFull:number;since:number;anchor:number;offset:number;pending:string[];more:boolean;fingerprint:string|null;pages:number;root:number;end:number;part:number;stack:[number,number][];cycle:string;sampleFloor:number}
/** JWT claims are accepted only from a fresh trusted token response, then locally sealed. This is not a general JWT verifier. */
function jwtUser(value:string){const chunks=value.split('.');if(chunks.length!==3||chunks.some(p=>!p.length||!/^[A-Za-z0-9_-]+$/.test(p)))throw new CloudError('protocol');let claims:Obj;try{const raw=chunks[1].replace(/-/g,'+').replace(/_/g,'/'),bytes=Uint8Array.from(atob(raw+'='.repeat((4-raw.length%4)%4)),c=>c.charCodeAt(0));claims=object(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));}catch{throw new CloudError('protocol');}return {user:username(claims.user),exp:claims.exp===undefined?undefined:integer(claims.exp,1)*1000};}
export function createSuuntoProvider(options:SuuntoProviderOptions):CloudProvider {
 const providerId=text(options.id??'suunto',128),clientId=secret(options.clientId),clientSecret=secret(options.clientSecret),subscription=secret(options.subscriptionKey);if(!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(providerId)||clientId.includes(':')||!/^[\x21-\x7e]+$/.test(clientId+clientSecret))throw new CloudError('invalid-input');
 let redirect:URL;try{redirect=new URL(options.redirectUri);}catch{throw new CloudError('invalid-input');}if(redirect.username||redirect.password||redirect.hash||redirect.protocol!=='https:'&&!(redirect.protocol==='http:'&&['127.0.0.1','[::1]'].includes(redirect.hostname)))throw new CloudError('invalid-input');const redirectUri=redirect.href;
 const branches=[...(options.metrics??['workouts','activity','sleep','recovery','daily-statistics'])];if(!branches.length||new Set(branches).size!==branches.length||branches.some(m=>!['workouts','activity','sleep','recovery','daily-statistics','routes','points-of-interest','guides'].includes(m)))throw new CloudError('invalid-input');
 const select=[...(options.workoutExtensions??suuntoWorkoutExtensions)];extensions(select);const size=integer(options.pageSize??20,1,100),maxPages=integer(options.maxPagesPerCycle??10000,1,100000),interval=integer(options.minimumSyncIntervalMs??day,60000,31536000000),fullEvery=integer(options.fullReconciliationMs??30*day,interval,31536000000),overlap=integer(options.workoutOverlapMs??day,1,28*day),sampleOverlap=integer(options.sampleOverlapMs??3*day,1,28*day),start=integer(options.workoutHistoryStartMs??0);if(options.sampleHistoryStartMs!==undefined)integer(options.sampleHistoryStartMs);
 const basic='Basic '+btoa(clientId+':'+clientSecret),key=crypto.subtle.importKey('raw',encoder.encode(clientSecret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']),tag=hash(JSON.stringify([providerId,clientId,redirectUri,branches,select,size,maxPages,interval,fullEvery,overlap,sampleOverlap,start,options.sampleHistoryStartMs??null]));
 const message=(c:CloudCredential,meta:Json)=>encoder.encode(JSON.stringify([providerId,clientId,redirectUri,c.kind,c.accessToken,c.refreshToken??null,c.expiresAtMs??null,c.scopes,meta]));
 const seal=async(c:CloudCredential,meta:Json)=>({...c,providerData:{meta,binding:hex(new Uint8Array(await crypto.subtle.sign('HMAC',await key,message(c,meta))))}});
 async function validate(c:CloudCredential){if(c.kind!=='oauth2'||!c.refreshToken||!c.expiresAtMs||c.scopes.length!==1||c.scopes[0]!==scope)throw new CloudError('forbidden');const p=object(c.providerData),meta=object(p.meta),binding=text(p.binding,64);if(!/^[a-f0-9]{64}$/.test(binding)||!await crypto.subtle.verify('HMAC',await key,Uint8Array.from(binding.match(/../g)!,h=>parseInt(h,16)),message(c,meta))||jwtUser(c.accessToken).user!==username(meta.user))throw new CloudError('forbidden');return meta;}
 const api=(ctx:CloudContext)=>createSuuntoDataClient({request:ctx.request,accessToken:ctx.credential.accessToken,subscriptionKey:subscription,...(ctx.target.providerUserId?{providerUserId:ctx.target.providerUserId}:{})});
 async function token(ctx:{readonly nowMs:number;readonly request:CloudContext['request']},body:Record<string,string>,previous?:CloudCredential):Promise<CloudCredential>{
  let raw:Obj;try{raw=object((await ctx.request({url:oauthOrigin+'/oauth/token',method:'POST',headers:{authorization:basic,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams(body).toString()})).data);}catch(e){if(e instanceof CloudError&&e.upstreamStatus===400)throw new CloudError('reauthorization-required');throw e;}
  if(typeof raw.token_type!=='string'||raw.token_type.toLowerCase()!=='bearer'||(raw.scope??previous?.scopes.join(' '))!==scope)throw new CloudError('protocol');const access=secret(raw.access_token),claims=jwtUser(access);if(raw.user!==undefined&&username(raw.user)!==claims.user)throw new CloudError('forbidden');if(previous&&username(object(object(previous.providerData).meta).user)!==claims.user)throw new CloudError('forbidden');const expiry=Math.min(ctx.nowMs+integer(raw.expires_in,1,31536000)*1000,claims.exp??Number.MAX_SAFE_INTEGER);if(!Number.isSafeInteger(expiry)||expiry<=ctx.nowMs)throw new CloudError('protocol');const refresh=raw.refresh_token===undefined?previous?.refreshToken:secret(raw.refresh_token);if(!refresh)throw new CloudError('reauthorization-required');return seal({kind:'oauth2',accessToken:access,refreshToken:refresh,expiresAtMs:expiry,scopes:[scope]},{user:claims.user});
 }
 const metrics:Record<string,CloudMetric>={};for(const branch of branches)metrics[branch]={scopes:[scope],minIntervalMs:interval,...(['workouts','routes','points-of-interest'].includes(branch)?{objectReconciliation:true}:{})};
 const record=async(id:string,data:Json):Promise<CloudProviderRecord>=>({id,revision:await hash(JSON.stringify(data)),data});
 async function exact(ctx:CloudContext,metric:string,id:string):Promise<CloudProviderRecord>{const client=api(ctx);try{const raw=metric==='workouts'?await client.workouts.get(workoutKey(id),select):metric==='routes'?await client.routes.get(identifier(id)):await client.pointsOfInterest.get(identifier(id));return record(id,raw);}catch(e){if(e instanceof CloudError&&e.upstreamStatus===404)return {id,deleted:true};throw e;}}
 const rootStart=(ms:number)=>Math.max(0,Math.floor((ms-4*day)/week)*week+4*day);
 return {id:providerId,environment:'production',origins:[origin,oauthOrigin],authKinds:['oauth2'],metrics,maxConcurrency:1,
  // Current public Developer API product: 10 requests/minute and 200/week. Production contracts vary.
  rate:options.rate??{app:[{limit:10,windowMs:60000},{limit:200,windowMs:week}]},
  oauth:{authorizationUrl:oauthOrigin+'/oauth/authorize',clientId,redirectUri,scopes:[scope],omitScopeParameter:true,pkce:{unsupportedReason:'Public Suunto confidential OAuth reference does not document PKCE; no server S256 enforcement is claimed.'}},
  async exchangeCode(ctx){if(ctx.redirectUri!==redirectUri||ctx.requestedScopes.length!==1||ctx.requestedScopes[0]!==scope||ctx.verifier!==undefined)throw new CloudError('forbidden');return token(ctx,{grant_type:'authorization_code',code:secret(ctx.code),redirect_uri:redirectUri});},
  async refresh(ctx){await validate(ctx.credential);return token(ctx,{grant_type:'refresh_token',refresh_token:secret(ctx.credential.refreshToken)},ctx.credential);},
  async verify(ctx){const meta=await validate(ctx.credential),user=username(meta.user);if(ctx.target.providerUserId!==undefined&&user!==ctx.target.providerUserId)throw new CloudError('forbidden');const probe=api(ctx),first=branches[0];if(first==='workouts')await probe.workouts.list({limit:1,since:0,until:ctx.nowMs});else if(first==='routes')await probe.routes.list({size:1});else if(first==='points-of-interest')await probe.pointsOfInterest.list({limit:1});else if(first==='guides')await probe.guides.list({limit:1});else if(first==='daily-statistics')await probe.samples.dailyStatistics(new Date(Math.max(0,ctx.nowMs-600000)).toISOString(),new Date(ctx.nowMs).toISOString());else await probe.samples[first](Math.max(0,ctx.nowMs-600000),ctx.nowMs);return {providerUserId:user,scopes:[scope]};},
  async fetchPage(ctx):Promise<CloudPage>{
   const meta=await validate(ctx.credential),subject=username(ctx.target.providerUserId);if(subject!==meta.user||!Object.hasOwn(metrics,ctx.metric))throw new CloudError('forbidden');const client=api(ctx),metric=ctx.metric,samples=['activity','sleep','recovery','daily-statistics'].includes(metric);
   if(ctx.notification){if(!metrics[metric].objectReconciliation)throw new CloudError('forbidden');return {records:[await exact(ctx,metric,ctx.notification.objectId)],cursor:ctx.cursor,hasMore:false};}
   const initialSample=options.sampleHistoryStartMs??Math.max(0,ctx.nowMs-week);
   const fresh=(since=0,lastFull=0,sampleFloor=initialSample):Cursor=>{const full=lastFull===0||ctx.nowMs-lastFull>=fullEvery,from=samples?rootStart(full?sampleFloor:Math.max(sampleFloor,ctx.nowMs-sampleOverlap)):full?start:Math.max(start,since-overlap),root=samples?from:0;return {v:1,tag:'',subject,metric,done:false,full,lastFull,since:from,anchor:ctx.nowMs,offset:0,pending:[],more:true,fingerprint:null,pages:0,root,end:samples?Math.min(root+week,ctx.nowMs):0,part:0,stack:samples?[[Math.max(from,sampleFloor),Math.min(from+week,ctx.nowMs)]]:[],cycle:'',sampleFloor};};
   let c:Cursor;if(ctx.cursor===null)c=fresh();else{const v=object(ctx.cursor);if(v.v!==1||v.tag!==await tag||v.subject!==subject||v.metric!==metric||typeof v.done!=='boolean'||typeof v.full!=='boolean'||typeof v.more!=='boolean'||!Array.isArray(v.pending)||v.pending.length>size||!Array.isArray(v.stack)||v.stack.length>32||v.fingerprint!==null&&(typeof v.fingerprint!=='string'||!/^[a-f0-9]{64}$/.test(v.fingerprint)))throw new CloudError('protocol');for(const n of ['lastFull','since','anchor','offset','pages','root','end','part','sampleFloor'])integer(v[n],0,n==='pages'?maxPages:Number.MAX_SAFE_INTEGER);v.pending.forEach(identifier);for(const pair of v.stack){if(!Array.isArray(pair)||pair.length!==2)throw new CloudError('protocol');integer(pair[0]);integer(pair[1],Number(pair[0])+1,Number(pair[0])+28*day);}c=structuredClone(v) as unknown as Cursor;if(c.done)c=fresh(c.since,c.lastFull,c.sampleFloor);}
   c.tag=await tag;if(!c.cycle)c.cycle=await hash(JSON.stringify([c.tag,subject,metric,ctx.nowMs]));else if(!/^[a-f0-9]{64}$/.test(c.cycle))throw new CloudError('protocol');
   const finish=()=>{if(!samples&&!c.more&&!c.pending.length){c.done=true;c.since=c.anchor;if(c.full)c.lastFull=ctx.nowMs;}};
   const page=(records:CloudProviderRecord[]=[])=>{finish();if(encoder.encode(JSON.stringify(c)).length>14000)throw new CloudError('capacity');return {records,cursor:c as unknown as Json,hasMore:!c.done};};
   if(c.pending.length){const key=c.pending[0],row=await exact(ctx,metric,key);c.pending.shift();return page([row]);}
   if(c.pages>=maxPages)throw new CloudError('capacity');
   if(samples){
    if(!c.stack.length||c.root>=c.end||c.end>c.anchor)throw new CloudError('protocol');const [from,to]=c.stack.at(-1)!;let raw:Json;
    try{raw=await (metric==='daily-statistics'?client.samples.dailyStatistics(new Date(from).toISOString(),new Date(to).toISOString()):client.samples[metric as 'activity'|'sleep'|'recovery'](from,to));if(encoder.encode(JSON.stringify(raw)).length>512*1024)throw new CloudError('capacity');}
    catch(e){if(!(e instanceof CloudError)||e.code!=='capacity'&&e.upstreamStatus!==413||to-from<=1000)throw e;const middle=Math.floor((from+to)/2);c.stack.pop();c.stack.push([middle,to],[from,middle]);c.pages++;return page();}
    c.stack.pop();c.pages++;const windowId=await hash(JSON.stringify([c.tag,subject,metric,c.root])),records=[await record(windowId+':'+c.part,{kind:'sample-window-part',windowId,cycle:c.cycle,part:c.part,metric,fromMs:from,toMs:to,raw})];c.part++;
    if(!c.stack.length){records.push(await record(windowId+':manifest',{kind:'sample-window-manifest',windowId,cycle:c.cycle,parts:c.part,metric,fromMs:Math.max(c.root,c.sampleFloor),toMs:c.end,boundarySemantics:'upstream-unspecified'}));if(c.end>=c.anchor){c.done=true;if(c.full)c.lastFull=ctx.nowMs;}else{c.root+=week;c.end=Math.min(c.root+week,c.anchor);c.part=0;c.stack=[[c.root,c.end]];}}
    return page(records);
   }
   let rows:Json[],guideEnvelope:Obj|undefined;
   if(metric==='workouts'){const raw=await client.workouts.list({since:c.since,until:c.anchor,limit:size,offset:c.offset,filterByModificationTime:true});rows=unwrap(raw) as Json[];c.pending=rows.map(r=>workoutKey(object(r).workoutKey??object(r).key));}
   else if(metric==='routes'){rows=await client.routes.list({page:c.offset,size,since:c.full?0:c.since,sort:'asc'}) as Json[];c.pending=rows.map(r=>identifier(object(r).id));}
   else if(metric==='points-of-interest'){rows=await client.pointsOfInterest.list({limit:size,offset:c.offset}) as Json[];c.pending=rows.map(r=>identifier(object(object(r).pointOfInterest).key));}
   else {const raw=await client.guides.list({limit:size,offset:c.offset});guideEnvelope=object(raw);rows=unwrap(raw) as Json[];}
   c.pages++;c.more=rows.length===size;c.offset+=metric==='routes'?1:rows.length;const ids=metric==='guides'?rows.map(r=>identifier(object(r).id)):c.pending,fingerprint=await hash(JSON.stringify(ids));if(new Set(ids).size!==ids.length||rows.length&&fingerprint===c.fingerprint)throw new CloudError('protocol');c.fingerprint=fingerprint;
   return page(metric==='guides'?await Promise.all(rows.map((r,i)=>record(ids[i],{...guideEnvelope!,payload:r}))):[]);
  }
 };
}
/** Matching manifests select the active parts; duplicate/native samples and source-grouped statistics stay raw. */
export function assembleSuuntoSampleWindows(records:readonly CloudProviderRecord[]){
 const manifests:Obj[]=[],parts=new Map<string,Map<number,Obj>>();for(const r of records){if(r.deleted||!r.data||typeof r.data!=='object'||Array.isArray(r.data))continue;const data=object(r.data);if(data.kind==='sample-window-manifest')manifests.push(data);if(data.kind==='sample-window-part'){const key=text(data.windowId,64);let values=parts.get(key);if(!values){values=new Map();parts.set(key,values);}values.set(integer(data.part),data);}}
 return manifests.map(m=>{const count=integer(m.parts,1,10000),values=parts.get(text(m.windowId,64)),active:Obj[]=[];for(let i=0;i<count;i++){const p=values?.get(i);if(!p||p.cycle!==m.cycle)return {windowId:m.windowId,status:'updating' as const,metric:m.metric,fromMs:m.fromMs,toMs:m.toMs,parts:[] as Json[]};active.push(p);}return {windowId:m.windowId,status:'complete' as const,metric:m.metric,fromMs:m.fromMs,toMs:m.toMs,parts:active as Json[]};});
}

/** Native guide envelope. Published single-item schemas are used per item; the listing payload is an array. */
export interface SuuntoEnvelope<Data> {readonly [field:string]:unknown;readonly error?:Native.SuuntoWiresuunto_guides_api__STTError|null;readonly metadata?:Readonly<Record<string,string>>;readonly payload:Data;}
/** Expected native JSON results, including legacy namespaces. Original keys and clocks remain unchanged. */
export interface SuuntoReadOutputs {
readonly "workouts":{
readonly "list":Native.SuuntoWiresuunto_workout_api__STTResponse_LimitedWorkouts_;
readonly "get":Native.SuuntoWiresuunto_workout_api__STTResponse_LimitedWorkout_;
};
readonly "samples":{
readonly "activity":Native.SuuntoWirenew_247_api__DailyActivityEntryDataArray;
readonly "sleep":Native.SuuntoWirenew_247_api__SleepEntryArray;
readonly "recovery":Native.SuuntoWirenew_247_api__RecoveryEntryArray;
readonly "dailyStatistics":Native.SuuntoWirenew_247_api__AggregatedActivityDataArray;
};
readonly "routes":{
readonly "list":Native.SuuntoWireroute_api__Get200ApplicationJsonResponse;
readonly "get":Native.SuuntoWireroute_api__PartnerRoute;
};
readonly "pointsOfInterest":{
readonly "list":Native.SuuntoWiresuunto_point_of_interest_api__Get200ApplicationJsonResponse;
readonly "get":Native.SuuntoWiresuunto_point_of_interest_api__PointOfInterestResult;
};
readonly "uploadStatus":Native.SuuntoWiresuunto_upload_api__Upload;
readonly "guides":{
readonly "list":SuuntoEnvelope<readonly Native.SuuntoWiresuunto_guides_api__GuideSuuntoplusPlugin[]>;
};
readonly "legacy":{
readonly "workouts":Native.SuuntoWireworkout_api__STTResponse_LimitedWorkouts_;
readonly "workout":Native.SuuntoWireworkout_api__STTResponse_LimitedWorkout_;
readonly "summary":Native.SuuntoWireworkout_api__STTResponse_LimitedWorkout_;
readonly "dailyStatistics":Native.SuuntoWireactivity_and_sleep_data_api__AggregatedActivityDataArray;
};
}
