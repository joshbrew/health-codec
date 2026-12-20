import {parentPort,workerData,threadId} from 'node:worker_threads';
import {setImmediate as yieldLoop} from 'node:timers/promises';
import {SensoDecoder,decodeSensoMessage,encodeSensoCommand} from 'health-codec/local/senso';
import {openTcpPort} from '../../transports/network/tcp-port.mjs';
import {openSelectedUdpDuplex} from '../../transports/network/udp.mjs';
import {snapshotOptions,fields,query,failure,address,SensoConnectionError} from './options.mjs';
import {driverOutput} from './output.mjs';
const setup=fields(workerData,['options','lifetime','runId']),o=snapshotOptions(setup.options);
if(!(setup.lifetime instanceof SharedArrayBuffer)||setup.lifetime.byteLength!==4||typeof setup.runId!=='string'||setup.runId.length!==36)throw failure('input');
const lifetime=new Int32Array(setup.lifetime),controller=new AbortController(),decoder=o.transport==='tcp'?new SensoDecoder({protocol:o.protocol,maxFrameBytes:o.maxFrameBytes,maxValues:o.maxValues,maxDepth:o.maxDepth,maxChunkBytes:o.maxChunkBytes,maxFramesPerPush:o.maxFramesPerChunk}):undefined;
const counts={receivedPackets:0,selected:0,endpointMetadata:0,foreignDevices:0,unscopedExcluded:0,delivered:0,queries:0,keepalives:0,keepaliveSkipped:0};
const queue=new Array(o.maxQueuedReadings);let head=0,size=0,charged=0,port,socket,endpoint,observed,verified=false,closing,closedReceipt,reading=false,pendingRead,queryBusy=false,parentGone=false,frameTimer,frameStarted,frameRemaining=o.frameTimeoutMs,identityTimer,keepaliveTimer,readTimer;
const stopped=()=>Boolean(closing||Atomics.load(lifetime,0));
const output=driverOutput(o,bytes=>port.write(bytes),code=>{void close(code);});
const post=(m,transfers=[])=>{if(!parentGone)parentPort.postMessage({...m,runId:setup.runId},transfers);};
function snapshot(){return{...counts,queuedReadings:size,queuedWireBytes:charged,workerThreadId:threadId,verified,closing:Boolean(closing),decoder:decoder?.stats()??null,udp:port?.stats?.()??null,tcpReadableBytes:socket?.readableLength??0,endpoint: endpoint??null,output:output.snapshot()};}
function pauseFrame(){if(frameTimer){clearTimeout(frameTimer);frameTimer=undefined;frameRemaining=Math.max(0,frameRemaining-Number(process.hrtime.bigint()-frameStarted)/1e6);}}
function armFrame(){if(frameTimer||!decoder?.stats().bufferedBytes||stopped())return;frameStarted=process.hrtime.bigint();frameTimer=setTimeout(()=>void close('deadline'),frameRemaining);}
function clearQueue(){queue.fill(undefined);head=0;size=0;charged=0;}
function close(reason='closed'){
 if(closing)return closing;pauseFrame();clearTimeout(identityTimer);clearTimeout(keepaliveTimer);clearTimeout(readTimer);pendingRead=undefined;clearQueue();
 closing=Promise.resolve().then(async()=>{
  const outputReceipt=await output.shutdown();controller.abort();
  let receipt;try{receipt=await port?.close();}catch{}
  closedReceipt={reason,socketClosed:receipt?.forced===false,forced:receipt?.forced!==false||outputReceipt.uncertain,output:outputReceipt,stats:snapshot()};
  post({type:'terminal',...closedReceipt});parentPort.close();return closedReceipt;
 });return closing;
}
function deliver(){
 if(!pendingRead||!size||stopped())return;
 const id=pendingRead,item=queue[head];pendingRead=undefined;clearTimeout(readTimer);queue[head]=undefined;head=(head+1)%queue.length;size--;charged-=item.frame.raw.bytes.byteLength;counts.delivered++;
 post({type:'reply',id,value:item},[item.frame.raw.bytes.buffer]);
}
function accept(frame,receivedTimeMs,decodedMonotonicNs){
 if(stopped())return;
 let scope;
 if(frame.kind==='unknown'){
  if(!o.endpointMetadata){counts.unscopedExcluded++;return;}
  scope='endpoint-metadata';counts.endpointMetadata++;
 }else{
  const packet=frame.packet;if(packet.src.toLowerCase()!==o.selection.mac){counts.foreignDevices++;return;}
  const hand=frame.kind==='position'?packet.data.type:frame.kind==='gesture'?packet.data.hand:packet.glove;
  if(hand!==o.selection.hand||o.selection.version!==undefined&&packet.version!==o.selection.version)throw failure('identity');
  scope='device';counts.selected++;
  if(frame.kind==='position')output.observePose(decodedMonotonicNs);
  if(!verified)observed={mac:packet.src,hand,...(packet.version===undefined?{}:{version:packet.version})};
 }
 if(!verified&&scope!=='device')return; // Metadata is not a readiness claim.
 const bytes=frame.raw.bytes.byteLength;if(size>=queue.length||charged+bytes>o.maxQueuedWireBytes)throw failure('capacity');
 const sequence=counts.selected+counts.endpointMetadata;if(!Number.isSafeInteger(sequence))throw failure('capacity');
 queue[(head+size)%queue.length]={sequence,receivedTimeMs,decodedMonotonicNs,scope,frame};size++;charged+=bytes;
 if(!verified){verified=true;clearTimeout(identityTimer);post({type:'ready',endpoint,observed});}deliver();
}
async function pumpTcp(){
 if(reading||stopped()||!port)return;reading=true;let turns=0;
 try{
  while(!stopped()&&(!verified||pendingRead)){
   deliver();if(verified&&!pendingRead)break;
   armFrame();let packet;
   try{packet=await port.read();}catch(error){
    if(stopped())break;
    if(error?.code==='closed'&&socket?.readableEnded){decoder.finish();await close('eof');break;}
    throw error;
   }
   pauseFrame();if(stopped())break;counts.receivedPackets++;
   const before=decoder.stats(),frames=decoder.push(packet.bytes),after=decoder.stats();
   if(after.frames+after.emptyFrames>before.frames+before.emptyFrames)frameRemaining=o.frameTimeoutMs;
   const monotonic=process.hrtime.bigint();for(const frame of frames)accept(frame,packet.receivedTimeMs,monotonic);
   if(++turns%32===0)await yieldLoop();
  }
 }catch(error){await close(error?.code);}finally{pauseFrame();reading=false;}
}
async function pumpUdp(){
 let turns=0;
 try{while(!stopped()){
  const packet=await port.read();if(stopped())break;counts.receivedPackets++;
  const frame=decodeSensoMessage(packet.bytes,{protocol:o.protocol,maxFrameBytes:o.maxFrameBytes,maxValues:o.maxValues,maxDepth:o.maxDepth});accept(frame,packet.receivedTimeMs,process.hrtime.bigint());
  if(++turns%32===0)await yieldLoop();
 }}catch(error){if(!stopped())await close(error?.code);}
}
async function writeQuery(q,keepalive=false){
 if(stopped())throw failure('closed');if(queryBusy)throw failure('busy');queryBusy=true;
 let timer;try{
  const encoded=encodeSensoCommand(q,{protocol:o.protocol,transport:o.transport});
  await Promise.race([port.write(encoded.bytes),new Promise((_,reject)=>{timer=setTimeout(()=>{void close('deadline');reject(failure('deadline'));},o.writeTimeoutMs);})]);
  if(stopped())throw failure('closed');if(keepalive)counts.keepalives++;else counts.queries++;
  return{type:q.type,bytes:encoded.bytes.length,writtenTimeMs:Date.now(),acknowledgement:o.transport==='tcp'?'local-tcp-write-only':'local-udp-send-only'};
 }finally{clearTimeout(timer);queryBusy=false;}
}
function schedulePing(){
 if(!o.keepalive||stopped())return;
 keepaliveTimer=setTimeout(async()=>{
  if(stopped())return;
  try{if(queryBusy)counts.keepaliveSkipped++;else await writeQuery({type:'ping'},true);}catch(error){if(!stopped())void close(error?.code);}
  schedulePing();
 },o.keepalive.intervalMs);
}
parentPort.on('message',message=>{
 if(message?.runId!==setup.runId){void close('transport');return;}
 if(message?.method==='close'){void close(message.reason);return;}
 if(stopped())return;
 try{
  if(!Number.isSafeInteger(message?.id)||message.id<1)throw failure('input');
  if(message.method==='inspect'){post({type:'reply',id:message.id,value:snapshot()});return;}
  if(!verified)throw failure('identity');
  if(message.method==='read'){
   if(pendingRead)throw failure('busy');pendingRead=message.id;readTimer=setTimeout(()=>void close('deadline'),o.readTimeoutMs);deliver();if(o.transport==='tcp')void pumpTcp();
  }else if(message.method==='query'){
   const q=query(message.query,o);if(queryBusy)throw failure('busy');
   void writeQuery(q).then(value=>{if(!stopped())post({type:'reply',id:message.id,value});},error=>{if(!stopped())void close(error?.code);});
  }else if(message.method==='vibrate'||message.method==='stopVibration'){
   if(o.protocol!=='driver'||!o.output)throw failure('unsupported');
   const operation=message.method==='vibrate'?output.start(message.query):output.stop();
   void operation.then(value=>{if(!stopped())post({type:'reply',id:message.id,value});},error=>{if(!stopped())post({type:'reply',id:message.id,code:failure(error?.code).code});if(output.snapshot().uncertain)void close(error?.code);});
  }else throw failure('input');
 }catch(error){post({type:'reply',id:message.id,code:failure(error?.code).code});}
});
parentPort.once('close',()=>{parentGone=true;void close('closed');});
try{
 port=o.transport==='tcp'?openTcpPort({host:o.remote.address,port:o.remote.port,maxPacketBytes:o.maxChunkBytes,maxBufferedBytes:o.maxBufferedBytes,timeoutMs:o.connectTimeoutMs,readTimeoutMs:null,closeTimeoutMs:o.closeTimeoutMs,signal:controller.signal}):openSelectedUdpDuplex({localAddress:o.local.address,localPort:o.local.port,remote:o.remote,maxDatagramBytes:o.maxFrameBytes,maxBufferedDatagrams:o.maxRawDatagrams,maxBufferedBytes:o.maxRawBytes,timeoutMs:o.connectTimeoutMs,readTimeoutMs:null,closeTimeoutMs:o.closeTimeoutMs,signal:controller.signal},SensoConnectionError);
 await port.ready;
 if(o.transport==='tcp'){
  socket=port.api.socket();if(socket.remotePort!==o.remote.port||address(socket.remoteAddress)!==o.remote.address)throw failure('identity');endpoint={remote:o.remote,local:{address:socket.localAddress,port:socket.localPort}};
 }else endpoint={remote:o.remote,local:port.address()};
 if(!stopped()){
  identityTimer=setTimeout(()=>void close('deadline'),o.identityTimeoutMs);
  if(o.transport==='tcp')void pumpTcp();else{
   void pumpUdp();if(o.keepalive){await writeQuery({type:'ping'},true);schedulePing();}
  }
 }
}catch(error){await close(error?.code);}
