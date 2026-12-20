import {NeonError,type NeonJson,type NeonObject} from './models.js';
/** Bounded independent JSON parser. Unsafe integer literals become bigint; duplicate keys fail rather than changing identity/timing silently. */
export function parseNeonJson(source:string):NeonJson {
  if(typeof source!=='string'||source.length>1024*1024)throw new NeonError('capacity');let p=0,nodes=0;
  const bad=():never=>{throw new NeonError('format');},white=()=>{while(/[\x20\t\r\n]/.test(source[p]??'!'))p++;};
  function value(depth:number):NeonJson {white();if(depth>32||++nodes>65536)throw new NeonError('capacity');const c=source[p];
    if(c==='"'){const start=p++;while(p<source.length){const x=source[p++];if(x==='\\'){p++;continue;}if(x==='"'){try{return JSON.parse(source.slice(start,p)) as string;}catch{return bad();}}}return bad();}
    if(c==='['){p++;const out:NeonJson[]=[];white();if(source[p]===']'){p++;return out;}for(;;){out.push(value(depth+1));white();if(source[p]===']'){p++;return out;}if(source[p++]!==',')return bad();}}
    if(c==='{'){p++;const out:Record<string,NeonJson>=Object.create(null);white();if(source[p]==='}'){p++;return out;}for(;;){white();if(source[p]!=='"')return bad();const key=value(depth+1);if(typeof key!=='string'||Object.hasOwn(out,key))return bad();white();if(source[p++]!==':')return bad();out[key]=value(depth+1);white();if(source[p]==='}'){p++;return out;}if(source[p++]!==',')return bad();}}
    for(const [word,v]of [['true',true],['false',false],['null',null]] as const)if(source.startsWith(word,p)){p+=word.length;return v;}
    const match=/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(source.slice(p));if(!match)return bad();const token=match[0];p+=token.length;if(token.length>128)throw new NeonError('capacity');const num=Number(token);if(!Number.isFinite(num))return bad();if(!/[.eE]/.test(token)&&!Number.isSafeInteger(num))return BigInt(token);return num;
  }
  const parsed=value(0);white();if(p!==source.length)return bad();return parsed;
}
/** No toJSON/accessor execution; bigint is written as an exact numeric literal accepted by the vendor API. */
export function stringifyNeonJson(input:unknown):string {let nodes=0,chars=0;const active=new Set<object>();
  const spend=(s:string)=>{chars+=s.length;if(chars>1024*1024)throw new NeonError('capacity');return s;};
  function write(v:unknown,depth:number):string {if(++nodes>65536||depth>32)throw new NeonError('capacity');if(v===null)return 'null';if(typeof v==='string')return spend(JSON.stringify(v));if(typeof v==='boolean')return String(v);if(typeof v==='number'){if(!Number.isFinite(v)||Number.isInteger(v)&&!Number.isSafeInteger(v))throw new NeonError('input');return spend(Object.is(v,-0)?'-0':JSON.stringify(v));}if(typeof v==='bigint'){const s=String(v);if(s.length>128)throw new NeonError('capacity');return spend(s);}if(!v||typeof v!=='object'||active.has(v)||!Array.isArray(v)&&![null,Object.prototype].includes(Object.getPrototypeOf(v)))throw new NeonError('input');active.add(v);
    try {if(Array.isArray(v)){const parts:string[]=[];for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d||!('value'in d))throw new NeonError('input');parts.push(write(d.value,depth+1));}return '['+parts.join(',')+']';}const parts:string[]=[];for(const k of Object.keys(v)){const d=Object.getOwnPropertyDescriptor(v,k);if(!d||!('value'in d))throw new NeonError('input');if(d.value===undefined)continue;parts.push(spend(JSON.stringify(k))+':'+write(d.value,depth+1));}return '{'+parts.join(',')+'}';}finally{active.delete(v);}
  }const result=write(input,0);if(new TextEncoder().encode(result).byteLength>1024*1024)throw new NeonError('capacity');return result;
}
export function neonObject(value:unknown):asserts value is NeonObject {if(!value||typeof value!=='object'||Array.isArray(value)||value instanceof Uint8Array)throw new NeonError('format');}
