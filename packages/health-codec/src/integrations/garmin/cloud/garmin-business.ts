import { CloudError } from '../../../cloud/helpers.js';
import type { CloudContext, CloudCredential, CloudProvider, CloudRatePolicy, Json } from '../../../cloud/types.js';
const tokenUrl='https://connectapi.garmin.com/di-oauth2-service/oauth/token';
const api='https://apis.garmin.com/wellness-api/rest';
const encoder=new TextEncoder();
type Obj={ [key:string]:Json };
const object=(v:unknown):Obj=>{if(!v||typeof v!=='object'||Array.isArray(v))throw new CloudError('protocol');return v as Obj;};
const text=(v:unknown,max=512):string=>{if(typeof v!=='string'||!v.length||v.length>max||/[\x00-\x1f\x7f]/.test(v))throw new CloudError('invalid-input');return v;};
const secret=(v:unknown)=>{const s=text(v,16384);if(/\s/.test(s))throw new CloudError('invalid-input');return s;};
const integer=(v:unknown,min:number,max:number):number=>{if(!Number.isSafeInteger(v)||(v as number)<min||(v as number)>max)throw new CloudError('protocol');return v as number;};
const subject=(v:unknown)=>{const s=text(v,128);if(!/^[A-Za-z0-9_-]+$/.test(s))throw new CloudError('protocol');return s;};
const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
/** Fixed token scopes from the public OAuth specification, distinct from user permissions. */
export const garminBusinessScopes=Object.freeze(['PARTNER_WRITE','PARTNER_READ','CONNECT_READ','CONNECT_WRITE']);
function scopeList(v:unknown):string[]{
  if(typeof v!=='string'||v.length>4096)throw new CloudError('protocol');
  const list=[...new Set(v.trim().split(/\s+/))];
  if(!list.length||list.some(s=>!garminBusinessScopes.includes(s)))throw new CloudError('protocol');
  return list.sort();
}
function permissions(v:Json):string[]{
  if(!Array.isArray(v)||v.length>128)throw new CloudError('protocol');
  return v.map(p=>text(p,256));
}
export interface GarminBusinessAccountOptions {
  readonly request:CloudContext['request']; readonly accessToken:string;
}
/** Public business account identity. Sensor feed schemas require the approved business contract. */
export interface GarminBusinessIdentity {readonly userId:string;readonly [field:string]:unknown;}
/** Public account-control routes only. The host supplies origin/quota/deadline/authorization enforcement. */
export function createGarminBusinessAccountClient(options:GarminBusinessAccountOptions){
  if(typeof options.request!=='function')throw new CloudError('invalid-input');
  const headers=Object.freeze({authorization:'Bearer '+secret(options.accessToken)});
  const read=async(path:string)=>(await options.request({url:api+path,headers,numericMode:'lossless-integers'})).data;
  return Object.freeze({
    async identity(){const data=object(await read('/user/id'));subject(data.userId);return data as GarminBusinessIdentity & Obj;},
    async permissions(){return permissions(await read('/user/permissions'));},
    /** Call only for an explicitly authorized disconnect. Identity must match before remote deletion. */
    async deleteRegistration(expectedUserId:string){
      const expected=subject(expectedUserId),identity=object(await read('/user/id'));
      if(subject(identity.userId)!==expected)throw new CloudError('forbidden');
      await options.request({url:api+'/user/registration',method:'DELETE',headers,allowEmptyResponse:true});
    }
  });
}
export interface GarminBusinessAccountProviderOptions {
  readonly id?:string; readonly clientId:string; readonly clientSecret:string; readonly redirectUri:string;
  /** Default 600 seconds, following the published recommendation; bounded to half of short token lifetimes. */
  readonly refreshLeewaySeconds?:number;
  readonly pollIntervalMs?:number; readonly rate?:CloudRatePolicy;
}
interface TokenMetadata { raw:Obj; refreshExpiresAtMs:number; binding:string }
/** OAuth/account controls for approved Business applications. Does not advertise any sensor-feed or webhook support. */
export function createGarminBusinessAccountProvider(options:GarminBusinessAccountProviderOptions):CloudProvider{
  const clientId=secret(options.clientId),clientSecret=secret(options.clientSecret),id=text(options.id??'garmin-business',128);
  let redirect:URL;try{redirect=new URL(options.redirectUri);}catch{throw new CloudError('invalid-input');}
  if(redirect.protocol!=='https:'||redirect.hash||redirect.username||redirect.password)throw new CloudError('invalid-input');
  const redirectUri=redirect.href,leeway=integer(options.refreshLeewaySeconds??600,0,3600),interval=integer(options.pollIntervalMs??3600000,60000,31536000000);
  const bindingKey=crypto.subtle.importKey('raw',encoder.encode(clientSecret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
  // Stable field order and exact values bind every saved capability/expiry/rotation metadata field.
  const message=(c:CloudCredential,m:Omit<TokenMetadata,'binding'>)=>encoder.encode(JSON.stringify([id,clientId,c.kind,c.accessToken,c.refreshToken??null,c.expiresAtMs??null,c.scopes,m]));
  async function credentialMetadata(c:CloudCredential):Promise<TokenMetadata>{
    if(c.kind!=='oauth2'||!c.refreshToken||!c.expiresAtMs)throw new CloudError('forbidden');
    const p=object(c.providerData),raw=object(p.raw),refreshExpiresAtMs=integer(p.refreshExpiresAtMs,0,8640000000000000),binding=text(p.binding,64);
    if(!/^[a-f0-9]{64}$/.test(binding)||c.scopes.some(s=>!garminBusinessScopes.includes(s)))throw new CloudError('forbidden');
    const signature=Uint8Array.from(binding.match(/../g)!,s=>parseInt(s,16));
    if(!await crypto.subtle.verify('HMAC',await bindingKey,signature,message(c,{raw,refreshExpiresAtMs})))throw new CloudError('forbidden');
    return {raw,refreshExpiresAtMs,binding};
  }
  async function token(ctx:Pick<CloudContext,'request'|'nowMs'>,values:Record<string,string>):Promise<CloudCredential>{
    const rawResponse=object((await ctx.request({url:tokenUrl,method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...values,client_id:clientId,client_secret:clientSecret}).toString(),numericMode:'lossless-integers'})).data);
    if(typeof rawResponse.token_type!=='string'||rawResponse.token_type.toLowerCase()!=='bearer')throw new CloudError('protocol');
    let accessToken:string,refreshToken:string;try{accessToken=secret(rawResponse.access_token);refreshToken=secret(rawResponse.refresh_token);}catch{throw new CloudError('protocol');}
    const life=integer(rawResponse.expires_in,61,31536000),refreshLife=integer(rawResponse.refresh_token_expires_in,61,31536000);
    const scopes=scopeList(rawResponse.scope),raw:Obj=Object.create(null);
    for(const [key,value]of Object.entries(rawResponse))if(!['access_token','refresh_token'].includes(key))raw[key]=value;
    const refreshExpiresAtMs=ctx.nowMs+refreshLife*1000;
    const expiresAtMs=Math.min(ctx.nowMs+(life-Math.min(leeway,Math.floor(life/2)))*1000,refreshExpiresAtMs-30000);
    const c:CloudCredential={kind:'oauth2',accessToken,refreshToken,expiresAtMs,scopes};
    const binding=hex(new Uint8Array(await crypto.subtle.sign('HMAC',await bindingKey,message(c,{raw,refreshExpiresAtMs}))));
    return {...c,providerData:{raw,refreshExpiresAtMs,binding}};
  }
  const client=(ctx:CloudContext)=>createGarminBusinessAccountClient({request:ctx.request,accessToken:ctx.credential.accessToken});
  return {
    id,environment:'production',origins:['https://connectapi.garmin.com','https://apis.garmin.com'],authKinds:['oauth2'],maxConcurrency:1,
    metrics:{account:{scopes:[],minIntervalMs:interval},permissions:{scopes:[],minIntervalMs:interval}},
    rate:options.rate??{app:[{limit:60,windowMs:60000},{limit:2000,windowMs:86400000}]},
    oauth:{authorizationUrl:'https://connect.garmin.com/oauth2Confirm',clientId,redirectUri,scopes:garminBusinessScopes,omitScopeParameter:true,pkce:'S256'},
    async exchangeCode(ctx){
      if(ctx.redirectUri!==redirectUri||!ctx.verifier||!/^[A-Za-z0-9._~-]{43,128}$/.test(ctx.verifier)||ctx.requestedScopes.length!==garminBusinessScopes.length||garminBusinessScopes.some(s=>!ctx.requestedScopes.includes(s)))throw new CloudError('forbidden');
      return token(ctx,{grant_type:'authorization_code',code:secret(ctx.code),code_verifier:ctx.verifier,redirect_uri:redirectUri});
    },
    async verify(ctx){
      await credentialMetadata(ctx.credential);
      const api=client(ctx),data=await api.identity();
      const user=subject(data.userId);
      if(ctx.target.providerUserId!==undefined&&ctx.target.providerUserId!==user)throw new CloudError('forbidden');
      await api.permissions();return {providerUserId:user,scopes:[...ctx.credential.scopes]};
    },
    async refresh(ctx){
      const old=await credentialMetadata(ctx.credential);
      if(old.refreshExpiresAtMs<=ctx.nowMs+30000)throw new CloudError('reauthorization-required');
      const next=await token(ctx,{grant_type:'refresh_token',refresh_token:secret(ctx.credential.refreshToken)});
      if(next.refreshToken===ctx.credential.refreshToken||next.scopes.some(s=>!ctx.credential.scopes.includes(s)))throw new CloudError('reauthorization-required');
      return next;
    },
    async fetchPage(ctx){
      await credentialMetadata(ctx.credential);
      if(ctx.cursor!==null||ctx.notification)throw new CloudError('protocol');
      const api=client(ctx);
      if(ctx.metric==='account'){
        const data=await api.identity();if(subject(data.userId)!==ctx.target.providerUserId)throw new CloudError('forbidden');
        return {records:[{id:'current',data}],cursor:null,hasMore:false};
      }
      if(ctx.metric==='permissions')return {records:[{id:'current',data:{permissions:await api.permissions()}}],cursor:null,hasMore:false};
      throw new CloudError('invalid-input');
    }
  };
}
