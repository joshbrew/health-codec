import type { CloudTypedClient } from '../../../cloud/types.js';
import type { Concept2WireResponses } from './expected-concept2.js';
export type * from './expected-concept2.js';
import { CloudError, parseCloudJson } from '../../../cloud/helpers.js';
import type { CloudContext, CloudCredential, CloudMetric, CloudPage, CloudProvider, CloudProviderRecord, CloudRatePolicy, CloudRequest, Json } from '../../../cloud/types.js';
type Obj={ [key:string]:Json };
export type Concept2Environment='sandbox'|'production';
const encoder=new TextEncoder(),day=86400000,accept='application/vnd.c2logbook.v1+json';
function origin(environment:Concept2Environment){if(!['sandbox','production'].includes(environment))throw new CloudError('invalid-input');return environment==='sandbox'?'https://log-dev.concept2.com':'https://log.concept2.com';}
const object=(v:unknown):Obj=>{if(!v||typeof v!=='object'||Array.isArray(v))throw new CloudError('protocol');return v as Obj;};
function text(v:unknown,max=512):string{if(typeof v!=='string'||!v.length||v.length>max||/[\x00-\x1f\x7f]/.test(v))throw new CloudError('invalid-input');return v;}
function secret(v:unknown){const value=text(v,16384);if(/\s/.test(value))throw new CloudError('invalid-input');return value;}
function integer(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):number{if(!Number.isSafeInteger(v)||(v as number)<min||(v as number)>max)throw new CloudError('invalid-input');return v as number;}
function id(v:unknown):string{const s=typeof v==='number'?String(integer(v,1)):text(v,32);if(!/^[1-9][0-9]{0,31}$/.test(s))throw new CloudError('protocol');return s;}
const hex=(v:Uint8Array)=>Array.from(v,b=>b.toString(16).padStart(2,'0')).join('');
const hash=async(v:string)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(v))));
/** No implicit write scope, including when the upstream grant has legacy defaults. */
export const concept2ReadScopes=Object.freeze(['user:read','results:read']);
export const concept2MachineTypes=Object.freeze(['rower','skierg','bike','dynamic','slides','paddle','water','snow','rollerski','multierg'] as const);
export const concept2MetadataHeaders=Object.freeze(['X-Client-Version','X-PM-Version','X-Firmware-Version','X-Device','X-Device-OS','X-Device-OS-Version','X-Erg-Model-Type','X-Other']);
function scopes(v:unknown):string[]{
  const values=typeof v==='string'?v.trim().split(/[\s,]+/):v;
  if(!Array.isArray(values)||values.length>2||!values.includes('user:read')||values.some(s=>!concept2ReadScopes.includes(s)))throw new CloudError('forbidden');return [...new Set(values)].sort();
}
/** Validate the documented calendar/GMT syntax without interpreting a local monitor date as UTC. */
function calendar(v:unknown):string{
  const s=text(v,19),m=/^(\d{4})-(\d\d)-(\d\d)(?: (\d\d):(\d\d):(\d\d))?$/.exec(s);if(!m)throw new CloudError('invalid-input');
  const value=Date.parse(s.replace(' ','T')+(s.length===10?'T00:00:00Z':'Z'));
  if(!Number.isFinite(value)||new Date(value).toISOString().slice(0,s.length).replace('T',' ')!==s)throw new CloudError('invalid-input');return s;
}
const utc=(ms:number)=>new Date(ms).toISOString().slice(0,19).replace('T',' ');
function pageQuery(v:Concept2PageOptions={}):Record<string,string>{return {page:String(integer(v.page??1,1,1000000)),number:String(integer(v.number??50,1,250))};}
export interface Concept2PageOptions {readonly page?:number;readonly number?:number}
export interface Concept2ResultQuery extends Concept2PageOptions {readonly from?:string;readonly to?:string;readonly type?:typeof concept2MachineTypes[number];readonly updatedAfter?:string}
export type Concept2Include='strokes'|'metadata'|'user';
export type Concept2Export='csv'|'fit'|'tcx';
export interface Concept2ClientOptions {
  readonly environment:Concept2Environment;readonly request:CloudContext['request'];readonly accessToken:string;readonly providerUserId?:string;
  /** Only actual host/device facts. No metadata is discovered or fabricated. */
  readonly metadataHeaders?:Readonly<Record<string,string>>;
}
function metadataHeaders(values:Readonly<Record<string,string>>={}):Record<string,string>{
  const out:Record<string,string>=Object.create(null);for(const [key,value]of Object.entries(values)){if(!concept2MetadataHeaders.includes(key))throw new CloudError('invalid-input');out[key]=text(value,512);}return out;
}
/** Full own-account JSON reads. Raw response envelopes/meta and unknown future fields remain available. */
export function createConcept2DataClient(options:Concept2ClientOptions){
  if(typeof options.request!=='function')throw new CloudError('invalid-input');
  const host=origin(options.environment),headers=Object.freeze({...metadataHeaders(options.metadataHeaders),accept,authorization:'Bearer '+secret(options.accessToken)}),subject=options.providerUserId===undefined?undefined:id(options.providerUserId);
  const owner=(row:Obj,profile=false)=>{if(subject!==undefined&&id(profile?row.id:row.user_id)!==subject)throw new CloudError('forbidden');};
  const get=async(path:string,query:Record<string,string>={})=>{const q=new URLSearchParams(query);return object((await options.request({url:host+path+(q.size?'?'+q:''),headers,numericMode:'lossless-integers'})).data);};
  const client=Object.freeze({
    async user(){const raw=await get('/api/users/me');owner(object(raw.data),true);return raw;},
    async results(input:Concept2ResultQuery={}){
      const q=pageQuery(input);if(input.from!==undefined)q.from=calendar(input.from);if(input.to!==undefined)q.to=calendar(input.to);
      if(q.from&&q.to&&q.from>q.to)throw new CloudError('invalid-input');
      if(input.updatedAfter!==undefined)q.updated_after=calendar(input.updatedAfter);
      if(input.type!==undefined){if(!concept2MachineTypes.includes(input.type))throw new CloudError('invalid-input');q.type=input.type;}
      const raw=await get('/api/users/me/results',q);if(!Array.isArray(raw.data)||raw.data.length>Number(q.number))throw new CloudError('protocol');for(const row of raw.data){const value=object(row);id(value.id);owner(value);}return raw;
    },
    async result(resultId:string|number,include:readonly Concept2Include[]=[]){
      const key=id(resultId);if(!Array.isArray(include)||include.length>3||include.some(v=>!['strokes','metadata','user'].includes(v)))throw new CloudError('invalid-input');
      const raw=await get('/api/users/me/results/'+key,include.length?{include:[...new Set(include)].join(',')}:{}),row=object(raw.data);owner(row);if(id(row.id)!==key)throw new CloudError('protocol');return raw;
    },
    async strokes(resultId:string|number){const raw=await get('/api/users/me/results/'+id(resultId)+'/strokes');if(!Array.isArray(raw.data))throw new CloudError('protocol');return raw;}
  });
 return client as CloudTypedClient<typeof client,{"user":Concept2WireResponses['user'];"results":Concept2WireResponses['results'];"result":Concept2WireResponses['result'];"strokes":Concept2WireResponses['strokes']}>;
}
/** Six public catalog GETs. No bearer token or remote image fetch is attached. */
export interface Concept2PublicPage {readonly data:readonly Json[];readonly raw:Json}
export function createConcept2PublicClient(options:{readonly environment?:Concept2Environment;readonly request:CloudContext['request']}){
  if(typeof options.request!=='function')throw new CloudError('invalid-input');const host=origin(options.environment??'production');
  const read=async(path:string,input:Concept2PageOptions={}):Promise<Concept2PublicPage>=>{
    const q=new URLSearchParams(pageQuery(input)),raw=(await options.request({url:host+'/api/challenges'+path+'?'+q,headers:{accept},numericMode:'lossless-integers'})).data;
    // The live current catalog can return an empty root document instead of the documented envelope.
    if(Array.isArray(raw)){if(raw.length)throw new CloudError('protocol');return {data:raw,raw};}
    const envelope=object(raw);if(!Object.keys(envelope).length)return {data:[],raw};
    if(!Array.isArray(envelope.data))throw new CloudError('protocol');return {data:envelope.data,raw};
  };
  return Object.freeze({all:(input?:Concept2PageOptions)=>read('',input),current:(input?:Concept2PageOptions)=>read('/current',input),upcoming:(days=30,input?:Concept2PageOptions)=>read('/upcoming/'+integer(days,0,3660),input),recent:(days=30,input?:Concept2PageOptions)=>read('/recent/'+integer(days,0,3660),input),season:(season:number,input?:Concept2PageOptions)=>read('/season/'+integer(season,1900,2200),input),events:(year:number,input?:Concept2PageOptions)=>read('/events/'+integer(year,1900,2200),input)});
}
export interface Concept2FileOptions extends Concept2ClientOptions {
  readonly maxResponseBytes?:number;
  /** Host enforces the fixed origin, authorization, no redirect/cookies, byte cap, deadlines and quota before buffering. */
  readonly requestBytes:(input:CloudRequest&{readonly maxResponseBytes:number})=>Promise<{readonly bytes:Uint8Array;readonly contentType:string}>;
}
/** Explicit bearer-authenticated own-result CSV/FIT/TCX exports; never follow provider-supplied links. */
export function createConcept2FileClient(options:Concept2FileOptions){
  if(typeof options.requestBytes!=='function')throw new CloudError('invalid-input');const host=origin(options.environment),maxResponseBytes=integer(options.maxResponseBytes??8388608,1,33554432),client=createConcept2DataClient(options);
  return Object.freeze({async download(resultId:string|number,format:Concept2Export){
    if(!['csv','fit','tcx'].includes(format))throw new CloudError('invalid-input');const key=id(resultId);await client.result(key);
    const result=await options.requestBytes({url:host+'/api/users/me/results/'+key+'/export/'+format,headers:{authorization:'Bearer '+secret(options.accessToken),accept:'application/octet-stream',...metadataHeaders(options.metadataHeaders)},maxResponseBytes});
    if(!(result.bytes instanceof Uint8Array)||result.bytes.length>maxResponseBytes)throw new CloudError('capacity');return {format,bytes:result.bytes.slice(),contentType:text(result.contentType,256)};
  }});
}
interface BaseOptions {
  readonly environment:Concept2Environment;readonly id?:string;readonly scopes?:readonly string[];readonly historyStart?:string;
  readonly pageSize?:number;readonly maxHistoryPages?:number;readonly minimumSyncIntervalMs?:number;
  readonly overlapMs?:number;readonly fullReconciliationMs?:number;readonly rate?:CloudRatePolicy;readonly metadataHeaders?:Readonly<Record<string,string>>;
}
export type Concept2Options=BaseOptions&{readonly authentication:{readonly kind:'oauth2';readonly clientId:string;readonly clientSecret:string;readonly redirectUri:string}|{readonly kind:'personal-token'}};
interface Cursor {v:1;tag:string;subject:string;metric:string;page:number;done:boolean;since:string|null;cycleStartMs:number;lastCompletedStartMs:number;lastFullMs:number;full:boolean;more:boolean;pending:string[];fingerprint:string|null}
/** Four host-scheduled data branches, independent of public catalogs and explicit file exports. */
export function createConcept2Provider(options:Concept2Options):CloudProvider{
  const host=origin(options.environment),providerId=text(options.id??'concept2',128),kind=options.authentication?.kind;
  if(!['oauth2','personal-token'].includes(kind)||!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(providerId))throw new CloudError('invalid-input');
  const requested=scopes(options.scopes??concept2ReadScopes),historyStart=options.historyStart===undefined?undefined:calendar(options.historyStart);
  const size=integer(options.pageSize??25,1,100),maxPages=integer(options.maxHistoryPages??10000,1,1000000),interval=integer(options.minimumSyncIntervalMs??3600000,60000,31536000000),overlap=integer(options.overlapMs??300000,1000,30*day),fullEvery=integer(options.fullReconciliationMs??Math.max(day,interval),interval,31536000000);
  const extraHeaders=metadataHeaders(options.metadataHeaders),oauth=options.authentication.kind==='oauth2'?options.authentication:undefined;
  const clientId=oauth?secret(oauth.clientId):'',clientSecret=oauth?secret(oauth.clientSecret):'';
  let redirectUri='';if(oauth){let u:URL;try{u=new URL(oauth.redirectUri);}catch{throw new CloudError('invalid-input');}if(u.username||u.password||u.hash||u.protocol!=='https:'&&!(u.protocol==='http:'&&['127.0.0.1','[::1]'].includes(u.hostname)))throw new CloudError('invalid-input');redirectUri=u.href;}
  const key=oauth?crypto.subtle.importKey('raw',encoder.encode(clientSecret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']):undefined;
  const message=(c:CloudCredential,meta:Obj)=>encoder.encode(JSON.stringify([providerId,host,clientId,c.accessToken,c.refreshToken??null,c.expiresAtMs??null,c.scopes,meta]));
  const tag=hash(JSON.stringify([providerId,host,clientId,kind,size,historyStart??null,maxPages,overlap,fullEvery]));
  async function validate(c:CloudCredential){
    const granted=scopes(c.scopes);if(c.kind!==kind||granted.some(s=>!requested.includes(s)))throw new CloudError('forbidden');
    if(oauth){const p=object(c.providerData),binding=secret(p.binding),meta=object(p.meta);if(!/^[a-f0-9]{64}$/.test(binding)||!await crypto.subtle.verify('HMAC',await key!,Uint8Array.from(binding.match(/../g)!,s=>parseInt(s,16)),message(c,meta)))throw new CloudError('forbidden');}
  }
  const client=(ctx:CloudContext)=>createConcept2DataClient({environment:options.environment,request:ctx.request,accessToken:ctx.credential.accessToken,metadataHeaders:extraHeaders,...(ctx.target.providerUserId?{providerUserId:ctx.target.providerUserId}:{})});
  const record=async(row:Obj,subject:string,recordId?:string):Promise<CloudProviderRecord>=>{
    if(row.user_id!==undefined&&id(row.user_id)!==subject)throw new CloudError('forbidden');
    const rawUtc=row.date_utc,observed=typeof rawUtc==='string'?Date.parse(calendar(rawUtc).replace(' ','T')+(rawUtc.length===10?'T00:00:00Z':'Z')):undefined;
    return {id:recordId??id(row.id),revision:await hash(JSON.stringify(row)),...(observed===undefined?{}:{observedTimeMs:observed}),data:row};
  };
  const token=async(ctx:Pick<CloudContext,'request'|'nowMs'>,fields:Record<string,string>,ceiling:readonly string[]):Promise<CloudCredential>=>{
    const raw=object((await ctx.request({url:host+'/oauth/access_token',method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,...fields,scope:ceiling.join(',')}).toString(),numericMode:'lossless-integers'})).data);
    if(typeof raw.token_type!=='string'||raw.token_type.toLowerCase()!=='bearer')throw new CloudError('protocol');
    // The documented token example omits scope. Explicitly requested read capabilities must then pass live endpoint probes in verify().
    const granted=raw.scope===undefined?[...ceiling]:scopes(raw.scope);if(granted.some(s=>!ceiling.includes(s)))throw new CloudError('forbidden');
    const life=integer(raw.expires_in,1,31536000),accessToken=secret(raw.access_token),refreshToken=secret(raw.refresh_token),extras:Obj=Object.create(null);
    for(const [k,v]of Object.entries(raw))if(!['access_token','refresh_token'].includes(k))extras[k]=v;
    const c:CloudCredential={kind:'oauth2',accessToken,refreshToken,expiresAtMs:ctx.nowMs+life*1000,scopes:granted},meta:Obj={scopeSource:raw.scope===undefined?'explicit-request-requires-resource-probes':'token-and-resource-probes',raw:extras};
    const binding=hex(new Uint8Array(await crypto.subtle.sign('HMAC',await key!,message(c,meta))));return {...c,providerData:{meta,binding}};
  };
  const metrics:Record<string,CloudMetric>={profile:{scopes:['user:read'],minIntervalMs:interval}};
  for(const name of ['results','result-details','strokes'])metrics[name]={scopes:['user:read','results:read'],minIntervalMs:interval,objectReconciliation:true};
  async function objectRecord(ctx:CloudContext,metric:string,resultId:string):Promise<CloudProviderRecord>{
    const api=client(ctx),subject=id(ctx.target.providerUserId);
    if(metric!=='strokes'){
      try{return await record(object((await api.result(resultId,metric==='result-details'?['metadata','user']:[])).data),subject);}
      catch(error){if(!(error instanceof CloudError&&error.upstreamStatus===404))throw error;return {id:resultId,deleted:true};}
    }
    try{return await record({resultId,availability:'available',response:await api.strokes(resultId)},subject,resultId);}
    catch(error){
      if(!(error instanceof CloudError&&error.upstreamStatus===404))throw error;
      try{await api.result(resultId);return await record({resultId,availability:'unavailable',response:null},subject,resultId);}
      catch(parentError){if(!(parentError instanceof CloudError&&parentError.upstreamStatus===404))throw parentError;return {id:resultId,deleted:true};}
    }
  }
  const provider:CloudProvider={id:providerId,environment:options.environment,origins:[host],authKinds:[kind],metrics,maxConcurrency:1,
    // A deliberately modest host budget, not a claimed provider limit. Upstream documents no fixed quota.
    rate:options.rate??{app:[{limit:60,windowMs:60000},{limit:2000,windowMs:day}]},
    async verify(ctx){
      await validate(ctx.credential);const api=client(ctx),user=object((await api.user()).data),subject=id(user.id);
      if(ctx.target.providerUserId!==undefined&&ctx.target.providerUserId!==subject)throw new CloudError('forbidden');
      if(ctx.credential.scopes.includes('results:read')){const proof=await api.results({number:1});for(const item of proof.data as Json[])if(id(object(item).user_id)!==subject)throw new CloudError('forbidden');}
      return {providerUserId:subject,scopes:[...ctx.credential.scopes]};
    },
    async fetchPage(ctx):Promise<CloudPage>{
      await validate(ctx.credential);const subject=id(ctx.target.providerUserId),api=client(ctx);if(!Object.hasOwn(metrics,ctx.metric))throw new CloudError('invalid-input');
      if(ctx.notification){if(!metrics[ctx.metric].objectReconciliation)throw new CloudError('invalid-input');return {records:[await objectRecord(ctx,ctx.metric,id(ctx.notification.objectId))],cursor:ctx.cursor,hasMore:false};}
      if(ctx.metric==='profile'){const row=object((await api.user()).data);if(id(row.id)!==subject)throw new CloudError('forbidden');return {records:[await record(row,subject)],cursor:null,hasMore:false};}
      const fresh=(lastCompletedStartMs=0,lastFullMs=0):Cursor=>{
        const full=lastFullMs===0||ctx.nowMs-lastFullMs>=fullEvery;
        return {v:1,tag:'',subject,metric:ctx.metric,page:1,done:false,since:full?null:utc(Math.max(0,lastCompletedStartMs-overlap)),cycleStartMs:ctx.nowMs,lastCompletedStartMs,lastFullMs,full,more:false,pending:[],fingerprint:null};
      };
      let cursor:Cursor;
      if(ctx.cursor===null)cursor=fresh();else{
        const saved=object(ctx.cursor);if(saved.v!==1||saved.tag!==await tag||saved.subject!==subject||saved.metric!==ctx.metric||typeof saved.done!=='boolean'||typeof saved.full!=='boolean'||typeof saved.more!=='boolean'||!Array.isArray(saved.pending)||saved.pending.length>size||saved.fingerprint!==null&&(typeof saved.fingerprint!=='string'||!/^[a-f0-9]{64}$/.test(saved.fingerprint)))throw new CloudError('protocol');
        integer(saved.page,1,maxPages+1);integer(saved.cycleStartMs,0,ctx.nowMs);integer(saved.lastCompletedStartMs,0,ctx.nowMs);integer(saved.lastFullMs,0,ctx.nowMs);if(saved.since!==null)calendar(saved.since);for(const value of saved.pending)id(value);
        cursor=structuredClone(saved) as unknown as Cursor;if(cursor.done)cursor=fresh(cursor.lastCompletedStartMs,cursor.lastFullMs);
      }
      cursor.tag=await tag;
      const finish=()=>{cursor.done=!cursor.more&&!cursor.pending.length;if(cursor.done){cursor.lastCompletedStartMs=cursor.cycleStartMs;if(cursor.full)cursor.lastFullMs=ctx.nowMs;}};
      if(cursor.pending.length){
        const resultId=cursor.pending[0],item=await objectRecord(ctx,ctx.metric,resultId);
        cursor.pending.shift();finish();return {records:[item],cursor:cursor as unknown as Json,hasMore:!cursor.done};
      }
      if(cursor.page>maxPages)throw new CloudError('capacity');
      const response=await api.results({number:size,page:cursor.page,...(historyStart?{from:historyStart}:{}),...(cursor.since?{updatedAfter:cursor.since}:{})}),rows=(response.data as Json[]).map(object);
      const fingerprint=await hash(JSON.stringify(rows.map(row=>id(row.id))));if(rows.length&&cursor.fingerprint===fingerprint)throw new CloudError('protocol');cursor.fingerprint=fingerprint;
      const paginationValue=response.meta===undefined?undefined:object(response.meta).pagination,pagination=paginationValue===undefined?undefined:object(paginationValue);
      if(pagination){
        if(integer(pagination.current_page,1)!==cursor.page||integer(pagination.per_page,1,250)>size)throw new CloudError('protocol');integer(pagination.total);integer(pagination.total_pages,0,maxPages*250);integer(pagination.count,0,250);
        cursor.more=rows.length>0&&cursor.page<(pagination.total_pages as number);
      }else cursor.more=rows.length===size;
      cursor.page++;
      const records:CloudProviderRecord[]=[];
      for(const row of rows){if(id(row.user_id)!==subject)throw new CloudError('forbidden');if(ctx.metric==='results')records.push(await record(row,subject));else cursor.pending.push(id(row.id));}
      finish();return {records,cursor:cursor as unknown as Json,hasMore:!cursor.done};
    }
  };
  if(oauth){return {...provider,oauth:{authorizationUrl:host+'/oauth/authorize',clientId,redirectUri,scopes:requested,scopeSeparator:',',pkce:'S256'},
    async exchangeCode(ctx){if(!ctx.verifier||ctx.redirectUri!==redirectUri||ctx.requestedScopes.some(s=>!requested.includes(s)))throw new CloudError('forbidden');return token(ctx,{grant_type:'authorization_code',code:secret(ctx.code),redirect_uri:redirectUri,code_verifier:secret(ctx.verifier)},ctx.requestedScopes);},
    async refresh(ctx){await validate(ctx.credential);return token(ctx,{grant_type:'refresh_token',refresh_token:secret(ctx.credential.refreshToken)},ctx.credential.scopes);}
  };}
  return provider;
}
export interface Concept2WebhookHint {
  readonly type:'result-added'|'result-updated'|'result-deleted';readonly resultId:string;readonly claimedProviderUserId?:string;
  readonly authentication:'none-documented';readonly authoritative:false;
}
/** Parse only. No documented signature/token/freshness or owner on delete; never a VerifiedCloudEvent or a deletion command. */
export function parseConcept2WebhookHint(body:Uint8Array):Concept2WebhookHint{
  if(!(body instanceof Uint8Array)||body.length>65536)throw new CloudError('capacity');let data:Obj;
  try{data=object(object(parseCloudJson(new TextDecoder('utf-8',{fatal:true}).decode(body),'lossless-integers')).data);}catch{throw new CloudError('protocol');}
  if(!['result-added','result-updated','result-deleted'].includes(data.type as string))throw new CloudError('protocol');
  const result=data.type==='result-deleted'?undefined:object(data.result),resultId=id(result?.id??data.result_id);
  return {type:data.type as Concept2WebhookHint['type'],resultId,...(result?{claimedProviderUserId:id(result.user_id)}:{}),authentication:'none-documented',authoritative:false};
}
