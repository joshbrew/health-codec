import {encodeHealthWire,decodeHealthWire} from 'health-codec/rpc/wire';
const parameter='health-codec-resources',limits={maxBytes:65536,maxNodes:1024,maxDepth:8};
const identity=v=>typeof v==='string'&&v.length>0&&v.length<=256&&!/[\x00-\x1f\x7f]/.test(v)&&Buffer.from(v).toString('utf8')===v;
function snapshot(value){
 if(!value||typeof value!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw new TypeError('Invalid required server resources');
 const keys=Reflect.ownKeys(value);if(!keys.length||keys.length>128)throw new TypeError('Invalid required server resources');const result=Object.create(null);
 for(const key of keys){const d=Object.getOwnPropertyDescriptor(value,key);if(!identity(key)||!d.enumerable||!('value'in d)||!identity(d.value))throw new TypeError('Invalid required server resources');result[key]=d.value;}
 return Object.freeze(result);
}
/** Trusted module metadata,never remote request input. Only canonical health-wire;
 * the registry also verifies that these requirements match its pinned config. */
export function withRequiredHealthResources(moduleUrl,resources){
 const url=new URL(moduleUrl);if(url.protocol!=='file:')throw new TypeError('Use a trusted local registry');
 url.searchParams.set(parameter,new TextDecoder().decode(encodeHealthWire(snapshot(resources),limits)));return url;
}
export function requiredHealthResources(moduleUrl){
 const url=new URL(moduleUrl),values=url.searchParams.getAll(parameter);if(!values.length)return null;
 if(values.length!==1||values[0].length>65536)throw new TypeError('Invalid required server resources');
 try{return snapshot(decodeHealthWire(values[0],limits));}catch{throw new TypeError('Invalid required server resources');}
}
/** Merge before freezing the service's private map. Missing entries are supplied;
 * conflicting aliases fail synchronously before any worker or native setup. */
export function applyRequiredHealthResources(moduleUrl,resourceKeys){
 const required=requiredHealthResources(moduleUrl);if(!required)return;
 for(const [id,key] of Object.entries(required)){
  if(Object.hasOwn(resourceKeys,id)&&resourceKeys[id]!==key)throw new TypeError('Conflicting required server resource');
  resourceKeys[id]=key;
 }
}
