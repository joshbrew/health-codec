// Exercise the exact emitted browser entry/import paths under a Node event shim.
// This is not browser CSP/Worker platform validation.
import { parentPort } from 'node:worker_threads';
globalThis.postMessage=(message,transfer=[])=>parentPort.postMessage(message,transfer);
globalThis.addEventListener=(type,listener)=>{if(type==='message')parentPort.on('message',data=>listener({data}));};
await import('../dist/workers/fit-browser.js');
