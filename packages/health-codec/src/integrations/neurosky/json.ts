import {ThinkGearError,type ThinkGearJson,type ThinkGearConnectorMessage,type ThinkGearJsonFrame} from './models.js';
import {thinkGearBytes,thinkGearInteger} from './codec.js';
/** Safe finite native JSON,with depth/node caps and no accessors/prototype keys. No example is evaluated as JavaScript. */
export function validateThinkGearJson(value:unknown):asserts value is ThinkGearJson {
  let nodes=0;const seen=new Set<object>();
  const visit=(v:unknown,depth:number)=>{if(++nodes>65536||depth>24)throw new ThinkGearError('capacity');if(v===null||typeof v==='boolean'||typeof v==='string')return;if(typeof v==='number'){if(!Number.isFinite(v)||Number.isInteger(v)&&!Number.isSafeInteger(v))throw new ThinkGearError('format');return;}if(!v||typeof v!=='object'||seen.has(v))throw new ThinkGearError('format');seen.add(v);const descriptors=Object.getOwnPropertyDescriptors(v);
    if(Array.isArray(v)){if(v.length>16384)throw new ThinkGearError('capacity');for(let i=0;i<v.length;i++){const d=descriptors[String(i)];if(!d||!('value'in d))throw new ThinkGearError('format');visit(d.value,depth+1);}}
    else{if(Object.getPrototypeOf(v)!==Object.prototype&&Object.getPrototypeOf(v)!==null||Object.keys(descriptors).length>4096)throw new ThinkGearError('format');for(const [key,d]of Object.entries(descriptors)){if(['__proto__','constructor','prototype'].includes(key)||!('value'in d))throw new ThinkGearError('format');if(d.value!==undefined)visit(d.value,depth+1);}}seen.delete(v);
  };visit(value,0);
}
/** Sparse native messages remain sparse. No carry-forward state or null-to-zero sensor conversion. */
export function decodeThinkGearJson(text:string):ThinkGearConnectorMessage {
  let value:unknown;try{value=JSON.parse(text);}catch{throw new ThinkGearError('format');}
  return validateThinkGearMessage(value);
}
/** Validate expected telemetry fields on parsed native messages/history rows,retaining all native extensions. */
export function validateThinkGearMessage(value:unknown):ThinkGearConnectorMessage {
  validateThinkGearJson(value);if(!value||typeof value!=='object'||Array.isArray(value))throw new ThinkGearError('format');
  const native=value as ThinkGearConnectorMessage,numeric=(v:unknown)=>{if(typeof v!=='number'||!Number.isFinite(v))throw new ThinkGearError('format');},object=(v:unknown)=>{if(!v||typeof v!=='object'||Array.isArray(v))throw new ThinkGearError('format');};
  for(const key of ['rawEeg','poorSignalLevel','blinkStrength','mentalEffort','familiarity','timeStamp','sessionId'] as const)if(native[key]!==undefined)numeric(native[key]);
  for(const key of ['rawEegMulti','eegPower','eSense'] as const)if(native[key]!==undefined){object(native[key]);const fields=key==='rawEegMulti'?['ch1','ch2','ch3','ch4','ch5','ch6','ch7','ch8']:key==='eSense'?['attention','meditation']:['delta','theta','lowAlpha','highAlpha','lowBeta','highBeta','lowGamma','highGamma'];for(const field of fields)if(native[key]![field]!==undefined)numeric(native[key]![field]);}
  if(native.isAuthorized!==undefined&&typeof native.isAuthorized!=='boolean'||native.status!==undefined&&typeof native.status!=='string'||native.filePath!==undefined&&typeof native.filePath!=='string')throw new ThinkGearError('format');
  const id=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0,user=(v:unknown)=>{object(v);const u=v as Record<string,unknown>;if(typeof u.userName!=='string'||!id(u.userId))throw new ThinkGearError('format');};
  if(native.availableSessionIds!==undefined&&native.availableSessionIds!==null){if(!Array.isArray(native.availableSessionIds))throw new ThinkGearError('format');for(const row of native.availableSessionIds){object(row);if(!id(row.sessionId))throw new ThinkGearError('format');numeric(row.timeStamp);}}
  if(native.appNames!==undefined&&native.appNames!==null&&(!Array.isArray(native.appNames)||native.appNames.some(s=>typeof s!=='string')))throw new ThinkGearError('format');
  if(native.users!==undefined){if(!Array.isArray(native.users))throw new ThinkGearError('format');for(const row of native.users)user(row);}
  for(const key of ['setUserSuccess','deleteUserSuccess'] as const)if(native[key]!==undefined)user(native[key]);
  if(native.data!==undefined){if(!Array.isArray(native.data))throw new ThinkGearError('format');for(const row of native.data)validateThinkGearMessage(row);}
  return native;
}
/** CR-delimited UTF-8 JSON frames,with a reusable bounded line buffer and exact text/bytes. CRLF/empty delimiters tolerated; binary socket framing is not guessed. */
export function createThinkGearJsonDecoder(options:{readonly maxMessageBytes?:number}={}){
  const max=thinkGearInteger(options.maxMessageBytes??65536,256,16777216);let scratch=new Uint8Array(Math.min(1024,max)),used=0,frames=0,framingWhitespaceBytes=0;const utf8=new TextDecoder('utf-8',{fatal:true});
  return Object.freeze({stats:()=>({pendingBytes:used,frames,framingWhitespaceBytes}),
    feed(input:Uint8Array,onFrame:(frame:ThinkGearJsonFrame)=>boolean|void){thinkGearBytes(input);for(let i=0;i<input.length;i++){const byte=input[i];if(!used&&(byte===13||byte===10)){framingWhitespaceBytes++;continue;}if(byte===13){const raw=new Uint8Array(used+1);raw.set(scratch.subarray(0,used));raw[used]=13;let text:string;try{text=utf8.decode(scratch.subarray(0,used));}catch{throw new ThinkGearError('format');}used=0;const native=decodeThinkGearJson(text);frames++;if(onFrame({native,text,raw})===false)return i+1;continue;}
        if(used>=max)throw new ThinkGearError('capacity');if(used===scratch.length){const next=new Uint8Array(Math.min(max,scratch.length*2));next.set(scratch);scratch=next;}scratch[used++]=byte;
      }return input.length;
    },
  });
}
