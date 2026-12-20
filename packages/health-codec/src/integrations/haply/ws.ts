import {wsSchemas} from './ws-schema.js';
import {validate} from './validate.js';
import {fail,fields,identifier,limits,object,ownJson,readMessage,stringify} from './input.js';
import type {HaplyDecodeOptions,HaplyFrameKind,HaplyFrame,HaplyEvent,HaplyProbeSelection,HaplyWsClientCommandPayload} from './types.js';

const groups=['inverse3','verse_grip','wireless_verse_grip','custom_verse_grip'] as const;
function entries(packet:Record<string,unknown>,inventory:boolean,command=false){
  for(const family of groups){
    const rows=packet[family];if(rows===undefined)continue;if(!Array.isArray(rows))return fail('format');const ids=new Set<string>();
    for(const row of rows){const r=object(row),id=identifier(r.device_id);if(ids.has(id))fail('format');ids.add(id);
      if(!command){object(r.state);object(r.status);if(inventory)object(r.config);}
    }
  }
}
/** Decode one complete 3.5 frame. Explicit role avoids guessing inventory from an optional config field.
 * Native coordinates,unresolved joint-angle units,unknown fields and raw bytes remain unchanged.
 * A state response is not evidence of command acceptance or physical force/stop.
 */
export function decodeHaplyFrame<const K extends HaplyFrameKind>(input:string|Uint8Array,options:HaplyDecodeOptions & {readonly kind:K}):HaplyFrame<K>{
  const {kind,...rest}=fields(options,['kind','maxBytes','maxValues','maxDepth','maxValidationSteps']);if(kind!=='inventory'&&kind!=='update')return fail('input');
  const o=limits(rest),raw=readMessage(input,o),packet=object(raw.packet);
  validate(packet,wsSchemas[kind==='inventory'?'InitialInventoryPayload':'StateUpdatePayload'],wsSchemas,o.maxValidationSteps);
  if(!Number.isSafeInteger(packet.session_id)||(packet.session_id as number)<0||(packet.session_id as number)>4294967295)fail('format');
  entries(packet,kind==='inventory');return Object.freeze({kind,packet,raw}) as unknown as HaplyFrame<K>;
}
/** Read-only service-wide event envelope;future names/categories/levels and all native data survive. */
export function decodeHaplyEvent(input:string|Uint8Array,options:HaplyDecodeOptions={}):HaplyEvent{
  const o=limits(options),raw=readMessage(input,o),p=object(raw.packet);
  identifier(p.name);identifier(p.category);identifier(p.level);if(typeof p.message!=='string')fail('format');object(p.data);
  return Object.freeze({packet:p,raw}) as unknown as HaplyEvent;
}
/** Build a monitoring-only 3.5 trigger for an exact device. No discovery,force,configuration or I/O. */
export function haplyProbe(selection:HaplyProbeSelection):HaplyWsClientCommandPayload {
  const s=fields(selection,['family','deviceId']);if(!['inverse3','verse_grip','wireless_verse_grip'].includes(s.family as string))fail('input');
  const id=identifier(s.deviceId);if(/[?*]/.test(id))fail('input');
  const commands=Object.freeze({[s.family==='inverse3'?'probe_position':'probe_orientation']:Object.freeze({})});
  return Object.freeze({[s.family as string]:Object.freeze([Object.freeze({device_id:id,commands})])});
}
/** Pure native command encoder. Known keys are strict to catch service-silenced typos.
 * Does not infer force limits,modes,units,servo cadence,ownership,expiry or stop acknowledgement.
 * The caller's authorized executor owns those policies. No command is sent here.
 */
export function encodeHaplyCommand(input:HaplyWsClientCommandPayload,options:HaplyDecodeOptions={}):Uint8Array{
  const o=limits(options),value=ownJson(input,o),packet=object(value);
  validate(packet,wsSchemas.ClientCommandPayload,wsSchemas,o.maxValidationSteps,true);entries(packet,false,true);
  return new TextEncoder().encode(stringify(value,o));
}
