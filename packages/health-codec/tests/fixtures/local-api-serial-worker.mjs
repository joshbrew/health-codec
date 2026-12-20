// Real worker + shipped serial acquisition code, with an explicitly synthetic worker-owned port.
import {parentPort} from 'node:worker_threads';
let opened=false,offset=0;
const stats={opens:0,closes:0,reads:0,cancels:0};
const stream=new ReadableStream({pull(controller){stats.reads++;const bytes=new Uint8Array(16),view=new DataView(bytes.buffer);for(let i=0;i<8;i++)view.setInt16(i*2,(offset++)*2,true);controller.enqueue(bytes);},cancel(){stats.cancels++;}},{highWaterMark:0});
const port={getInfo:()=>({usbVendorId:65535,usbProductId:42}),get readable(){return opened?stream:null;},async open(){stats.opens++;opened=true;},async close(){if(stream.locked)throw Error('Reader still owns port');stats.closes++;opened=false;}};
Object.defineProperty(globalThis,'navigator',{value:{serial:{getPorts:async()=>[port]}},configurable:true});
globalThis.addEventListener=(event,listener)=>{if(event==='message')parentPort.on('message',data=>{if(data.type!=='test-stats')listener({data});});};
globalThis.postMessage=(message,{transfer}={})=>{if(message.type==='closed')parentPort.postMessage({type:'test-final-stats',stats:{...stats}});parentPort.postMessage(message,transfer);};
parentPort.on('message',data=>{if(data.type==='test-stats')parentPort.postMessage({type:'test-stats',stats:{...stats}});});
const {startSerialWorker}=await import('../../dist/local/serial-worker.js');startSerialWorker();
