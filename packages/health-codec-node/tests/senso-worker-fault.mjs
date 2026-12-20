// Test-only worker replacement. Never selected by production configuration or shipped in a package.
import{parentPort,workerData,threadId}from'node:worker_threads';
const{options:o,runId}=workerData;
parentPort.postMessage({runId,type:'ready',endpoint:{remote:o.remote,local:{address:'127.0.0.1',port:12345}},observed:{...o.selection}});
parentPort.on('message',m=>{
 if(m.method!=='close')return;
 if(o.source.connectionId==='hang')Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0);
 if(o.source.connectionId==='malformed')parentPort.postMessage({runId,type:'terminal',reason:'closed',forced:false,socketClosed:true,stats:{workerThreadId:threadId,closing:false,verified:true}});
 if(o.source.connectionId.startsWith('output-'))parentPort.postMessage({runId,type:'terminal',reason:'closed',forced:false,socketClosed:true,stats:{workerThreadId:threadId,closing:true,verified:true},...(o.source.connectionId==='output-uncertain'?{output:{enabled:true,closed:true,uncertain:true}}:{})});
 parentPort.close();
});
