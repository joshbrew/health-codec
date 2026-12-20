import {proveHonorAccount} from './honor-account-proof.mjs';
console.log(JSON.stringify(await proveHonorAccount(()=>import('health-codec/cloud/honor/account'))));
