import {proveCs2500} from './cs2500-proof.mjs';
console.log(JSON.stringify(await proveCs2500(()=>import('health-codec/clinical/sysmex-cs2500'),()=>import('health-codec/api'),()=>import('health-codec/clinical/astm'))));
