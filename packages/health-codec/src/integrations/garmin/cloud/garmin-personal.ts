import type { GarminPersonalWireGetResponses } from './expected-garmin-personal.js';
export type * from './expected-garmin-personal.js';
import { CloudError, parseCloudJson } from '../../../cloud/helpers.js';
import type { CloudContext, CloudMetric, CloudPage, CloudProvider, CloudRatePolicy, CloudRequest, Json } from '../../../cloud/types.js';
const origin = 'https://personal.connectapi.garmin.com', day = 86400000, encoder = new TextEncoder();
type Obj = { [key: string]: Json };
const object = (v: unknown): Obj => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw new CloudError('protocol'); return v as Obj; };
const text = (v: unknown, max = 512): string => { if (typeof v !== 'string' || !v.length || v.length > max || /[\x00-\x20\x7f]/.test(v)) throw new CloudError('invalid-input'); return v; };
const integer = (v: unknown, min: number, max: number): number => { if (!Number.isSafeInteger(v) || (v as number) < min || (v as number) > max) throw new CloudError('invalid-input'); return v as number; };
const decimal = (v: unknown): string => { const s = typeof v === 'number' ? String(integer(v,1,Number.MAX_SAFE_INTEGER)) : text(v,19); if (!/^[1-9][0-9]{0,18}$/.test(s) || BigInt(s)>9223372036854775807n) throw new CloudError('protocol'); return s; };
const date = (v: unknown): string => { const s = text(v,10); if (!/^\d{4}-\d\d-\d\d$/.test(s) || !Number.isFinite(Date.parse(s+'T00:00:00Z')) || new Date(s+'T00:00:00Z').toISOString().slice(0,10)!==s) throw new CloudError('invalid-input'); return s; };
const shift = (s: string, n: number) => new Date(Date.parse(s+'T00:00:00Z')+n*day).toISOString().slice(0,10);
const digest = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
export const garminPersonalReadScope = 'garmin.personal.read';
/** Local engine capability label; Garmin's Personal API does not advertise OAuth scope grants. */
export interface GarminRange { readonly startDate: string; readonly endDate: string }
type Scalar = string | number | boolean;
export type GarminQuery = Readonly<Record<string, Scalar | readonly Scalar[] | undefined>>;
const routes = {
  activity: '/activity-service/activity/{activityId}',
  'activity-workouts': '/activity-service/activity/{activityId}/workouts',
  activities: '/activitylist-service/activities/search/activities',
  'heart-rate-zones': '/biometric-service/heartRateZones/v2',
  'activity-file': '/download-service/files/activity/{activityId}',
  'fitness-age': '/fitnessage-service/fitnessage/v2/{calendarDate}',
  'weight-goals': '/goal-service/goal/user/effective/weightgoal/{startDate}/{endDate}',
  hrv: '/hrv-service/hrv/{calendarDate}',
  'hrv-summaries': '/hrv-service/hrv/daily/{fromDate}/{toDate}',
  nutrition: '/nutrition-service/food/logs/{date}',
  'menstrual-summary': '/periodichealth-service/menstrualcycle/summary/{calendarDate}',
  'menstrual-day': '/periodichealth-service/menstrualcycle/dayview/{calendarDate}',
  sleep: '/sleep-service/sleep/dailySleep',
  'sleep-summaries': '/sleep-service/sleep/dailySleepSummariesByDate',
  settings: '/userprofile-service/userprofile/settings',
  hydration: '/usersummary-service/stats/hydration/daily/{startDate}/{endDate}',
  steps: '/usersummary-service/stats/steps/daily/{startDate}/{endDate}',
  stress: '/usersummary-service/stats/stress/daily/{startDate}/{endDate}',
  'daily-summary': '/usersummary-service/usersummary/daily',
  'daily-summaries': '/usersummary-service/v2/dailysummaries',
  'weight-entries': '/weight-service/weight/all/{startDate}/{endDate}',
  'weight-summaries': '/weight-service/weight/range/{startDate}/{endDate}',
  'body-battery': '/wellness-service/wellness/bodyBattery/reports/daily',
  spo2: '/wellness-service/wellness/daily/spo2acclimation/{calendarDate}',
  'heart-rate': '/wellness-service/wellness/dailyHeartRate',
  'wellness-activities': '/wellnessactivity-service/activity/summary/range/{fromDate}/{untilDate}'
} as const;
export type GarminPersonalOperation = keyof typeof routes;
export const garminPersonalRoutes: Readonly<typeof routes> = Object.freeze(routes);
const queryRules: Partial<Record<GarminPersonalOperation, Readonly<Record<string, 'string' | 'number' | 'integer' | 'boolean' | 'strings' | 'date'>>>> = {
  activities: { start:'integer',limit:'integer',favorite:'integer',sortOrder:'string',excludeChildren:'boolean',sortBy:'string',search:'string',activityType:'string',activitySubType:'string',eventType:'string',minDistance:'integer',maxDistance:'integer',minDuration:'integer',maxDuration:'integer',minElevation:'integer',maxElevation:'integer',startDate:'date',endDate:'date',upperLatitude:'number',rightLongitude:'number',lowerLatitude:'number',leftLongitude:'number',lowerMaxDepth:'integer',upperMaxDepth:'integer',decoDive:'boolean',minElapsedDuration:'integer',maxElapsedDuration:'integer',minBottomTime:'integer',maxBottomTime:'integer',minAvgPower:'integer',excludedActivitySubType:'strings',requiredField:'strings' },
  'heart-rate-zones':{generateDefaults:'boolean'},'fitness-age':{fullHistoryScan:'boolean'},nutrition:{includeGoals:'boolean',includeNutrition:'boolean',includeMedia:'boolean',mealId:'integer'},
  'menstrual-day':{todayDate:'date',reducedResponse:'boolean',skipbm:'boolean',includeAnalysis:'boolean'},sleep:{date:'date'},'sleep-summaries':{startDate:'date',endDate:'date'},'daily-summary':{calendarDate:'date'},'daily-summaries':{startDate:'date',endDate:'date'},'weight-summaries':{includeAll:'boolean'},'body-battery':{startDate:'date',endDate:'date',chunks:'integer'},'heart-rate':{date:'date'}
};
const rangeCaps: Partial<Record<GarminPersonalOperation,number>> = {steps:28,stress:28,'sleep-summaries':31,hydration:31,'body-battery':31,'daily-summaries':365};
function urlFor(operation: GarminPersonalOperation, path: Readonly<Record<string,string | number>> = {}, query: GarminQuery = {}): string {
  if (!Object.hasOwn(routes,operation)) throw new CloudError('invalid-input');
  const expected = [...routes[operation].matchAll(/\{([^}]+)\}/g)].map(m=>m[1]);
  if (Object.keys(path).some(k=>!expected.includes(k))) throw new CloudError('invalid-input');
  const expanded = routes[operation].replace(/\{([^}]+)\}/g,(_,name:string)=>name==='activityId'?decimal(path[name]):date(path[name]));
  const params = new URLSearchParams(), rules=queryRules[operation]??{};
  for (const [key,value] of Object.entries(query)) {
    if (value===undefined) continue;
    const rule=rules[key]; if(!rule)throw new CloudError('invalid-input');
    const values=rule==='strings' ? value : [value];
    if(!Array.isArray(values)||!values.length||values.length>64)throw new CloudError('invalid-input');
    for(const v of values){
      if(rule==='boolean'&&typeof v!=='boolean'||rule==='number'&&(typeof v!=='number'||!Number.isFinite(v)))throw new CloudError('invalid-input');
      if(rule==='integer')integer(v,['start','limit','chunks'].includes(key)?0:-2147483648,2147483647);
      if(rule==='date')date(v);
      if(rule==='string'||rule==='strings'){if(typeof v!=='string'||!v.length||v.length>1024||/[\x00-\x1f\x7f]/.test(v))throw new CloudError('invalid-input');}
      params.append(key,String(v));
    }
  }
  const from=path.startDate??path.fromDate??query.startDate, to=path.endDate??path.toDate??path.untilDate??query.endDate;
  if((from!==undefined||to!==undefined)&&operation!=='activities'||from!==undefined&&to!==undefined){ const a=date(from),b=date(to); if(a>b||(Date.parse(b)-Date.parse(a))/day >= (rangeCaps[operation]??366))throw new CloudError('invalid-input'); }
  return origin+expanded+(params.size?'?'+params:'');
}
export interface GarminPersonalClientOptions {
  readonly request: CloudContext['request']; readonly accessToken: string;
  /** Host controls auth, fixed origin, redirects, byte/deadline limits, quota and participant authorization. */
  readonly requestBytes?: (input: CloudRequest & { readonly maxResponseBytes:number })=>Promise<{bytes:Uint8Array;contentType:string}>;
  readonly maxExportBytes?: number;
}
/** All 25 documented JSON GETs. No writes, token discovery, redirects or automatic exports. */
export function createGarminPersonalClient(options: GarminPersonalClientOptions) {
  if(typeof options.request!=='function')throw new CloudError('invalid-input');
  const headers=Object.freeze({authorization:'Bearer '+text(options.accessToken,32768)}), maxBytes=integer(options.maxExportBytes??8388608,1,33554432);
  return Object.freeze({
    read<K extends Exclude<GarminPersonalOperation,'activity-file'>>(operation:K,path:Readonly<Record<string,string|number>>={},query:GarminQuery={}) {
      if((operation as string)==='activity-file')throw new CloudError('invalid-input');
      return options.request({url:urlFor(operation,path,query),headers,numericMode:'lossless-integers'}).then(r=>r.data) as Promise<GarminPersonalWireGetResponses[(typeof routes)[K]] & Json>;
    },
    async downloadActivity(activityId:string|number){
      if(!options.requestBytes)throw new CloudError('invalid-input');
      const result=await options.requestBytes({url:urlFor('activity-file',{activityId}),headers:{...headers,accept:'application/octet-stream'},maxResponseBytes:maxBytes});
      if(!(result.bytes instanceof Uint8Array)||result.bytes.length>maxBytes)throw new CloudError('capacity');
      return {bytes:new Uint8Array(result.bytes),contentType:text(result.contentType,256)};
    }
  });
}
/** Plain text JWT from Garmin's documented HTTPS token endpoint. Claims only bound cache lifetime, never identity. */
export async function exchangeGarminPersonalKey(options:{apiKey:string;request:CloudContext['request'];nowMs:number}) {
  const key=text(options.apiKey,32768),now=integer(options.nowMs,0,8640000000000000);
  const response=await options.request({url:origin+'/personalapitoken-service/personal-api/personal-api-key/token',method:'POST',headers:{authorization:'ApiKey '+key,accept:'*/*'},responseFormat:'text'});
  let token:string;try{token=text(typeof response.data==='string'?response.data.trim():undefined,32768);}catch{throw new CloudError('protocol');}
  const parts=token.split('.');
  if(parts.length!==3||parts.some(p=>!/^[A-Za-z0-9_-]+$/.test(p)))throw new CloudError('protocol');
  let payload:Obj;try{const s=parts[1].replace(/-/g,'+').replace(/_/g,'/'),raw=Uint8Array.from(atob(s+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));payload=object(parseCloudJson(new TextDecoder('utf-8',{fatal:true}).decode(raw)));}catch{throw new CloudError('protocol');}
  const exp=payload.exp;if(typeof exp!=='number'||!Number.isSafeInteger(exp)||!Number.isSafeInteger(exp*1000)||exp*1000<=now+60000)throw new CloudError('protocol');
  return Object.freeze({accessToken:token,expiresAtMs:Math.min(exp*1000,now+day)});
}
const daily = ['fitness-age','hrv','nutrition','menstrual-summary','menstrual-day','sleep','daily-summary','spo2','heart-rate'] as const;
const ranged = ['weight-goals','hrv-summaries','sleep-summaries','hydration','steps','stress','daily-summaries','weight-entries','weight-summaries','body-battery','wellness-activities'] as const;
export const garminPersonalMetrics = Object.freeze(['settings','heart-rate-zones','activities',...daily,...ranged]);
export interface GarminPersonalOptions {
  readonly id?:string; readonly historyStartDate:string; readonly calendarTimeZone?:string;
  readonly windowDays?:number; readonly reconcileDays?:number; readonly pollIntervalMs?:number;
  readonly activityPageSize?:number; readonly maxActivityPagesPerWindow?:number;
  readonly maxTokenCacheEntries?:number; readonly rate?:CloudRatePolicy;
}
interface Session { token:string; expires:number; subject?:string; zone?:string }
function calendar(now:number,zone:string):string{
  try{const p=new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);const get=(key:string)=>p.find(v=>v.type===key)!.value;return date(`${get('year')}-${get('month')}-${get('day')}`);}catch{throw new CloudError('protocol');}
}
/** Personal own-account API-key provider. Tokens are a bounded memory cache; encrypted engine credentials hold the key. */
export function createGarminPersonalProvider(options:GarminPersonalOptions):CloudProvider {
  const start=date(options.historyStartDate),id=text(options.id??'garmin-personal',128),window=integer(options.windowDays??7,1,28),reconcile=integer(options.reconcileDays??7,1,365);
  const interval=integer(options.pollIntervalMs??900000,60000,day*365),pageSize=integer(options.activityPageSize??99,1,99),pageLimit=integer(options.maxActivityPagesPerWindow??100,1,10000),cacheLimit=integer(options.maxTokenCacheEntries??32,1,1024);
  if(options.calendarTimeZone)calendar(0,options.calendarTimeZone);
  const cache=new Map<string,Session>();
  const metrics:Record<string,CloudMetric>=Object.fromEntries(garminPersonalMetrics.map(m=>[m,{scopes:[garminPersonalReadScope],minIntervalMs:interval}]));
  async function session(ctx:CloudContext):Promise<Session>{
    if(ctx.credential.kind!=='api-key'||!ctx.credential.scopes.includes(garminPersonalReadScope))throw new CloudError('forbidden');
    const key=text(ctx.credential.accessToken,32768),tag=await digest(JSON.stringify([ctx.target.id,key]));
    let s=cache.get(tag);
    if(!s||s.expires<=ctx.nowMs+60000){const next=await exchangeGarminPersonalKey({apiKey:key,request:ctx.request,nowMs:ctx.nowMs});s={token:next.accessToken,expires:next.expiresAtMs};cache.delete(tag);if(cache.size>=cacheLimit)cache.delete(cache.keys().next().value!);cache.set(tag,s);}
    return s;
  }
  async function read(ctx:CloudContext,s:Session,op:Exclude<GarminPersonalOperation,'activity-file'>,path:Record<string,string|number>={},query:GarminQuery={}):Promise<Json>{
    try{return await createGarminPersonalClient({request:ctx.request,accessToken:s.token}).read(op,path,query);}catch(error){if(error instanceof CloudError&&error.code==='unauthorized'){s.expires=0;}throw error;}
  }
  async function verify(ctx:CloudContext){
    const s=await session(ctx);
    // Probe the upstream numeric subject on each verification, never from a display name/key suffix/JWT claim.
    const settings=object(await read(ctx,s,'settings')),zone=options.calendarTimeZone??(typeof settings.timeZone==='string'?settings.timeZone:undefined);
    if(!zone)throw new CloudError('protocol');const today=calendar(ctx.nowMs,zone);
    const summary=object(await read(ctx,s,'daily-summary',{}, {calendarDate:today})),subject=decimal(summary.userProfileId);
    if(ctx.target.providerUserId!==undefined&&ctx.target.providerUserId!==subject)throw new CloudError('forbidden');
    s.subject=subject;s.zone=zone;return {providerUserId:subject,scopes:[garminPersonalReadScope]};
  }
  async function fetchPage(ctx:CloudContext&{metric:string;cursor:Json|null}):Promise<CloudPage>{
    if(!Object.hasOwn(metrics,ctx.metric)||ctx.notification)throw new CloudError('invalid-input');
    let s=await session(ctx);if(!s.subject)await verify(ctx);
    if(s.subject!==ctx.target.providerUserId)throw new CloudError('forbidden');
    const metric=ctx.metric as Exclude<GarminPersonalOperation,'activity-file'>,today=calendar(ctx.nowMs,s.zone!),tag=await digest(JSON.stringify([id,start,window,reconcile,s.zone,pageSize,metric]));
    if(metric==='settings'||metric==='heart-rate-zones')return {records:[{id:'current',data:await read(ctx,s,metric)}],cursor:null,hasMore:false};
    interface Cursor {v:number;tag:string;subject:string;start:string;until:string;offset:number;done:boolean;lastPage?:string}
    let c:Cursor;
    if(ctx.cursor===null)c={v:1,tag,subject:s.subject!,start,until:today,offset:0,done:false};
    else {c=structuredClone(object(ctx.cursor)) as unknown as Cursor;if(c.v!==1||c.tag!==tag||c.subject!==s.subject||typeof c.done!=='boolean')throw new CloudError('protocol');date(c.start);date(c.until);integer(c.offset,0,pageSize*pageLimit);if(c.start>c.until||c.until>today||c.start<start||c.lastPage!==undefined&&(typeof c.lastPage!=='string'||!/^[a-f0-9]{64}$/.test(c.lastPage)))throw new CloudError('protocol');if(c.done)c={v:1,tag,subject:s.subject!,start:[start,shift(c.until,1-reconcile)].sort().at(-1)!,until:today,offset:0,done:false};}
    if(start>today)throw new CloudError('invalid-input');
    const single=(daily as readonly string[]).includes(metric),end=[today,c.until,shift(c.start,(single?1:window)-1)].sort()[0];
    let path:Record<string,string|number>={},query:Record<string,Scalar>={};
    if(metric==='activities')query={start:c.offset,limit:pageSize,startDate:c.start,endDate:end,sortOrder:'asc',excludeChildren:false};
    else if(single){if(['sleep','heart-rate'].includes(metric))query={date:c.start};else if(metric==='daily-summary')query={calendarDate:c.start};else path={[metric==='nutrition'?'date':'calendarDate']:c.start};if(metric==='nutrition')query={includeGoals:true,includeNutrition:true,includeMedia:true};if(metric==='menstrual-day')query={reducedResponse:false,includeAnalysis:true};}
    else if(['sleep-summaries','daily-summaries','body-battery'].includes(metric))query={startDate:c.start,endDate:end};
    else if(['hrv-summaries','wellness-activities'].includes(metric))path={fromDate:c.start,[metric==='hrv-summaries'?'toDate':'untilDate']:end};
    else path={startDate:c.start,endDate:end};
    if(metric==='weight-summaries')query={includeAll:true};
    // One preserved snapshot per inclusive range/day; corrections replace that same range rather than inventing row IDs.
    const data=await read(ctx,s,metric,path,query);
    const checkSubject=(value:Json)=>{if(value&&typeof value==='object'&&!Array.isArray(value)){for(const name of ['userProfileId','userProfilePk','userProfilePK'])if(Object.hasOwn(value,name)&&value[name]!==null&&decimal(value[name])!==s.subject)throw new CloudError('forbidden');}};
    if(Array.isArray(data))for(const row of data)checkSubject(row);else {checkSubject(data);if(data&&typeof data==='object'&&Array.isArray(data.data))for(const row of data.data)checkSubject(row);}
    const recordId=metric==='activities'?undefined:(single?c.start:`${c.start}/${end}`);
    let records;
    if(metric==='activities'){
      if(!Array.isArray(data)||data.length>pageSize)throw new CloudError('protocol');
      records=data.map(v=>{const row=object(v);return {id:decimal(row.activityId),data:row};});
      const fingerprint=await digest(JSON.stringify(records.map(r=>r.id)));
      if(data.length&&fingerprint===c.lastPage)throw new CloudError('protocol');
      if(data.length===pageSize){if(c.offset/pageSize+1>=pageLimit)throw new CloudError('capacity');c={...c,offset:c.offset+pageSize,lastPage:fingerprint};return {records,cursor:c as unknown as Json,hasMore:true};}
    }else records=[{id:recordId!,data:{startDate:c.start,endDate:end,response:data}}];
    c={...c,start:end===c.until?c.start:shift(end,1),offset:0,done:end===c.until};delete c.lastPage;
    return {records,cursor:c as unknown as Json,hasMore:!c.done};
  }
  return {id,environment:'production',origins:[origin],authKinds:['api-key'],metrics,rate:options.rate??{app:[{limit:60,windowMs:60000},{limit:2000,windowMs:day}]},maxConcurrency:1,verify,fetchPage};
}
