import{writeFile}from'node:fs/promises';
import{runInstalledPackageProof}from'../../health-codec-node/scripts/installed-package-proof.mjs';
import{startHaplyMonitorPeer}from'../tests/haply-monitor-peer.mjs';
import{Worker}from'node:worker_threads';
// The real peer runs on a separate thread while the existing offline-install helper blocks on npm/tsc/proof.
import{isMainThread,parentPort}from'node:worker_threads';
if(!isMainThread){const peer=await startHaplyMonitorPeer();parentPort.postMessage(peer.config);parentPort.once('message',async()=>{await peer.close();parentPort.close();});}
else{
 const worker=new Worker(new URL(import.meta.url));const config=await new Promise((resolve,reject)=>{worker.once('message',resolve);worker.once('error',reject);});
 try{
  const result=await runInstalledPackageProof({name:'haply-monitor',packages:['health-codec'],typecheck:true,testRoot:new URL('../tests/',import.meta.url),proofArgs:[JSON.stringify(config)],files:[['haply-monitor-installed.mjs','proof.mjs'],['haply-monitor-proof.mjs','flow.mjs'],['haply-monitor-types.ts','consumer.ts']]});
  if(process.env.HEALTH_CODEC_HAPLY_MONITOR_INSTALLED_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_HAPLY_MONITOR_INSTALLED_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
 }finally{worker.postMessage('close');await new Promise(resolve=>{worker.once('exit',resolve);setTimeout(()=>{void worker.terminate();},3000).unref();});}
}
