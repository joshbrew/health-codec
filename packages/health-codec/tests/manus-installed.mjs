import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {runProof} from './flow.mjs';
import {runDeviceProof} from './device-flow.mjs';
import {runCommandsProof} from './command-flow.mjs';
const device=async()=>({...await runDeviceProof({entry:'health-codec/local/manus',apiEntry:'health-codec/api',fixture:'./fixtures/manus-device.mjs'}),...await runCommandsProof({entry:'health-codec/local/manus',apiEntry:'health-codec/api',fixture:'./fixtures/manus-commands.mjs'})});
if(isMainThread){
 const direct={...await runProof({entry:'health-codec/local/manus',fixture:'./fixture.mjs'}),...await device()},worker=new Worker(new URL(import.meta.url));
 const threaded=await new Promise((r,j)=>{worker.once('message',r);worker.once('error',j);worker.once('exit',code=>{if(code!==0)j(Error('Worker failed'));});});await worker.terminate();
 console.log(JSON.stringify({...direct,moduleWorker:threaded.namedDataWorkflow&&threaded.commonDataWorkflow&&threaded.commonCommandsWorkflow,onlyCorePackage:true}));
}else parentPort.postMessage({...await runProof({entry:'health-codec/local/manus',fixture:'./fixture.mjs'}),...await device()});
