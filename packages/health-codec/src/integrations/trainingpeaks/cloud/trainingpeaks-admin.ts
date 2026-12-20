import type { CloudTypedClient } from '../../../cloud/types.js';
import { CloudError } from '../../../cloud/helpers.js';
import type { CloudContext, Json } from '../../../cloud/types.js';
/** Native upload-processing status. IDs can be lossless decimal strings; StrengthWorkoutIds is documented by V4 only.
 * @see https://github.com/TrainingPeaks/PartnersAPI/wiki/V4-File-Upload
 * @see https://github.com/TrainingPeaks/PartnersAPI/wiki/File-Upload-Asynchronous
 */
export interface TrainingPeaksFileStatus {
 readonly [field:string]:unknown;
 readonly Completed?:boolean;
 readonly Status?:string;
 readonly WorkoutIds?:readonly (number|`${bigint}`)[];
 readonly StrengthWorkoutIds?:readonly (number|`${bigint}`)[];
}
/** Expected subscription after the client removes WebhookUrl/credential fields. CreatedOn retains its upstream offset-qualified instant.
 * @see https://github.com/TrainingPeaks/PartnersAPI/wiki/Webhook-Create-Subscription
 */
export interface TrainingPeaksSubscriptionResult {
 readonly [field:string]:unknown;
 readonly Id?:string;
 readonly AthleteId?:number|`${bigint}`;
 readonly EventType?:'workout-created'|'workout-updated'|'workout-deleted'|(string & {});
 readonly Active?:boolean;
 readonly CreatedBy?:number|`${bigint}`;
 readonly CreatedOn?:string;
}
function text(v:unknown,max=16384){if(typeof v!=='string'||!v.length||v.length>max||/[\x00-\x1f\x7f]/.test(v))throw new CloudError('invalid-input');return v;}
function id(v:unknown){const s=text(v,10);if(!/^[1-9][0-9]{0,9}$/.test(s)||BigInt(s)>2147483647n)throw new CloudError('invalid-input');return s;}
function uuid(v:unknown){const s=text(v,36);if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(s))throw new CloudError('invalid-input');return s;}
function tracking(v:unknown){const s=text(v,128);if(!/^[A-Za-z0-9_-]+$/.test(s))throw new CloudError('invalid-input');return s;}
function root(env:unknown){if(env!=='sandbox'&&env!=='production')throw new CloudError('invalid-input');return env==='production'?'https://api.trainingpeaks.com':'https://api.sandbox.trainingpeaks.com';}
function headers(v:string){const s=text(v);if(/\s/.test(s))throw new CloudError('invalid-input');return {authorization:'Bearer '+s,accept:'application/json','user-agent':'health-codec/0.1.0','content-type':'application/json'};}
type EventType='workout-created'|'workout-updated'|'workout-deleted';
function event(v:EventType){if(!['workout-created','workout-updated','workout-deleted'].includes(v))throw new CloudError('invalid-input');return v;}
function endpoint(v:string){let u:URL;try{u=new URL(v);}catch{throw new CloudError('invalid-input');}if(u.protocol!=='https:'||u.username||u.password||u.hash||u.search||u.href.length>2048)throw new CloudError('invalid-input');return u.href;}
function sanitize(v:Json):Json{if(Array.isArray(v))return v.map(sanitize);if(v&&typeof v==='object'){const out:{[k:string]:Json}=Object.create(null);for(const[k,x]of Object.entries(v))if(!['webhookurl','access_token','refresh_token','client_secret','authorization','password'].includes(k.toLowerCase()))out[k]=sanitize(x);return out;}return v;}
/** Separate explicit remote subscription writes. Host must prove the user's role, consent and subscription ownership. */
export function createTrainingPeaksSubscriptionAdmin(options:{readonly request:CloudContext['request'];readonly accessToken:string;readonly environment:'sandbox'|'production';readonly grantedScopes:readonly string[];readonly athleteId:string;readonly authorize:(action:'create'|'update'|'remove',athleteId:string,subscriptionId?:string)=>void|Promise<void>}){
 const origin=root(options.environment),athlete=id(options.athleteId),auth=headers(options.accessToken);if(!options.grantedScopes.includes('webhook:write-subscriptions')||typeof options.request!=='function'||typeof options.authorize!=='function')throw new CloudError('forbidden');
 const send=async(action:'create'|'update'|'remove',subscriptionId?:string,body?:Json)=>{const key=subscriptionId===undefined?undefined:uuid(subscriptionId);await options.authorize(action,athlete,key);return sanitize((await options.request({url:origin+'/v1/webhook/subscriptions'+(key?'/'+key:''),method:action==='create'?'POST':action==='update'?'PUT':'DELETE',headers:auth,...(body?{body:JSON.stringify(body)}:{}),allowEmptyResponse:action==='remove',numericMode:'lossless-integers'})).data);};
 const client=Object.freeze({create:(eventType:EventType,webhookUrl:string)=>send('create',undefined,{AthleteId:Number(athlete),EventType:event(eventType),WebhookUrl:endpoint(webhookUrl)}),update:(subscriptionId:string,input:{readonly eventType:EventType;readonly webhookUrl:string;readonly active:boolean})=>{if(typeof input.active!=='boolean')throw new CloudError('invalid-input');return send('update',subscriptionId,{EventType:event(input.eventType),WebhookUrl:endpoint(input.webhookUrl),Active:input.active});},remove:(subscriptionId:string)=>send('remove',subscriptionId)});
 return client as CloudTypedClient<typeof client,{create:TrainingPeaksSubscriptionResult;update:TrainingPeaksSubscriptionResult}>;
}
/** Reads existing uploads only. file:write is an upstream requirement; no upload method is exposed. */
export function createTrainingPeaksUploadLogClient(options:{readonly request:CloudContext['request'];readonly accessToken:string;readonly environment:'sandbox'|'production';readonly grantedScopes:readonly string[];readonly authorize:(trackingId:string)=>void|Promise<void>}){
 const origin=root(options.environment),auth=headers(options.accessToken);if(!options.grantedScopes.includes('file:write')||typeof options.request!=='function'||typeof options.authorize!=='function')throw new CloudError('forbidden');
 return Object.freeze({async status(trackingId:string,version:3|4=4){const key=tracking(trackingId);if(version!==3&&version!==4)throw new CloudError('invalid-input');await options.authorize(key);return sanitize((await options.request({url:origin+'/v'+version+'/status/'+key,headers:auth,numericMode:'lossless-integers'})).data) as TrainingPeaksFileStatus & Json;}});
}
