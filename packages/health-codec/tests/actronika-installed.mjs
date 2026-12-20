import { Worker,isMainThread,parentPort } from 'node:worker_threads';
import {runActronikaProof} from './actronika-proof.mjs';
import {runActronikaDeviceProof} from './actronika-device-proof.mjs';
import {runActronikaEffectsProof} from './actronika-effects-proof.mjs';
const flow=async()=>({...await runActronikaProof(),...await runActronikaDeviceProof(),...await runActronikaEffectsProof()});
if(!isMainThread)parentPort.postMessage(await flow());
else {
 const direct=await flow();
 const worker=await new Promise((resolve,reject)=>{const w=new Worker(new URL(import.meta.url));w.once('message',resolve);w.once('error',reject);w.once('exit',code=>{if(code)reject(Error('Actronika worker exit'));});});
 console.log(JSON.stringify({...direct,moduleWorker:worker.recordShapes===7}));
}
