import { parentPort, workerData } from 'node:worker_threads';
import { startHealthDemoServer } from './index.mjs';
import { OptionalBackendError } from '../backends/requirements.mjs';
try {
  const server = await startHealthDemoServer(workerData);
  parentPort.on('message', async (message) => {
    if (message === 'stats') parentPort.postMessage({ type: 'stats', value: server.service.stats() });
    if (message === 'close') {
      const receipt = await server.close();
      parentPort.postMessage({ type: 'closed', forced: receipt.forced });
    }
  });
  parentPort.postMessage({ type: 'ready', url: server.url, token: server.token });
} catch (error) {
  parentPort.postMessage({ type: 'failed', ...(error instanceof OptionalBackendError ? {backend:error.backend,code:error.code} : {}) });
  parentPort.close();
}
