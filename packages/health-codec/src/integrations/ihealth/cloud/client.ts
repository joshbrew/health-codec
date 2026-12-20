import{CloudError}from'../../../cloud/helpers.js';
import type{CloudContext}from'../../../cloud/types.js';
import type{IHealthMetric,IHealthApiName,IHealthDataOptions,IHealthQuery,IHealthPage,IHealthMeasurementResponse,IHealthRecords,IHealthProfile,IHealthTokenResponse,IHealthAuthorizationGrant,IHealthUnbindingResponse,IHealthNotification}from'./types.js';
export type*from'./types.js';
const origin='https://api.ihealthlabs.com:8443',oauthPath='/OpenApiV2/OAuthv2/userauthorization/';
const routes=Object.freeze({bloodPressure:{path:'bp',list:'BPDataList',api:'OpenApiBP'},weight:{path:'weight',list:'WeightDataList',api:'OpenApiWeight'},glucose:{path:'glucose',list:'BGDataList',api:'OpenApiBG'},oxygenSaturation:{path:'spo2',list:'BODataList',api:'OpenApiSpO2'},activity:{path:'activity',list:'ARDataList',api:'OpenApiActivity'},sleep:{path:'sleep',list:'SRDataList',api:'OpenApiSleep'},food:{path:'food',list:'FoodDataList',api:'OpenApiFood'},sport:{path:'sport',list:'SPORTDataList',api:'OpenApiSport'},temperature:{path:'temperature',list:'TemperatureDataList',api:'OpenApiT'},heartRate:{path:'heartrate',list:'HeartRateDataList',api:'OpenApiHR'}}as const);
const apiNames=[...Object.values(routes).map(r=>r.api),'OpenApiUserInfo']as readonly IHealthApiName[];
const secretKeys=new Set(['client_id','clientid','client_secret','clientsecret','access_token','accesstoken','refresh_token','refreshtoken','sc','sv','authorization','id_token','redirect_uri','client_para']);
const text=(x:unknown,max=512)=>{if(typeof x!=='string'||!x||x.length>max||/[\x00-\x1f\x7f]/.test(x))throw new CloudError('invalid-input');return x;};
const secret=(x:unknown)=>{const value=text(x,32768);if(/\s/.test(value))throw new CloudError('invalid-input');return value;};
const object=(x:unknown):Record<string,unknown>=>{if(!x||typeof x!=='object'||Array.isArray(x))throw new CloudError('protocol');return x as Record<string,unknown>;};
const integer=(x:unknown,min:number,max:number)=>{if(!Number.isSafeInteger(x)||(x as number)<min||(x as number)>max)throw new CloudError('invalid-input');return x as number;};
function names(input:readonly IHealthApiName[]){if(!Array.isArray(input)||!input.length||input.length>11||input.some(x=>!apiNames.includes(x)))throw new CloudError('invalid-input');return Object.freeze([...new Set(input)]);}
/** Select supported API names from the native grant string. Unknown future names remain on the unmodified grant;they do not create routes. */
export function parseIHealthApiNames(value:string){return names(text(value,4096).trim().split(/\s+/).filter((v):v is IHealthApiName=>apiNames.includes(v as IHealthApiName)));}
function redirect(input:unknown){let url:URL;try{url=new URL(text(input,2048));}catch{throw new CloudError('invalid-input');}if(url.protocol!=='https:'||url.username||url.password||url.hash)throw new CloudError('invalid-input');return url;}
function metric(input:IHealthMetric){if(!Object.hasOwn(routes,input))throw new CloudError('invalid-input');return routes[input];}
/** Fixed global-US contract origins. A regional-unavailable response never redirects credentials to another host. */
export function iHealthEndpoints(){return Object.freeze({origin,authorization:origin+oauthPath,token:origin+oauthPath,unbinding:'https://api.ihealthlabs.com/OpenApiV2/user/unbinding.json'});}
/** Documented native unit-code labels;no automatic conversion or replacement of unknown codes. */
export const iHealthUnitCodes=Object.freeze({HeightUnit:Object.freeze({0:'cm',1:'feet'}),WeightUnit:Object.freeze({0:'kg',1:'lbs',2:'stone'}),BPUnit:Object.freeze({0:'mmHg',1:'KPa'}),BGUnit:Object.freeze({0:'mg/dl',1:'mmol/l'}),FoodUnit:Object.freeze({0:'oz',1:'g'}),DistanceUnit:Object.freeze({0:'km',1:'mile'}),TemperatureUnit:Object.freeze({0:'degC',1:'degF'})});
function providerError(raw:Record<string,unknown>){
 const error=raw.Error,code=raw.ErrorCode;if(error==='limits_hour_error'||String(code)==='503')throw new CloudError('rate-limited');
 if(['expired_token','revoked_token'].includes(String(error)))throw new CloudError('reauthorization-required');
 if(error!==undefined&&error!==null&&error!==''&&error!=='success'||code!==undefined&&code!==null&&!/^(0|0000)$/.test(String(code)))throw new CloudError('provider-error');
}
function query(input:IHealthQuery={}){
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['startTime','endTime','pageIndex','count','locale'].includes(k)))throw new CloudError('invalid-input');
 const q={...input,pageIndex:integer(input.pageIndex??1,1,1000000),count:integer(input.count??100,1,1000),locale:input.locale??'default'};
 if(!['default','en_US','en_UK','user'].includes(q.locale))throw new CloudError('invalid-input');if(q.startTime!==undefined)integer(q.startTime,0,Number.MAX_SAFE_INTEGER);if(q.endTime!==undefined)integer(q.endTime,0,Number.MAX_SAFE_INTEGER);if(q.startTime!==undefined&&q.endTime!==undefined&&q.startTime>q.endTime)throw new CloudError('invalid-input');return q;
}
/** Copy parsed JSON,omitting named credentials at all depths. Native record values/extensions remain unchanged. */
function sanitize(input:unknown){let nodes=0;function copy(x:unknown,depth:number):unknown{
 if(++nodes>100000||depth>32)throw new CloudError('capacity');if(x===null||typeof x==='string'||typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x))return x;
 if(Array.isArray(x))return x.map(v=>copy(v,depth+1));const o=object(x);return Object.fromEntries(Object.entries(o).filter(([k])=>!secretKeys.has(k.toLowerCase())).map(([k,v])=>[k,copy(v,depth+1)]));
 }return copy(input,0);}
