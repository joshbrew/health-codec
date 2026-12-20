import {parentPort} from 'node:worker_threads';
import {startRecordingWorker} from '../../dist/files/recording-worker.js';
startRecordingWorker({postMessage:(message,transfer=[])=>parentPort.postMessage(message,transfer),onMessage:listener=>parentPort.on('message',listener)});
