import {proveHonor} from './honor-proof.mjs';
console.log(JSON.stringify(await proveHonor(()=>import('health-codec/cloud/honor'),()=>import('health-codec/api'))));
