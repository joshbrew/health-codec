import { CloudError } from '../../../cloud/helpers.js';
import type { CloudWebhook, Json } from '../../../cloud/types.js';
type Obj={[k:string]:Json};
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
const object=(v:unknown):Obj=>{if(!v||typeof v!=='object'||Array.isArray(v))throw new CloudError('protocol');return v as Obj;};
function text(v:unknown,max=512){if(typeof v!=='string'||!v.length||v.length>max||/[\x00-\x1f\x7f]/.test(v))throw new CloudError('protocol');return v;}
export interface SuuntoNotificationHint {
 readonly type:'WORKOUT_CREATED'|'ROUTE_CREATED'|'SUUNTO_247_ACTIVITY_CREATED'|'SUUNTO_247_SLEEP_CREATED'|'SUUNTO_247_RECOVERY_CREATED';
 readonly providerUserId:string;readonly metric:'workouts'|'routes'|'activity'|'sleep'|'recovery';
 readonly objectId?:string;readonly legacyWorkoutId?:string;readonly sampleRangeMs?:{readonly first:number;readonly last:number};
 readonly fingerprint:string;readonly signedFreshness:false;readonly hintOnly:true;
 /** Owned, bounded event snapshot for transient diagnostics. Never inject directly as a health record. */
 readonly raw:Json;
}
/** HMAC authenticates the exact bytes; upstream documents no signed event ID/timestamp or deletion event. */
export async function createSuuntoWebhookVerifier(options:{readonly notificationSecret:string;readonly maxBodyBytes?:number}){
 const secret=text(options.notificationSecret,4096),max=options.maxBodyBytes??256*1024;if(!Number.isSafeInteger(max)||max<1||max>1024*1024)throw new CloudError('invalid-input');const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
 return Object.freeze({async verify(input:CloudWebhook):Promise<SuuntoNotificationHint>{
  if(!(input.body instanceof Uint8Array)||input.body.length>max)throw new CloudError('capacity');const body=Uint8Array.from(input.body),headers=new Map<string,string>();for(const[k,v]of Object.entries(input.headers)){const name=k.toLowerCase();if(headers.has(name))throw new CloudError('unauthorized');headers.set(name,v);}
  const signature=headers.get('x-hmac-sha256-signature');if(!signature||!/^[0-9a-fA-F]{64}$/.test(signature)||!await crypto.subtle.verify('HMAC',key,Uint8Array.from(signature.match(/../g)!,h=>parseInt(h,16)),body))throw new CloudError('unauthorized');
  let raw:Json;const type=headers.get('content-type')?.split(';')[0].trim().toLowerCase();try{const s=decoder.decode(body);if(type==='application/x-www-form-urlencoded'){const q=new URLSearchParams(s);if([...q.keys()].length!==2||q.getAll('workoutid').length!==1||q.getAll('username').length!==1)throw new CloudError('protocol');raw={type:'WORKOUT_CREATED',username:q.get('username')!,workout:{workoutKey:q.get('workoutid')!}};}else if(type==='application/json')raw=JSON.parse(s);else throw new CloudError('protocol');}catch{throw new CloudError('protocol');}
  let nodes=0;const walk=(v:Json,depth=0)=>{if(++nodes>65536||depth>32)throw new CloudError('capacity');if(v&&typeof v==='object')for(const x of Object.values(v))walk(x,depth+1);};walk(raw);
  const row=object(raw),user=text(row.username,256);if(user.trim()!==user)throw new CloudError('protocol');const event=text(row.type),map:Record<string,SuuntoNotificationHint['metric']>={WORKOUT_CREATED:'workouts',ROUTE_CREATED:'routes',SUUNTO_247_ACTIVITY_CREATED:'activity',SUUNTO_247_SLEEP_CREATED:'sleep',SUUNTO_247_RECOVERY_CREATED:'recovery'};if(!Object.hasOwn(map,event))throw new CloudError('protocol');let objectId:string|undefined,first=Infinity,last=-Infinity;
  let legacyWorkoutId:string|undefined;
  if(event==='WORKOUT_CREATED'){const value=text(object(row.workout).workoutKey,32);if(/^[A-Fa-f0-9]{24}$/.test(value))objectId=value;else if(type==='application/x-www-form-urlencoded'&&/^[1-9][0-9]{0,31}$/.test(value))legacyWorkoutId=value;else throw new CloudError('protocol');}
  else if(event==='ROUTE_CREATED'){objectId=text(object(row.route).id,128);if(!/^[A-Za-z0-9_-]+$/.test(objectId))throw new CloudError('protocol');}
  else {if(!Array.isArray(row.samples)||!row.samples.length||row.samples.length>10000)throw new CloudError('capacity');for(const sample of row.samples){const r=object(sample),stamp=text(r.timestamp,64);if(!/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(stamp)||!Number.isFinite(Date.parse(stamp)))throw new CloudError('protocol');object(r.entryData);const t=Date.parse(stamp);first=Math.min(first,t);last=Math.max(last,t);}}
  return {type:event as SuuntoNotificationHint['type'],providerUserId:user,metric:map[event],...(legacyWorkoutId!==undefined?{legacyWorkoutId}:objectId===undefined?{sampleRangeMs:{first,last}}:{objectId}),fingerprint:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',body)),b=>b.toString(16).padStart(2,'0')).join(''),signedFreshness:false,hintOnly:true,raw};
 }});
}
