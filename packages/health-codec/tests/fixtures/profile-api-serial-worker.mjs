import {parentPort} from 'node:worker_threads';
import {createDeviceWorkerRuntime} from '../../dist/local/devices/worker.js';
const stats={opens:0,closes:0,cancels:0,pulls:0};
const port={readable:null,writable:null,getInfo:()=>({usbVendorId:65535,usbProductId:43}),async open(){stats.opens++;this.readable=new ReadableStream({pull(controller){stats.pulls++;controller.enqueue(new TextEncoder().encode('123|1|2|3\n'));},cancel(){stats.cancels++;}},{highWaterMark:0});this.writable=new WritableStream({write(){}});},async close(){stats.closes++;}};
const runtime=createDeviceWorkerRuntime({post:(message,transfers)=>{if(message.type==='result'&&stats.closes)parentPort.postMessage({type:'test-final',stats});parentPort.postMessage(message,transfers);},getPorts:async()=>[port]});
parentPort.on('message',message=>{if(message.type==='test-stats')parentPort.postMessage({type:'test-stats',stats});else void runtime.handle(message);});
