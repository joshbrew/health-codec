import {parentPort,threadId} from 'node:worker_threads';
import {connectMovesense,movesenseStreams,movesenseReadingToSignalBlock} from '../../dist/local/movesense.js';
import {SignalProcessor} from '../../dist/processing/index.js';
let deliver,closed=false,result;
const stream=movesenseStreams.ecg(125,{samples:4});
const link={ready:Promise.resolve(),maxWriteBytes:20,get closed(){return closed;},async close(){closed=true;return {forced:false};},async write(packet){
  if(packet[0]===0)deliver(Uint8Array.of(1,packet[1],1,...new TextEncoder().encode(['WORKER','Movesense','','Test','2.3.2',''].join('\0'))));
  else{deliver(Uint8Array.of(1,packet[1],200,0));if(packet[0]===1){const bytes=new Uint8Array(20),v=new DataView(bytes.buffer);v.setUint32(0,1000,true);[1,2,3,4].forEach((n,i)=>v.setInt32(4+4*i,n,true));deliver(Uint8Array.of(2,packet[1],...bytes));}}
}};
let ready;const reading=new Promise(r=>ready=r);
const c=await connectMovesense({source:{targetUserId:'test',connectionId:'worker',deviceId:'synthetic',transport:'worker-test'},expectedSerial:'WORKER',openLink:(_s,onPacket)=>{deliver=onPacket;return link;},onReading:r=>{result=r;ready();}});
await c.subscribe(stream);await reading;
const raw=[...result.native.Samples],block=movesenseReadingToSignalBlock(result,stream),processor=new SignalProcessor({channels:{ecg:[{type:'moving-average',samples:2}]}}),filtered=processor.process(block);
const report=await c.close();parentPort.postMessage({threadId,raw,filtered:[...filtered.channels[0].values],retained:result.native.Samples.byteLength,report});
