import {parentPort,workerData} from 'node:worker_threads';
import {runForceDimensionHostProof} from './force-dimension-proof.mjs';
try{parentPort.postMessage({ok:true,result:await runForceDimensionHostProof(workerData)});}catch(error){parentPort.postMessage({ok:false,error:error.message});process.exitCode=1;}
