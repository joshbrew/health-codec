import {httpSchemas} from './http-schema.js';
import {httpOperations} from './http-operations.js';
import {validate} from './validate.js';
import {fail,limits,object,ownJson,readMessage,stringify} from './input.js';
import type {HaplyDecodeOptions,HaplyHttpOperation,HaplyHttpRequests,HaplyPreparedHttpRequest,HaplyHttpReply} from './types.js';

const operation=(id:unknown)=>typeof id==='string'&&Object.hasOwn(httpOperations,id)?httpOperations[id]:fail('unsupported');
/** Native method/path metadata,including vendor compatibility routes. Does not acquire or configure devices. */
export {haplyHttpOperations} from './http-operation-info.js';

/** Prepare the published native-default request format without calling fetch.
 * Parameters remain explicit;no current-session/device/wildcard defaults are invented.
 * Settings paths preserve their native slash hierarchy;other path parameters are one encoded component.
 */
export function prepareHaplyHttpRequest<const O extends HaplyHttpOperation>(id:O,input:HaplyHttpRequests[O],options:HaplyDecodeOptions={}):HaplyPreparedHttpRequest<O>{
  const spec=operation(id),o=limits(options),value=ownJson(input,o);validate(value,spec.input,httpSchemas,o.maxValidationSteps,true);
  const request=object(value),path=spec.path.replace(/\{([^}]+)\}/g,(_,key:string)=>{
    const value=object(request.path)[key];if(typeof value!=='string'&&!(typeof value==='number'&&Number.isSafeInteger(value)))return fail('input');
    const part=String(value);if(!part||/[\x00-\x1f\x7f]/.test(part))return fail('input');
    const segments=key==='setting_key'?part.split('/'):[part];
    if(segments.some(s=>s===''||s==='.'||s==='..'))return fail('input');return segments.map(encodeURIComponent).join('/');
  });
  const query=new URLSearchParams();if(request.query)for(const[k,v]of Object.entries(object(request.query)))query.set(k,String(v));
  const body=Object.hasOwn(request,'body')?stringify(request.body as Parameters<typeof stringify>[0],o):undefined;
  const suffix=query.size?'?'+query.toString():'';if(new TextEncoder().encode(path+suffix).byteLength>o.maxBytes)fail('capacity');
  return Object.freeze({operation:id,method:spec.method,path:path+suffix,...(body===undefined?{}:{body}),mutates:spec.mutates,deprecated:spec.deprecated});
}

/** Decode the published native-default HTTP shape. Does not wrap/unwrap source data.
 * Explicit ?format=plain/json overrides are outside this selected decoder contract.
 * HTTP success does not imply packet.ok,actuation,device ownership or physical stop.
 */
export function decodeHaplyHttpResponse<const O extends HaplyHttpOperation>(id:O,status:number,input:string|Uint8Array,options:HaplyDecodeOptions={}):HaplyHttpReply<O>{
  const spec=operation(id),o=limits(options);if(!Number.isInteger(status)||status<100||status>599)fail('input');
  const raw=readMessage(input,o),packet=raw.packet;
  if(status>=400){const error=object(packet);if(error.ok!==false||typeof error.error!=='string')fail('format');
    return Object.freeze({operation:id,status,kind:'http-error',packet,raw}) as unknown as HaplyHttpReply<O>;}
  const schema=spec.responses[String(status)];if(!schema||status<200||status>=300)fail('unsupported');validate(packet,schema,httpSchemas,o.maxValidationSteps);
  return Object.freeze({operation:id,status,kind:'success',packet,raw}) as unknown as HaplyHttpReply<O>;
}
