import{parentPort,workerData,threadId}from'node:worker_threads';import{decodeSensoMessage}from'health-codec/local/senso';
const{options:o,runId,faultMode}=workerData;let sent=false;
const terminal=()=>{parentPort.postMessage({runId,type:'terminal',reason:'transport',socketClosed:true,forced:false,output:{enabled:true,closed:true,uncertain:true},stats:{workerThreadId:threadId,closing:true,verified:true}});parentPort.close();};
parentPort.postMessage({runId,type:'ready',endpoint:{remote:o.remote,local:{address:'127.0.0.1',port:12345}},observed:{...o.selection}});
parentPort.on('message',m=>{
 if(m.method==='close'){terminal();return;}
 if(m.method!=='read')return;if(faultMode==='startup'){terminal();return;}if(sent)return;sent=true;
 const pose={src:o.selection.mac,type:'position',name:'synthetic',data:{type:o.selection.hand,palm:{pos:[0,0,0],quat:[1,0,0,0]},fingers:Array.from({length:5},()=>({ang:[0,0]}))}};
 const frame=decodeSensoMessage(JSON.stringify(pose),{protocol:'driver'});parentPort.postMessage({runId,type:'reply',id:m.id,value:{sequence:1,scope:'device',frame,receivedTimeMs:Date.now(),decodedMonotonicNs:process.hrtime.bigint()}},[frame.raw.bytes.buffer]);
});
