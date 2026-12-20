import { Worker } from 'node:worker_threads';
import { SignalWorkerClient } from '../workers/client.js';
export { BackpressureError } from '../workers/client.js';
export function createNodeSignalProcessor(config, options = {}) {
  if (options.maxInFlight !== undefined && (!Number.isInteger(options.maxInFlight) || options.maxInFlight < 1 || options.maxInFlight > 32)) throw new RangeError('maxInFlight must be in 1..32');
  if (options.timeoutMs !== undefined && (!Number.isInteger(options.timeoutMs) || options.timeoutMs < 1 || options.timeoutMs > 300000)) throw new RangeError('timeoutMs must be in 1..300000');
  const worker = new Worker(new URL('./signal-node.js', import.meta.url), { name: 'signal-tool' });
  try { return new SignalWorkerClient({
    post: (message, transfer) => worker.postMessage(message, transfer),
    listen(message, failed) {
      const exited = code => failed(new Error(`Signal worker exited (${code})`));
      const messageError = error => failed(new Error(`Signal worker message error: ${error.message}`));
      worker.on('message', message); worker.on('error', failed); worker.on('exit', exited); worker.on('messageerror', messageError);
      return () => { worker.off('message', message); worker.off('error', failed); worker.off('exit', exited); worker.off('messageerror', messageError); };
    },
    terminate: () => { void worker.terminate(); }
  }, config, options); } catch (error) { void worker.terminate(); throw error; }
}
