import { parentPort, workerData, threadId } from 'node:worker_threads';
import { connectBitalino, openBitalinoSerialPort, bitalinoBatchToSignalBlock } from '../../dist/local/bitalino.js';
import { SignalProcessor } from '../../dist/processing/index.js';
let controller, sent = false;
const native = { readable: null, writable: null, async open() {
  this.readable = new ReadableStream({ start(c) { controller = c; } });
  this.writable = new WritableStream({ write(bytes) { if (!sent && (bytes[0] & 3) === 1) { sent = true;controller.enqueue(Uint8Array.from(Buffer.from(workerData.hex, 'hex'))); } } });
}, async close() { this.readable = null;this.writable = null; } };
const source = { targetUserId: 'synthetic', connectionId: 'worker', deviceId: 'synthetic-bitalino', transport: 'simulated-serial-worker' };
const connection = await connectBitalino({ source, model: 'bitalino-2', channels: [0, 1], sampleRateHz: 1000, batchSamples: 2, openPort: signal => openBitalinoSerialPort(native, { signal }) });
try {
  const raw = await connection.read(), block = bitalinoBatchToSignalBlock(raw, { channels: [0] }), processed = new SignalProcessor({ channels: { 'analog:0': [{ type: 'moving-average', samples: 2 }] } }).process(block);
  const close = await connection.close();parentPort.postMessage({ threadId, raw, processed, close });
} finally { await connection.close(); }
