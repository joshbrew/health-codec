import {pullDevice} from 'health-codec/api/pull';
export function createDevices(context){const url=new URL(import.meta.url),forced=url.searchParams.get('forced')==='true',ids=url.searchParams.has('filtered')&&context.subject==='limited'?['right']:['left','right'];
 return Object.fromEntries(ids.map(id=>[id,{setup:{},device:pullDevice({id,transport:'native',connect(){let closed=false;return{get closed(){return closed;},async read(){return{id};},async close(){closed=true;return{forced:id==='right'&&forced};}};},routes:{activity:{read:c=>c.read(),select:r=>r}}})}]));
}
