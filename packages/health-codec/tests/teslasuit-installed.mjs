import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {runTeslasuitProof} from './teslasuit-proof.mjs';
import {runTeslasuitDeviceProof} from './teslasuit-device-proof.mjs';
const flow=async()=>({...await runTeslasuitProof(),...await runTeslasuitDeviceProof()});
if(!isMainThread)parentPort.postMessage(await flow());
else{
 const direct=await flow();
 const worker=await new Promise((resolve,reject)=>{const w=new Worker(new URL(import.meta.url));w.once('message',resolve);w.once('error',reject);w.once('exit',code=>{if(code)reject(Error('Teslasuit worker exit'));});});
 if(worker.nativeDeclarations!==138||!worker.exactUint64||!worker.commonSelectedHost)throw Error('Worker contract mismatch');
 console.log(JSON.stringify({...direct,moduleWorker:true}));
}
