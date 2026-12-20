import {parentPort} from 'node:worker_threads';
import {startCronometerWorker} from '../../dist/files/cronometer-worker.js';
startCronometerWorker({postMessage:m=>parentPort.postMessage(m),onMessage:fn=>parentPort.on('message',fn)});
