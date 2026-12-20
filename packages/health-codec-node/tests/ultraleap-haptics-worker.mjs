import {parentPort,workerData} from 'node:worker_threads';import {runUltraleapHapticsHostProof} from './ultraleap-haptics-proof.mjs';
try{parentPort.postMessage({ok:true,proof:await runUltraleapHapticsHostProof(workerData)});}catch(error){parentPort.postMessage({ok:false,error:String(error)});process.exitCode=1;}
