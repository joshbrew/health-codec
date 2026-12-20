import{CloudError}from"../../../cloud/helpers.js";
import type{CloudContext,Json}from"../../../cloud/types.js";
import type{OmronUsMetric,OmronUsDataOptions,OmronMeasurementQuery,OmronMeasurementPage,OmronMeasurementResponse,OmronPaginationKey,OmronRecords,OmronTokenResponse,OmronNotification}from"./types.js";
export type*from"./types.js";
const metrics=["bloodpressure","activity","weight"]as const,fields={bloodpressure:"bloodPressure",activity:"activity",weight:"weight"}as const;
const object=(x:unknown):Record<string,unknown>=>{if(!x||typeof x!=="object"||Array.isArray(x))throw new CloudError("protocol");return x as Record<string,unknown>;};
const text=(x:unknown,max=512)=>{if(typeof x!=="string"||!x||x.length>max||/[\x00-\x1f\x7f]/.test(x))throw new CloudError("invalid-input");return x;};
const secret=(x:unknown)=>{const s=text(x,32768);if(/\s/.test(s))throw new CloudError("invalid-input");return s;};
const bound=(x:unknown,min:number,max:number)=>{if(!Number.isSafeInteger(x)||(x as number)<min||(x as number)>max)throw new CloudError("invalid-input");return x as number;};
function key(x:unknown):OmronPaginationKey{if(x===null||x===undefined)return null;if(typeof x==="number")return bound(x,0,Number.MAX_SAFE_INTEGER);if(typeof x==="string"&&/^(0|[1-9][0-9]{0,127})$/.test(x))return x as `${bigint}`;throw new CloudError("protocol");}
/** Exact US staging/production origins from the public Partner API guide. No arbitrary endpoint or regional fallback. */
export function omronUsEndpoints(environment:"sandbox"|"production"){
  if(environment!=="sandbox"&&environment!=="production")throw new CloudError("invalid-input");const prefix=environment==="sandbox"?"stg":"prd",api=`https://${prefix}-oauth.ohiomron.com/${prefix}`,website=`https://${prefix}-oauth-website.ohiomron.com`;
  return Object.freeze({authorization:website+"/connect/authorize",token:api+"/connect/token",measurements:api+"/api/measurement",revocation:api+"/connect/revocation"});
}
function query<K extends OmronUsMetric>(input:OmronMeasurementQuery<K>){
  if(!input||!metrics.includes(input.type)||Object.keys(input).some(k=>!["type","since","limit","sortOrder","includeHourlyActivity","paginationKey"].includes(k)))throw new CloudError("invalid-input");
  const q={...input,limit:bound(input.limit??100,1,1000),sortOrder:input.sortOrder??"asc"};
  if(!["asc","desc"].includes(q.sortOrder)||q.includeHourlyActivity!==undefined&&typeof q.includeHourlyActivity!=="boolean")throw new CloudError("invalid-input");
  if(q.includeHourlyActivity!==undefined&&q.type!=="activity")throw new CloudError("invalid-input");
  if(q.since!==undefined){if(typeof q.since!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(q.since))throw new CloudError("invalid-input");const d=new Date(q.since+"T00:00:00Z");if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==q.since)throw new CloudError("invalid-input");}
  return{...q,paginationKey:key(q.paginationKey)};
}
function numeric(x:unknown){return typeof x==="number"?Number.isFinite(x):typeof x==="string"&&x.length<=128&&/^-?[0-9]+(?:\.[0-9]+)?$/.test(x);}
/** Server-only authenticated Partner API reads. Host request owns byte/deadline/quota/origin policy and verified account binding.
 * Explicit notification/authorization gate is required;no internal timer,retry,token refresh or provider/user switching.
 */
