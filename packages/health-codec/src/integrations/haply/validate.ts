import {fail} from './input.js';
import type {HaplySchema} from './schema-types.js';
/** Structural alternatives intentionally do not infer hardware subtype from overlapping optional fields. */
export function validate(value:unknown,schema:HaplySchema,table:Readonly<Record<string,HaplySchema>>,maxSteps:number,strict=false):void {
  let steps=0;
  const charge=()=>{if(++steps>maxSteps)fail('capacity');};
  function known(s:HaplySchema):{keys:Set<string>;open:boolean}{
    charge();if(s.ref)return known(table[s.ref]??fail('unsupported'));
    const keys=new Set(Object.keys(s.properties??{}));let open=!!s.additionalProperties;
    for(const part of s.allOf??[]){const r=known(part);for(const k of r.keys)keys.add(k);open||=r.open;}
    return {keys,open};
  }
  function matches(v:unknown,s:HaplySchema,ignoreExtras=false):boolean{
    charge();if(s.ref)return matches(v,table[s.ref]??fail('unsupported'),ignoreExtras);
    if(s.enum&&!s.enum.includes(v))return false;
    if(s.oneOf||s.anyOf)if(!(s.oneOf??s.anyOf)!.some(part=>matches(v,part,ignoreExtras)))return false;
    if(s.allOf){if(!s.allOf.every(part=>matches(v,part,true)))return false;
      if(strict&&!ignoreExtras&&v&&typeof v==='object'&&!Array.isArray(v)){const r=known(s);if(!r.open&&Object.keys(v).some(k=>!r.keys.has(k)))return false;}}
    if(s.type==='number'||s.type==='integer'){
      if(typeof v!=='number'||!Number.isFinite(v)||s.type==='integer'&&!Number.isSafeInteger(v))return false;
      if(s.format==='uint32'&&(!Number.isInteger(v)||v<0||v>4294967295))return false;
      if(s.minimum!==undefined&&(v<s.minimum||s.exclusiveMinimum===true&&v===s.minimum))return false;
      if(s.maximum!==undefined&&(v>s.maximum||s.exclusiveMaximum===true&&v===s.maximum))return false;
      if(typeof s.exclusiveMinimum==='number'&&v<=s.exclusiveMinimum||typeof s.exclusiveMaximum==='number'&&v>=s.exclusiveMaximum)return false;
    }else if(s.type==='string'){if(typeof v!=='string')return false;}
    else if(s.type==='boolean'){if(typeof v!=='boolean')return false;}
    else if(s.type==='array'){
      if(!Array.isArray(v)||s.minItems!==undefined&&v.length<s.minItems||s.maxItems!==undefined&&v.length>s.maxItems)return false;
      if(s.items&&!v.every(item=>matches(item,s.items!)))return false;
    }else if(s.type==='object'||s.properties){
      if(v===null||typeof v!=='object'||Array.isArray(v))return false;const object=v as Record<string,unknown>;
      for(const key of s.required??[])if(!Object.hasOwn(object,key))return false;
      for(const[key,x]of Object.entries(object)){
        charge();const property=s.properties?.[key];
        if(property){if(!matches(x,property))return false;}
        else if(typeof s.additionalProperties==='object'){if(!matches(x,s.additionalProperties))return false;}
        else if(s.additionalProperties===false||strict&&!ignoreExtras&&!s.additionalProperties)return false;
      }
    }
    return true;
  }
  if(!matches(value,schema))fail('format');
}
