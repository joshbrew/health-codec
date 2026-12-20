import { proveXiaomiHeartRate } from './xiaomi-heart-rate-proof.mjs';
import { wearDevice } from 'health-codec/local/wear/device';
import { createWearClient } from 'health-codec/local/wear';
let calls = 0;
const client = createWearClient({ nodes: async () => { calls++;return { nodes: [] }; }, exchange: async () => { calls++;throw Error('No implicit native access'); } });
const definition = wearDevice(client, { accelerometer: ['android.accelerometer'] });
if (calls || typeof definition.getAccelerometer !== 'function') throw Error('Wear construction must remain inert');
console.log(JSON.stringify({ ...await proveXiaomiHeartRate(() => import('health-codec/local/xiaomi/heart-rate'), () => import('health-codec/api')), isolatedWearEntry: true, wearConstructionInert: true }));