export function createOmronUsDataClient(options:OmronUsDataOptions){
  const urls=omronUsEndpoints(options.environment),request=options.request,authorize=options.authorizeRead,subject=text(options.providerUserId),token=secret(options.accessToken);
  if(typeof request!=="function"||typeof authorize!=="function")throw new CloudError("invalid-input");
  /** Read one notification-authorized account page. Retains native units,clocks,IDs,AFib zeros and unknown extensions.
   * Rejects malformed routing/keys,nonzero provider status and pages beyond the requested bound;host owns HTTP status/abort/quota policy.
   */
  async function measurements<const K extends OmronUsMetric>(input:OmronMeasurementQuery<K>):Promise<OmronMeasurementPage<K>>{
    const q=query(input);await authorize(Object.freeze({providerUserId:subject,type:q.type}));const body=new URLSearchParams({type:q.type,limit:String(q.limit),sortOrder:q.sortOrder});
    if(q.since!==undefined)body.set("since",q.since);if(q.includeHourlyActivity!==undefined)body.set("includeHourlyActivity",String(q.includeHourlyActivity));if(q.paginationKey!==null)body.set(q.type+"PaginationKey",String(q.paginationKey));
    const response=await request({url:urls.measurements,method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/x-www-form-urlencoded"},body:body.toString(),numericMode:"lossless-integers"}),raw=object(response.data);
    if(raw.status!==0)throw new CloudError("provider-error");const result=object(raw.result),value=result[fields[q.type]],rows=value===undefined?[]:value;
    if(!Array.isArray(rows))throw new CloudError("protocol");if(rows.length>q.limit)throw new CloudError("capacity");
    for(const metric of metrics)if(metric!==q.type&&Array.isArray(result[fields[metric]])&&(result[fields[metric]]as unknown[]).length)throw new CloudError("protocol");
    for(const item of rows){const row=object(item);if(key(row.id)===null)throw new CloudError("protocol");
      if(q.type==="bloodpressure"&&(!numeric(row.systolic)||!numeric(row.diastolic)||!numeric(row.pulse)||row.possibleAfib!==undefined&&typeof row.possibleAfib!=="boolean"))throw new CloudError("protocol");
      if(q.type==="weight"&&!numeric(row.weight))throw new CloudError("protocol");
      if(q.type==="activity"&&row.hourlyActivityData!==undefined&&(!Array.isArray(row.hourlyActivityData)||row.hourlyActivityData.length>24))throw new CloudError("protocol");
    }
    const pagination=result.paginationKey===undefined?{}:object(result.paginationKey),nextKey=key(pagination[q.type+"PaginationKey"]);
    if(result.truncated!==undefined&&typeof result.truncated!=="boolean")throw new CloudError("protocol");if(result.truncated===true&&nextKey===null)throw new CloudError("protocol");
    return{providerUserId:subject,type:q.type,records:rows as unknown as readonly OmronRecords[K][],nextKey,raw:response.data as unknown as OmronMeasurementResponse<K>};
  }
  return Object.freeze({measurements,
    /** Bounded explicit page walk. Follows only scalar same-type keys,stops on empty page/key absence,rejects repeated keys. */
    async*pages<const K extends OmronUsMetric>(input:OmronMeasurementQuery<K>,options:{readonly maxPages?:number}={}){
      const q=query(input),max=bound(options.maxPages??100,1,1000),seen=new Set<string>();if(q.paginationKey!==null)seen.add(String(q.paginationKey));let next:OmronPaginationKey=q.paginationKey;
      for(let n=0;n<max;n++){const page=await measurements({...q,paginationKey:next});if(page.records.length&&page.nextKey!==null&&seen.has(String(page.nextKey)))throw new CloudError("protocol");yield page;if(!page.records.length||page.nextKey===null)return;next=page.nextKey;seen.add(String(next));}
      throw new CloudError("capacity");
    },
  });
}
export interface OmronUsOAuthOptions{readonly environment:"sandbox"|"production";readonly clientId:string;readonly clientSecret:string;readonly redirectUri:string;readonly request:CloudContext["request"];}
/** Host-side OAuth functions. Native tokens remain host-only;host must validate issuer/audience/signature/nonce before trusting id_token claims. */
export function createOmronUsOAuth(options:OmronUsOAuthOptions){
  const urls=omronUsEndpoints(options.environment),clientId=secret(options.clientId),clientSecret=secret(options.clientSecret),redirect=text(options.redirectUri,2048),request=options.request;
  if(typeof request!=="function")throw new CloudError("invalid-input");
  let u:URL;try{u=new URL(redirect);}catch{throw new CloudError("invalid-input");}if(u.protocol!=="https:"||u.username||u.password||u.hash)throw new CloudError("invalid-input");
  const tokenUrl=urls.token;
  const scopes=(input:readonly string[])=>{if(!Array.isArray(input)||!input.length||input.length>5||input.some(s=>![...metrics,"openid","offline_access"].includes(s as OmronUsMetric)))throw new CloudError("invalid-input");return[...new Set(input)].join(" ");};
  async function grant(values:Record<string,string>):Promise<OmronTokenResponse>{
    const data=(await request({url:tokenUrl,method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({...values,client_id:clientId,client_secret:clientSecret,redirect_uri:redirect}).toString()})).data,r=object(data);
    if(r.success===false)throw new CloudError("unauthorized");secret(r.access_token);secret(r.refresh_token);
    if(r.expiresIn!==undefined)bound(r.expiresIn,1,315360000);if(r.expires_in!==undefined)bound(r.expires_in,1,315360000);if(r.expiresIn!==undefined&&r.expires_in!==undefined&&r.expiresIn!==r.expires_in)throw new CloudError("protocol");
    if(r.tokenType!==undefined&&r.tokenType!=="Bearer"||r.token_type!==undefined&&r.token_type!=="Bearer")throw new CloudError("protocol");return data as unknown as OmronTokenResponse;
  }
  return Object.freeze({
    authorizationUrl(input:{readonly state:string;readonly scopes:readonly string[];readonly nonce?:string}){const url=new URL(urls.authorization);url.search=new URLSearchParams({client_id:clientId,response_type:"code",redirect_uri:redirect,scope:scopes(input.scopes),state:secret(input.state),...(input.nonce===undefined?{}:{nonce:secret(input.nonce)})}).toString();return url.href;},
    exchangeCode:(input:{readonly code:string;readonly scopes:readonly string[]})=>grant({grant_type:"authorization_code",code:secret(input.code),scope:scopes(input.scopes)}),
    refresh:(refreshToken:string)=>grant({grant_type:"refresh_token",refresh_token:secret(refreshToken)}),
    /** Explicit remote consent revocation. Provider notes existing access tokens may outlive refresh-token revocation. */
    async revoke(refreshToken:string):Promise<Json>{return(await request({url:urls.revocation,method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,token:secret(refreshToken),token_type_hint:"refresh_token"}).toString(),allowEmptyResponse:true})).data;},
  });
}
/** Parse only a wakeup hint;this is not signature/identity verification or permission to choose a target account. */
export function parseOmronUsNotification(value:unknown):OmronNotification{const v=object(value),id=text(v.id);if(!metrics.includes(v.type as OmronUsMetric)||!(typeof v.timestamp==="number"&&Number.isSafeInteger(v.timestamp)&&v.timestamp>=0||typeof v.timestamp==="string"&&v.timestamp.length<=128&&Number.isFinite(Date.parse(v.timestamp))))throw new CloudError("protocol");return{id,timestamp:v.timestamp as number|string,type:v.type as OmronUsMetric};}
