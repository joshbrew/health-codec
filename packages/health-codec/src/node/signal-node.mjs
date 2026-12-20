import { parentPort } from 'node:worker_threads';
import { createSignalEndpoint } from '../workers/endpoint.js';
if (!parentPort) throw new Error('Run this entry as a worker thread');
parentPort.on('message', createSignalEndpoint((message, transfer) => parentPort.postMessage(message, transfer)));
