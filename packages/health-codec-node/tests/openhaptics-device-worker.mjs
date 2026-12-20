import {parentPort,workerData} from 'node:worker_threads';
import {runOpenHapticsDeviceProof} from './openhaptics-device-proof.mjs';
try{parentPort.postMessage({ok:true,result:await runOpenHapticsDeviceProof(workerData)});}catch(error){parentPort.postMessage({ok:false,error:error?.message});process.exitCode=1;}
