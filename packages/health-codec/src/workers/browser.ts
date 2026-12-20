import { SignalWorkerClient, type WorkerOptions } from './client.js';
import type { ProcessorOptions } from '../processing/processor.js';
export { SignalWorkerClient, BackpressureError } from './client.js';
export type { WorkerOptions } from './client.js';
export function createBrowserSignalProcessor(config: ProcessorOptions, options: WorkerOptions & { workerUrl?: string | URL } = {}): SignalWorkerClient {
  // Validate options before creating a resource that could be stranded on constructor failure.
  if (options.maxInFlight !== undefined && (!Number.isInteger(options.maxInFlight) || options.maxInFlight < 1 || options.maxInFlight > 32)) throw new RangeError('maxInFlight must be in 1..32');
  if (options.timeoutMs !== undefined && (!Number.isInteger(options.timeoutMs) || options.timeoutMs < 1 || options.timeoutMs > 300000)) throw new RangeError('timeoutMs must be in 1..300000');
  const worker = new Worker(options.workerUrl ?? new URL('./signal-browser.js', import.meta.url), { type: 'module', name: 'signal-tool' });
  try { return new SignalWorkerClient({
    post: (message, transfer) => worker.postMessage(message, transfer),
    listen(message, failed) {
      const onMessage = (event: MessageEvent) => message(event.data);
      const onError = (event: ErrorEvent) => { event.preventDefault(); failed(new Error(event.message || 'Signal worker failed')); };
      const onMessageError = () => failed(new Error('Signal worker message could not be decoded'));
      worker.addEventListener('message', onMessage); worker.addEventListener('error', onError); worker.addEventListener('messageerror', onMessageError);
      return () => { worker.removeEventListener('message', onMessage); worker.removeEventListener('error', onError); worker.removeEventListener('messageerror', onMessageError); };
    },
    terminate: () => worker.terminate()
  }, config, options); } catch (error) { worker.terminate(); throw error; }
}
