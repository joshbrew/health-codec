// Test embedding only: the shipped browser worker runs in an actual Node worker with a browser-compatible socket facade.
import {parentPort} from 'node:worker_threads';
import WebSocket from 'ws';
globalThis.self=globalThis;
globalThis.WebSocket=class extends WebSocket {constructor(url){super(url,{origin:'http://127.0.0.1:4174'});}};
globalThis.postMessage=(value,transfers)=>parentPort.postMessage(value,transfers);
const early=[];let ready=false;
parentPort.on('message',data=>{if(ready)globalThis.onmessage({data});else early.push(data);});
await import('../../../health-codec/dist/workers/gateway-browser.js');
ready=true;for(const data of early)globalThis.onmessage({data});
