import {parentPort,workerData} from 'node:worker_threads';
import {runForceDimensionDeviceProof} from './force-dimension-device-proof.mjs';
try{parentPort.postMessage({ok:true,result:await runForceDimensionDeviceProof(workerData)});}catch(error){parentPort.postMessage({ok:false,error:error.message});process.exitCode=1;}
