import{writeFile}from'node:fs/promises';import{Worker,isMainThread,parentPort}from'node:worker_threads';
import{runInstalledPackageProof}from'./installed-package-proof.mjs';
import{startHaplyMonitorPeer}from'../../health-codec/tests/haply-monitor-peer.mjs';import{serverConfig}from'../tests/haply-server-proof.mjs';
if(!isMainThread){const peer=await startHaplyMonitorPeer();parentPort.postMessage(serverConfig(peer));parentPort.once('message',async()=>{await peer.close();parentPort.close();});}
else{
 const worker=new Worker(new URL(import.meta.url)),config=await new Promise((resolve,reject)=>{worker.once('message',resolve);worker.once('error',reject);});
 try{const result=await runInstalledPackageProof({name:'haply-server',packages:['health-codec','health-codec-node'],typecheck:true,proofArgs:[JSON.stringify(config)],files:[['haply-server-installed.mjs','proof.mjs'],['haply-server-proof.mjs','flow.mjs'],['haply-server-types.ts','consumer.ts']]});
  if(process.env.HEALTH_CODEC_HAPLY_SERVER_INSTALLED_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_HAPLY_SERVER_INSTALLED_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
 }finally{const exit=new Promise(resolve=>worker.once('exit',resolve));worker.postMessage('close');const timer=setTimeout(()=>{void worker.terminate();},3000);timer.unref();await exit;clearTimeout(timer);}
}
