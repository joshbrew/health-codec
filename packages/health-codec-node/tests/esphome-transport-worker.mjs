import {parentPort,workerData} from 'node:worker_threads';import {proveEsphomeTransport} from './esphome-transport-proof.mjs';
try{parentPort.postMessage({result:await proveEsphomeTransport(()=>import('../src/esphome.mjs'),workerData)});}catch(e){parentPort.postMessage({error:String(e?.stack??e)});}
