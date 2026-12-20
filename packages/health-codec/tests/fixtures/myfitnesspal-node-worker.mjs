import {parentPort} from 'node:worker_threads';
import {startMyFitnessPalWorker} from '../../dist/files/myfitnesspal-worker.js';
startMyFitnessPalWorker({postMessage:m=>parentPort.postMessage(m),onMessage:fn=>parentPort.on('message',fn)});