/** Host-side account-bound JSON reads. Requires assigned SC/per-API SV values and a verified token subject.
 * No timers,implicit retries,HTTP implementation,token storage or SDK. Host request owns abort/byte/quota/status/no-redirect policy.
 */
export function createIHealthDataClient(options:IHealthDataOptions){
 const subject=text(options.providerUserId,256);if(!/^[A-Za-z0-9_-]+$/.test(subject))throw new CloudError('invalid-input');
 const request=options.request,authorize=options.authorizeRead,grants=names(options.apiNames),sv=Object.fromEntries(Object.entries(options.sv??{}).map(([k,v])=>{if(!apiNames.includes(k as IHealthApiName))throw new CloudError('invalid-input');return[k,secret(v)];}));
 const credentials={client_id:secret(options.clientId),client_secret:secret(options.clientSecret),redirect_uri:redirect(options.redirectUri).href,access_token:secret(options.accessToken),sc:secret(options.sc)};
 if(typeof request!=='function'||typeof authorize!=='function')throw new CloudError('invalid-input');
 function grant(api:IHealthApiName){if(!grants.includes(api)||!sv[api])throw new CloudError('forbidden');return{...credentials,sv:sv[api]};}
 const path=(m:IHealthMetric)=>'/openapiv2/user/'+encodeURIComponent(subject)+'/'+metric(m).path+'.json/';
 const parameters=(q:ReturnType<typeof query>)=>({page_index:String(q.pageIndex),count:String(q.count),locale:q.locale,...(q.startTime===undefined?{}:{start_time:String(q.startTime)}),...(q.endTime===undefined?{}:{end_time:String(q.endTime)})});
 function continuation(value:unknown,m:IHealthMetric,q:ReturnType<typeof query>,auth:Record<string,string>,direction:'next'|'previous'){
  if(value===undefined||value===null||value==='')return{page:null,url:value};if(typeof value!=='string'||value.length>16384)throw new CloudError('protocol');let u:URL;try{u=new URL(value);}catch{throw new CloudError('protocol');}
  if(u.origin!==origin||u.pathname!==path(m)||u.hash||u.username||u.password)throw new CloudError('protocol');
  const seen=new Set<string>(),fixed=parameters(q);let page:number|undefined;
  for(const[k,v]of u.searchParams){if(seen.has(k))throw new CloudError('protocol');seen.add(k);
   if(k==='page_index'){if(!/^[1-9][0-9]{0,6}$/.test(v))throw new CloudError('protocol');page=Number(v);}
   else if(Object.hasOwn(auth,k)){if(v!==auth[k])throw new CloudError('protocol');}
   else if(Object.hasOwn(fixed,k)){if(v!==fixed[k as keyof typeof fixed])throw new CloudError('protocol');}
   else throw new CloudError('protocol');
  }
  // Do not mutate searchParams during iteration:all credentials are removed after validation below.
  for(const k of Object.keys(auth))u.searchParams.delete(k);
  if(page===undefined||page>1000000||direction==='next'&&page!==q.pageIndex+1||direction==='previous'&&page>=q.pageIndex)throw new CloudError('protocol');return{page,url:u.href};
 }
 async function measurements<const M extends IHealthMetric>(m:M,input:IHealthQuery={}):Promise<IHealthPage<M>>{
  const route=metric(m),q=query(input),auth=grant(route.api);await authorize(Object.freeze({providerUserId:subject,apiName:route.api}));
  const url=new URL(path(m),origin);url.search=new URLSearchParams({...auth,...parameters(q)}).toString();const response=await request({url:url.href,method:'GET',numericMode:'lossless-integers'}),raw=object(response.data);providerError(raw);
  const rows=raw[route.list];if(!Array.isArray(rows))throw new CloudError('protocol');if(rows.length>q.count)throw new CloudError('capacity');
  for(const r of rows){const o=object(r);if(!(typeof o.DataID==='string'&&o.DataID.length>0&&o.DataID.length<=512||typeof o.DataID==='number'&&Number.isSafeInteger(o.DataID)&&o.DataID>=0))throw new CloudError('protocol');if(o.UserID!==undefined&&o.UserID!==subject||o.userid!==undefined&&o.userid!==subject)throw new CloudError('protocol');}
  for(const other of Object.values(routes))if(other.list!==route.list&&Array.isArray(raw[other.list])&&(raw[other.list]as unknown[]).length)throw new CloudError('protocol');
  for(const name of['CurrentRecordCount','PageLength','PageNumber','RecordCount'])if(raw[name]!==undefined&&(!Number.isSafeInteger(raw[name])||(raw[name]as number)<0))throw new CloudError('protocol');
  if(raw.PageNumber!==undefined&&raw.PageNumber!==q.pageIndex||raw.CurrentRecordCount!==undefined&&raw.CurrentRecordCount!==rows.length||raw.PageLength!==undefined&&((raw.PageLength as number)<rows.length||(raw.PageLength as number)>1000))throw new CloudError('protocol');
  const next=continuation(raw.NextPageUrl,m,q,auth,'next'),previous=continuation(raw.PrevPageUrl,m,q,auth,'previous');if(!rows.length&&next.page!==null)throw new CloudError('protocol');
  if(next.page===null&&raw.RecordCount!==undefined&&raw.PageLength!==undefined&&(raw.RecordCount as number)>(q.pageIndex-1)*(raw.PageLength as number)+rows.length)throw new CloudError('protocol');
  const safe=object(sanitize({...raw,...(raw.NextPageUrl===undefined?{}:{NextPageUrl:next.url}),...(raw.PrevPageUrl===undefined?{}:{PrevPageUrl:previous.url})}));
  return{providerUserId:subject,metric:m,records:safe[route.list]as readonly IHealthRecords[M][],nextPageIndex:next.page,raw:safe as IHealthMeasurementResponse<M>};
 }
 return Object.freeze({measurements,
  /** Explicit bounded page walk. Every page reauthorizes;links cannot change host,user,metric,credentials or query bounds. */
  async*pages<const M extends IHealthMetric>(m:M,input:IHealthQuery={},options:{readonly maxPages?:number}={}){const q=query(input),max=integer(options.maxPages??100,1,1000);for(let n=0;n<max;n++){const p=await measurements(m,{...q,pageIndex:q.pageIndex+n});yield p;if(p.nextPageIndex===null)return;}throw new CloudError('capacity');},
  /** Fetch only this token subject's profile. Portrait URLs are data,never downloaded automatically. */
  async profile(input:{readonly locale?:IHealthQuery['locale']}={}):Promise<IHealthProfile>{if(!input||Object.keys(input).some(k=>k!=='locale'))throw new CloudError('invalid-input');const q=query(input),auth=grant('OpenApiUserInfo');await authorize(Object.freeze({providerUserId:subject,apiName:'OpenApiUserInfo'}));const u=new URL('/openapiv2/user/'+subject+'.json/',origin);u.search=new URLSearchParams({...auth,locale:q.locale}).toString();const raw=object((await request({url:u.href,method:'GET',numericMode:'lossless-integers'})).data);providerError(raw);if(raw.userid!==subject)throw new CloudError('protocol');return sanitize(raw)as IHealthProfile;},
 });
}
export interface IHealthOAuthOptions{readonly clientId:string;readonly clientSecret:string;readonly redirectUri:string;readonly request:CloudContext['request']}
/** Native server-side GET token flows as documented/reference-client verified. Secrets in query URLs must be redacted by the host transport/logging layer. */
export function createIHealthOAuth(options:IHealthOAuthOptions){
 const clientId=secret(options.clientId),clientSecret=secret(options.clientSecret),base=redirect(options.redirectUri),request=options.request;if(typeof request!=='function'||base.searchParams.has('state'))throw new CloudError('invalid-input');
 function callback(input:string){const u=redirect(input),expected=new URL(base);const states=u.searchParams.getAll('state');if(states.length!==1)throw new CloudError('invalid-input');secret(states[0]);expected.searchParams.set('state',states[0]);if(u.href!==expected.href)throw new CloudError('invalid-input');return u.href;}
 async function token(values:Record<string,string>,expectedUserId?:string){const u=new URL(origin+oauthPath);u.search=new URLSearchParams({client_id:clientId,client_secret:clientSecret,...values}).toString();const raw=object((await request({url:u.href,method:'GET'})).data);providerError(raw);secret(raw.AccessToken);secret(raw.RefreshToken);integer(raw.Expires,1,315360000);text(raw.APIName,4096);if(raw.UserID!==undefined)text(raw.UserID,256);if(expectedUserId!==undefined&&raw.UserID!==undefined&&raw.UserID!==expectedUserId)throw new CloudError('protocol');if(raw.token_type!==undefined&&raw.token_type!=='bearer')throw new CloudError('protocol');return raw as unknown as IHealthTokenResponse;}
 return Object.freeze({
  /** State is carried inside the documented redirect-URI query mechanism. Host stores/consumes it and verifies callback state before exchange. No undocumented top-level state/PKCE behavior is assumed. */
  authorizationRequest(input:{readonly apiNames:readonly IHealthApiName[];readonly state:string}){const uri=new URL(base);uri.searchParams.set('state',secret(input.state));const url=new URL(origin+oauthPath);url.search=new URLSearchParams({client_id:clientId,response_type:'code',redirect_uri:uri.href,APIName:names(input.apiNames).join(' ')}).toString();return Object.freeze({url:url.href,redirectUri:uri.href});},
  async exchangeCode(input:{readonly code:string;readonly redirectUri:string}):Promise<IHealthAuthorizationGrant>{const grant=await token({grant_type:'authorization_code',code:secret(input.code),redirect_uri:callback(input.redirectUri)});if(!grant.UserID)throw new CloudError('protocol');return grant as IHealthAuthorizationGrant;},
  /** Native response_type=refresh_token (not grant_type). Rotate stored tokens atomically;UserID,if returned,must match the host's grant. */
  refresh:(input:{readonly refreshToken:string;readonly providerUserId:string;readonly redirectUri:string})=>token({response_type:'refresh_token',refresh_token:secret(input.refreshToken),redirect_uri:callback(input.redirectUri)},text(input.providerUserId,256)),
  /** Explicit server-side consent unbinding;does not delete archives or claim all tokens have been invalidated. */
  async unbind(input:{readonly accessToken:string;readonly providerUserId:string}):Promise<IHealthUnbindingResponse>{const raw=object((await request({url:iHealthEndpoints().unbinding,method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,access_token:secret(input.accessToken),user_openid:text(input.providerUserId,256)}).toString()})).data);providerError(raw);return raw as IHealthUnbindingResponse;},
 });
}
/** Unsigned/unverified wakeup hints only. No parsing of comma-separated time into a chronology or deletion claim. */
export function parseIHealthNotifications(value:unknown):readonly IHealthNotification[]{if(!Array.isArray(value)||value.length>1000)throw new CloudError('protocol');return value.map(v=>{const r=object(v);if(![...Object.values(routes).map(x=>x.path),'userinfo'].includes(String(r.CollectionType)))throw new CloudError('protocol');text(r.MDate,32768);text(r.UserID,256);text(r.SubscriptionId,512);return sanitize(r)as IHealthNotification;});}
