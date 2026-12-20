import {parentPort,workerData} from 'node:worker_threads';
import {runUltraleapHapticsDeviceProof} from './ultraleap-haptics-device-proof.mjs';
try{parentPort.postMessage({ok:true,proof:await runUltraleapHapticsDeviceProof(workerData)});}catch(error){parentPort.postMessage({ok:false,error:String(error)});process.exitCode=1;}
