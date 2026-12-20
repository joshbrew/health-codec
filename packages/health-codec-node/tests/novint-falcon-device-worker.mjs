import {parentPort,workerData} from 'node:worker_threads';import {runNovintFalconDeviceProof} from './novint-falcon-device-proof.mjs';
try{parentPort.postMessage({ok:true,result:await runNovintFalconDeviceProof(workerData)});}catch(error){parentPort.postMessage({ok:false,error:String(error)});process.exitCode=1;}
