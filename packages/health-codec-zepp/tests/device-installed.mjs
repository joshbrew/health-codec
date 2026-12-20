import { proveZeppSnapshot } from './device-proof.mjs';
console.log(JSON.stringify(await proveZeppSnapshot(() => import('health-codec-zepp/device'), () => import('health-codec/api'))));
