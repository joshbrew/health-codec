import { proveXiaomi } from './xiaomi-proof.mjs';
console.log(JSON.stringify(await proveXiaomi(() => import('health-codec/local/xiaomi'), () => import('health-codec/api'))));
