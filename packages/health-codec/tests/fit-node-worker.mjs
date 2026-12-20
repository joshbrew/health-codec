import { parentPort } from 'node:worker_threads';
import { startFitWorker } from '../dist/files/fit-worker.js';
startFitWorker({postMessage:(message,transfer=[])=>parentPort.postMessage(message,transfer),onMessage:listener=>parentPort.on('message',listener)});
