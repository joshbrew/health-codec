import type * as Native from './expected-nightscout-v3.js';
export type * from './expected-nightscout-v1.js';
export type * from './expected-nightscout-v3.js';
import { CloudError } from '../../../cloud/helpers.js';
import type { CloudContext, CloudMetric, CloudPage, CloudProvider, CloudProviderRecord, CloudRatePolicy, Json } from '../../../cloud/types.js';

type Obj = {[key:string]:Json};
const encoder = new TextEncoder();
export const nightscoutCollections = Object.freeze(['entries','treatments','devicestatus','profile','food'] as const);
/** Concrete collection selects its expected native record, including deletion/revision fields. Sanitized credentials are never restored by types. */
export interface NightscoutDocuments {readonly entries:Native.NightscoutV3WireEntry;readonly treatments:Native.NightscoutV3WireTreatment;readonly devicestatus:Native.NightscoutV3WireDeviceStatus;readonly profile:Native.NightscoutV3WireProfile;readonly food:Native.NightscoutV3WireFood;}
export interface NightscoutDocumentPage<Document> {readonly [field:string]:unknown;readonly status:200;readonly result:readonly Document[];}
export interface NightscoutDocumentResult<Document> {readonly [field:string]:unknown;readonly status:200;readonly result:Document;}
export type NightscoutCollection = typeof nightscoutCollections[number];
export const nightscoutRedactedKeys = Object.freeze(['api_secret','apisecret','access_token','accesstoken','refresh_token','token','authorization','password','client_secret']);
function obj(v:unknown):Obj {if(!v || typeof v !== 'object' || Array.isArray(v))throw new CloudError('protocol');return v as Obj;}
function string(v:unknown,max=256):string {if(typeof v!=='string'||!v.length||v.length>max||/[\x00-\x1f\x7f]/.test(v))throw new CloudError('invalid-input');return v;}
function integer(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):number {if(!Number.isSafeInteger(v)||(v as number)<min||(v as number)>max)throw new CloudError('invalid-input');return v as number;}
function token(v:unknown):string {const s=string(v,16384);if(/\s/.test(s))throw new CloudError('invalid-input');return s;}
export function nightscoutCollection(v:unknown):NightscoutCollection {if(!nightscoutCollections.includes(v as NightscoutCollection))throw new CloudError('invalid-input');return v as NightscoutCollection;}
export function nightscoutIdentifier(v:unknown):string {const s=string(v);if(s==='.'||s==='..'||/[/?#\\]/.test(s))throw new CloudError('invalid-input');return s;}
const hash=async(v:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(v))),b=>b.toString(16).padStart(2,'0')).join('');
/** The host must approve this server and its DNS/egress policy. No record or callback supplies an endpoint. */
export function nightscoutServerUrl(value:string,allowHttpLoopback=false):string {
 let u:URL;try{u=new URL(value);}catch{throw new CloudError('invalid-input');}
 if(u.username||u.password||u.search||u.hash||u.protocol!=='https:'&&!(allowHttpLoopback&&u.protocol==='http:'&&['127.0.0.1','[::1]'].includes(u.hostname))||/%|\\/.test(value)||/(?:^|\/)\.{1,2}(?:\/|$)/.test(value)||/\/api(?:\/|$)/i.test(u.pathname))throw new CloudError('invalid-input');
 return u.origin+u.pathname.replace(/\/+$/,'');
}
/** Instance identity, NOT patient identity. Bind it to an explicitly authorized participant in the host. */
export async function nightscoutInstanceId(serverUrl:string,allowHttpLoopback=false){return 'ns-'+await hash(nightscoutServerUrl(serverUrl,allowHttpLoopback));}
export function cleanNightscout(value:Json,depth=0,budget={nodes:0}):Json {
 if(depth>32||++budget.nodes>65536)throw new CloudError('capacity');
 if(Array.isArray(value))return value.map(v=>cleanNightscout(v,depth+1,budget));
 if(value&&typeof value==='object'){const out:Obj=Object.create(null);for(const[k,v]of Object.entries(value))if(!nightscoutRedactedKeys.includes(k.toLowerCase()))out[k]=cleanNightscout(v,depth+1,budget);return out;}
 if(typeof value==='string'&&/^https?:\/\//i.test(value)){try{const u=new URL(value);let changed=!!(u.username||u.password);u.username='';u.password='';for(const key of [...u.searchParams.keys()])if(nightscoutRedactedKeys.includes(key.toLowerCase())){u.searchParams.delete(key);changed=true;}if(/\/authorization\/request\//.test(u.pathname))return '[redacted authorization URL]';return changed?u.href:value;}catch{/* Retain opaque text. */}}
 return value;
}
export interface NightscoutSessionOptions {readonly serverUrl:string;readonly accessToken:string;readonly allowHttpLoopback?:boolean}
export interface NightscoutSession {
 readonly serverUrl:string;
 authorize(request:CloudContext['request'],nowMs:number,force?:boolean):Promise<Readonly<Record<string,string>>>;
 clear():void;
}
/** Subject-token exchange is Nightscout-specific, not OAuth. JWTs stay only in this bounded in-memory session. */
export function createNightscoutSession(options:NightscoutSessionOptions):NightscoutSession {
 const base=nightscoutServerUrl(options.serverUrl,options.allowHttpLoopback),accessToken=token(options.accessToken);if(accessToken==='.'||accessToken==='..')throw new CloudError('invalid-input');
 let cached:{jwt:string;expires:number}|undefined,flight:Promise<void>|undefined,generation=0;
 return Object.freeze({serverUrl:base,
  async authorize(request:CloudContext['request'],nowMs:number,force=false){
   integer(nowMs);if(typeof request!=='function')throw new CloudError('invalid-input');
   if(force){generation++;cached=undefined;flight=undefined;}
   if(!cached||cached.expires<=nowMs+30000){
    if(!flight){const current=generation;const work=(async()=>{
     // Upstream requires the subject token in this path. Host logs MUST redact the whole URL.
     const raw=obj((await request({url:base+'/api/v2/authorization/request/'+encodeURIComponent(accessToken),headers:{accept:'application/json'},numericMode:'lossless-integers'})).data);
     const jwt=token(raw.token),expires=integer(raw.exp,1)*1000,issued=integer(raw.iat,0)*1000;string(raw.sub,512);
     if(!Number.isSafeInteger(expires)||!Number.isSafeInteger(issued)||issued>nowMs+300000||expires<=nowMs+30000||expires<=issued)throw new CloudError('protocol');
     if(current!==generation)throw new CloudError('closed');cached={jwt,expires};
    })();flight=work;void work.finally(()=>{if(flight===work)flight=undefined;}).catch(()=>{});}
    await flight;
   }
   if(!cached)throw new CloudError('closed');return Object.freeze({authorization:'Bearer '+cached.jwt,accept:'application/json'});
  },clear(){generation++;cached=undefined;flight=undefined;}
 });
}
export interface NightscoutFilter {readonly field:string;readonly operator?:'eq'|'ne'|'gt'|'gte'|'lt'|'lte'|'in'|'nin';readonly value:string|number|boolean|readonly (string|number|boolean)[]}
export interface NightscoutSearch {readonly limit?:number;readonly skip?:number;readonly sort?:string;readonly descending?:boolean;readonly fields?:readonly string[];readonly filters?:readonly NightscoutFilter[]}
function field(v:unknown){const s=string(v,128);if(!/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(s)||s.split('.').some(k=>['__proto__','constructor','prototype'].includes(k)))throw new CloudError('invalid-input');return s;}
function query(input:NightscoutSearch={},legacy=false){
 const q=new URLSearchParams();for(const k of Object.keys(input))if(!['limit','skip','sort','descending','fields','filters'].includes(k))throw new CloudError('invalid-input');
 q.set(legacy?'count':'limit',String(integer(input.limit??100,1,1000)));if(input.skip!==undefined)q.set('skip',String(integer(input.skip,0,100000000)));
 if(input.descending!==undefined&&typeof input.descending!=='boolean')throw new CloudError('invalid-input');
 if(input.sort!==undefined){if(legacy)throw new CloudError('invalid-input');q.set(input.descending?'sort$desc':'sort',field(input.sort));}
 if(input.fields!==undefined){if(legacy||!Array.isArray(input.fields)||!input.fields.length||input.fields.length>100)throw new CloudError('invalid-input');q.set('fields',input.fields.map(field).join(','));}
 if(input.filters!==undefined){if(!Array.isArray(input.filters)||input.filters.length>32)throw new CloudError('invalid-input');for(const f of input.filters){
  const key=field(f.field),op=f.operator??'eq';if(!['eq','ne','gt','gte','lt','lte','in','nin'].includes(op))throw new CloudError('invalid-input');
  const scalar=(v:unknown)=>{if(typeof v==='number'){if(!Number.isFinite(v))throw new CloudError('invalid-input');return String(v);}if(typeof v==='boolean')return String(v);const s=string(v,1024);if(s.includes('|')||s.includes("'"))throw new CloudError('invalid-input');return legacy?s:"'"+s+"'";};
  const value=Array.isArray(f.value)?(f.value.length&&f.value.length<=100&&['in','nin'].includes(op)?f.value.map(scalar).join('|'):(()=>{throw new CloudError('invalid-input');})()):scalar(f.value);
  if(legacy&&['in','nin'].includes(op))throw new CloudError('invalid-input');const name=legacy?(op==='eq'?`find[${key}]`:`find[${key}][$${op}]`):key+'$'+op;
  if(q.has(name))throw new CloudError('invalid-input');q.set(name,value);
 }}return q;
}
export interface NightscoutClientOptions {readonly request:CloudContext['request'];readonly session:NightscoutSession;readonly now?:()=>number}
export type NightscoutLegacyRead='entries'|'entries-spec'|'treatments'|'profile'|'status'|'devicestatus'|'food'|'food-quickpicks'|'food-regular'|'activity';
const legacyPaths:Record<NightscoutLegacyRead,string>={entries:'entries','entries-spec':'entries',treatments:'treatments',profile:'profile',status:'status',devicestatus:'devicestatus',food:'food', 'food-quickpicks':'food/quickpicks','food-regular':'food/regular',activity:'activity'};
/** Complete sanitized raw envelopes; fixed endpoint tree and host-supplied bounded HTTP. No automatic legacy downgrade. */
export function createNightscoutDataClient(options:NightscoutClientOptions){
 if(typeof options.request!=='function'||typeof options.session?.authorize!=='function')throw new CloudError('invalid-input');const base=options.session.serverUrl,now=options.now??Date.now;
 const request=async(path:string,extra:Readonly<Record<string,string>>={},v3=true)=>{
  const send=async(force=false)=>options.request({url:base+path,headers:{...await options.session.authorize(options.request,now(),force),...extra},numericMode:'lossless-integers'});
  let r;try{r=await send();}catch(e){if(!(e instanceof CloudError)||e.upstreamStatus!==401)throw e;r=await send(true);}
  const data=cleanNightscout(r.data);if(v3&&obj(data).status!==200)throw new CloudError('protocol');return data;
 };
 const search=<C extends NightscoutCollection>(collection:C,input:NightscoutSearch={})=>request('/api/v3/'+nightscoutCollection(collection)+'?'+query(input)) as Promise<NightscoutDocumentPage<NightscoutDocuments[C]> & Json>;
 const get=<C extends NightscoutCollection>(collection:C,identifier:string)=>request('/api/v3/'+nightscoutCollection(collection)+'/'+encodeURIComponent(nightscoutIdentifier(identifier))) as Promise<NightscoutDocumentResult<NightscoutDocuments[C]> & Json>;
 const history=<C extends NightscoutCollection>(collection:C,sinceMs:number,limit=100)=>request('/api/v3/'+nightscoutCollection(collection)+'/history/'+integer(sinceMs)+'?limit='+integer(limit,1,1000)) as Promise<NightscoutDocumentPage<NightscoutDocuments[C]> & Json>;
 return Object.freeze({search,get,history,
  historySinceHeader:(collection:NightscoutCollection,sinceMs:number,limit=100)=>request('/api/v3/'+nightscoutCollection(collection)+'/history?limit='+integer(limit,1,1000),{'Last-Modified':new Date(integer(sinceMs,0,8640000000000000)).toUTCString()}),
  version:()=>request('/api/v3/version') as Promise<Native.NightscoutV3WireVersionResult & Json>,status:()=>request('/api/v3/status') as Promise<Native.NightscoutV3WireStatusResult & Json>,lastModified:()=>request('/api/v3/lastModified') as Promise<Native.NightscoutV3WireLastModifiedResult & Json>,
  legacy:Object.freeze({read(operation:NightscoutLegacyRead,input:NightscoutSearch={},spec?:'sgv'|'mbg'|'cal'){
   if(!Object.hasOwn(legacyPaths,operation)||operation==='entries-spec'&&!['sgv','mbg','cal'].includes(spec as string)||operation!=='entries-spec'&&spec!==undefined)throw new CloudError('invalid-input');
   return request('/api/v1/'+legacyPaths[operation]+(spec?'/'+spec:'')+'.json?'+query(input,true),{},false);
  }}),
  derived:Object.freeze({properties(names:readonly string[]){if(!Array.isArray(names)||!names.length||names.length>32)throw new CloudError('invalid-input');return request('/api/v2/properties/'+names.map(field).join(','),{},false);},summary(hours=24){return request('/api/v2/summary?hours='+integer(hours,1,168),{},false);}})
 });
}
export interface NightscoutFileOptions extends NightscoutClientOptions {
 readonly requestBytes:(input:{readonly url:string;readonly headers:Readonly<Record<string,string>>;readonly maxResponseBytes:number})=>Promise<{readonly bytes:Uint8Array;readonly contentType:string}>;
 readonly maxResponseBytes?:number;
}
export function createNightscoutFileClient(options:NightscoutFileOptions){
 const max=integer(options.maxResponseBytes??8*1024*1024,1,32*1024*1024);if(typeof options.requestBytes!=='function')throw new CloudError('invalid-input');
 async function download(path:string,format:'csv'|'xml'){
  if(!['csv','xml'].includes(format))throw new CloudError('invalid-input');const url=options.session.serverUrl+'/api/v3/'+path;
  const result=await options.requestBytes({url,headers:{...await options.session.authorize(options.request,(options.now??Date.now)()),accept:format==='csv'?'text/csv':'application/xml'},maxResponseBytes:max});
  if(!(result.bytes instanceof Uint8Array)||result.bytes.length>max)throw new CloudError('capacity');return {bytes:result.bytes.slice(),contentType:string(result.contentType,256),format};
 }
 return Object.freeze({
  download:(collection:NightscoutCollection,format:'csv'|'xml',input:NightscoutSearch={})=>download(nightscoutCollection(collection)+'?'+query(input),format),
  get:(collection:NightscoutCollection,identifier:string,format:'csv'|'xml')=>download(nightscoutCollection(collection)+'/'+encodeURIComponent(nightscoutIdentifier(identifier)),format),
  history:(collection:NightscoutCollection,sinceMs:number,format:'csv'|'xml',limit=100)=>download(nightscoutCollection(collection)+'/history/'+integer(sinceMs)+'?limit='+integer(limit,1,1000),format)
 });
}
export interface NightscoutProviderOptions {
 readonly id?:string;readonly serverUrl:string;readonly allowHttpLoopback?:boolean;readonly collections?:readonly NightscoutCollection[];
 readonly pageSize?:number;readonly maxHistoryLimit?:number;readonly maxPagesPerCycle?:number;readonly minimumSyncIntervalMs?:number;readonly fullReconciliationMs?:number;readonly overlapMs?:number;readonly rate?:CloudRatePolicy;
}
interface Cursor {v:1;tag:string;subject:string;metric:string;done:boolean;phase:'anchor'|'list'|'history';full:boolean;anchor:number;since:number;lastFull:number;skip:number;pages:number;limit:number;pending:string[];tail:boolean;fingerprint:string|null}
/** Five read-only collections. Each instance is a separate host-approved provider configuration. */
export function createNightscoutProvider(options:NightscoutProviderOptions):CloudProvider&{clearSessions():void} {
 const base=nightscoutServerUrl(options.serverUrl,options.allowHttpLoopback),providerId=string(options.id??'nightscout',128);
 if(!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(providerId))throw new CloudError('invalid-input');
 const collections=[...(options.collections??nightscoutCollections)].map(nightscoutCollection);if(!collections.length||new Set(collections).size!==collections.length)throw new CloudError('invalid-input');
 const size=integer(options.pageSize??50,1,200),maxHistory=integer(options.maxHistoryLimit??200,size,200),maxPages=integer(options.maxPagesPerCycle??10000,1,1000000),interval=integer(options.minimumSyncIntervalMs??300000,60000,31536000000),fullEvery=integer(options.fullReconciliationMs??Math.max(interval,86400000),interval,31536000000),overlap=integer(options.overlapMs??1000,1,86400000);
 const subject=nightscoutInstanceId(base,options.allowHttpLoopback),tag=hash(JSON.stringify([base,providerId,collections,size,maxHistory,maxPages,interval,fullEvery,overlap]));
 const sessions=new Map<string,NightscoutSession>();
 const scope=(c:NightscoutCollection)=>'api:'+c+':read';
 function client(ctx:CloudContext){
  const c=ctx.credential;if(c.kind!=='personal-token'||c.refreshToken!==undefined||c.expiresAtMs!==undefined||!c.scopes.length||c.scopes.some(s=>!collections.some(col=>scope(col)===s))||new Set(c.scopes).size!==c.scopes.length)throw new CloudError('forbidden');
  const key=token(c.accessToken);let session=sessions.get(key);if(!session){if(sessions.size>=8){const first=sessions.keys().next().value!;sessions.get(first)!.clear();sessions.delete(first);}session=createNightscoutSession({serverUrl:base,accessToken:key,allowHttpLoopback:options.allowHttpLoopback});sessions.set(key,session);}
  return createNightscoutDataClient({request:ctx.request,session,now:()=>ctx.nowMs});
 }
 const metrics:Record<string,CloudMetric>={};for(const c of collections)metrics[c]={scopes:[scope(c)],minIntervalMs:interval,objectReconciliation:true};
 async function record(raw:Json):Promise<CloudProviderRecord>{const row=obj(raw),key=nightscoutIdentifier(row.identifier??row._id);let observed:number|undefined;
  if(typeof row.date==='number'&&Number.isSafeInteger(row.date)&&row.date>=0)observed=row.date;
  else if(typeof row.created_at==='string'&&/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(row.created_at)&&Number.isFinite(Date.parse(row.created_at)))observed=Date.parse(row.created_at);
  return {id:key,revision:await hash(JSON.stringify(row)),...(observed===undefined?{}:{observedTimeMs:observed}),data:row};
 }
 async function exact(api:ReturnType<typeof createNightscoutDataClient>,metric:NightscoutCollection,key:string):Promise<CloudProviderRecord>{
  try{const row=obj(obj(await api.get(metric,key)).result);if(nightscoutIdentifier(row.identifier??row._id)!==key)throw new CloudError('protocol');if(row.isValid===false)return {id:key,deleted:true};return record(row);}catch(e){if(e instanceof CloudError&&[404,410].includes(e.upstreamStatus??0))return {id:key,deleted:true};throw e;}
 }
 return {id:providerId,environment:'production',origins:[new URL(base).origin],authKinds:['personal-token'],allowHttpLoopback:!!options.allowHttpLoopback,metrics,maxConcurrency:1,
  rate:options.rate??{app:[{limit:120,windowMs:60000}],minRequestSpacingMs:100},
  clearSessions(){for(const s of sessions.values())s.clear();sessions.clear();},
  async verify(ctx){const api=client(ctx),instance=await subject;if(ctx.target.providerUserId!==undefined&&ctx.target.providerUserId!==instance)throw new CloudError('forbidden');const granted:string[]=[];
   for(const c of collections){if(!ctx.credential.scopes.includes(scope(c)))continue;try{const raw=obj(await api.search(c,{limit:1}));if(!Array.isArray(raw.result))throw new CloudError('protocol');granted.push(scope(c));}catch(e){if(!(e instanceof CloudError)||![403,404].includes(e.upstreamStatus??0))throw e;}}
   if(!granted.length)throw new CloudError('forbidden');return {providerUserId:instance,scopes:granted};
  },
  async fetchPage(ctx):Promise<CloudPage>{
   const api=client(ctx),metric=nightscoutCollection(ctx.metric),instance=await subject;if(!collections.includes(metric)||ctx.target.providerUserId!==instance||!ctx.credential.scopes.includes(scope(metric)))throw new CloudError('forbidden');
   if(ctx.notification)return {records:[await exact(api,metric,nightscoutIdentifier(ctx.notification.objectId))],cursor:ctx.cursor,hasMore:false};
   const fresh=(since=0,lastFull=0):Cursor=>({v:1,tag:'',subject:instance,metric,done:false,phase:'anchor',full:lastFull===0||ctx.nowMs-lastFull>=fullEvery,anchor:0,since,lastFull,skip:0,pages:0,limit:size,pending:[],tail:false,fingerprint:null});
   let c:Cursor;if(ctx.cursor===null)c=fresh();else{
    const v=obj(ctx.cursor);if(v.v!==1||v.tag!==await tag||v.subject!==instance||v.metric!==metric||!['anchor','list','history'].includes(v.phase as string)||typeof v.done!=='boolean'||typeof v.full!=='boolean'||typeof v.tail!=='boolean'||!Array.isArray(v.pending)||v.pending.length>maxHistory||v.fingerprint!==null&&(typeof v.fingerprint!=='string'||!/^[a-f0-9]{64}$/.test(v.fingerprint)))throw new CloudError('protocol');
    for(const k of ['anchor','since','lastFull','skip','pages'])integer(v[k],0,k==='pages'?maxPages:Number.MAX_SAFE_INTEGER);integer(v.limit,size,maxHistory);v.pending.forEach(nightscoutIdentifier);if(new Set(v.pending).size!==v.pending.length)throw new CloudError('protocol');
    c=structuredClone(v) as unknown as Cursor;if(c.done)c=fresh(c.since,c.lastFull);
   }
   c.tag=await tag;
   const finish=()=>{if(c.phase==='history'&&c.tail&&!c.pending.length){c.done=true;c.since=Math.max(c.since,c.anchor);if(c.full)c.lastFull=ctx.nowMs;}};
   const page=(records:CloudProviderRecord[]=[])=>{finish();if(encoder.encode(JSON.stringify(c)).length>14000)throw new CloudError('capacity');return {records,cursor:c as unknown as Json,hasMore:!c.done};};
   if(c.pending.length){const row=await exact(api,metric,c.pending[0]);c.pending.shift();return page([row]);}
   if(c.pages>=maxPages)throw new CloudError('capacity');
   if(c.phase==='anchor'){
    const meta=obj(obj(await api.lastModified()).result);c.anchor=integer(meta.srvDate,1);if(c.anchor<c.since)throw new CloudError('protocol');c.phase=c.full?'list':'history';
    // On first baseline there are no local records to delete. Capture changes during the scan.
    if(c.since===0)c.since=Math.max(0,c.anchor-overlap);else c.since=Math.max(0,c.since-overlap);return page();
   }
   if(c.phase==='list'){
    const rows=obj(await api.search(metric,{limit:size,skip:c.skip,sort:'identifier'})).result;if(!Array.isArray(rows)||rows.length>size)throw new CloudError('protocol');
    const records=await Promise.all(rows.map(record)),keys=records.map(r=>r.id),fingerprint=await hash(JSON.stringify(keys));if(new Set(keys).size!==keys.length||rows.length&&fingerprint===c.fingerprint)throw new CloudError('protocol');
    if(rows.some(r=>obj(r).isValid===false))throw new CloudError('protocol');c.fingerprint=fingerprint;c.skip+=rows.length;c.pages++;if(rows.length<size){c.phase='history';c.fingerprint=null;}return page(records);
   }
   const rows=obj(await api.history(metric,c.since,c.limit)).result;if(!Array.isArray(rows)||rows.length>c.limit)throw new CloudError('protocol');c.pages++;
   let max=c.since;const ids=new Set<string>();for(const raw of rows){const row=obj(raw),modified=integer(row.srvModified,c.since+1);if(modified<max)throw new CloudError('protocol');max=modified;const key=nightscoutIdentifier(row.identifier??row._id);if(ids.has(key))throw new CloudError('protocol');ids.add(key);}
   c.pending=[...ids];c.tail=rows.length<c.limit;
   if(c.tail)c.since=max;
   else if(max>c.since+1){c.since=max-1;c.limit=size;}
   else {if(c.limit>=maxHistory)throw new CloudError('capacity');c.limit=Math.min(maxHistory,c.limit*2);}
   return page();
  }
 };
}
