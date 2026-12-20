import { parentPort } from 'node:worker_threads';
import { createDeviceWorkerRuntime } from '../dist/local/devices/worker.js';
const runtime = createDeviceWorkerRuntime({ post: (message, transfer) => parentPort.postMessage(message, transfer) });
parentPort.on('message', message => void runtime.handle(message));
