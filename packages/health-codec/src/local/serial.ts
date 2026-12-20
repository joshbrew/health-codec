import { createSource, type SourceIdentity } from '../core/index.js';
import { validateBlock } from '../processing/block.js';
import type { ProcessedBlock, ProcessorOptions } from '../processing/processor.js';
import { integer } from '../processing/validation.js';
import { validateSerialOptions, type SerialPortInfo, type SerialOpenOptions, type SerialPortHandle, type SerialWorkerConfig } from '../transports/serial/options.js';
export type { SerialPortInfo, SerialOpenOptions, SerialPortHandle } from '../transports/serial/options.js';
export type { InterleavedSettings } from '../transports/serial/profile.js';
export interface SerialAccess {
  requestPort(options?: SerialRequestOptions): Promise<SerialPortHandle>;
}
/** Browser chooser options. Bluetooth Classic uses an already paired RFCOMM service; this is separate from BLE GATT. */
export interface SerialRequestOptions {filters?:SerialPortInfo[];allowedBluetoothServiceClassIds?:(string|number)[]}
export interface SerialWorkerHandle extends EventTarget {
  postMessage(message: unknown): void;
  terminate(): void;
}
export interface SerialConnectionOptions {
  targetUserId: string; connectionId: string; deviceId: string;
  open: SerialOpenOptions;
  profile: string; settings: unknown;
  batchSamples?: number; maxInFlight?: number; maxReadBytes?: number;
  processing?: ProcessorOptions;
  onBlock(block: ProcessedBlock): void | Promise<void>;
  onError?(error: unknown): void;
  onDisconnect?(reason: string): void;
  signal?: AbortSignal;
  filters?: SerialPortInfo[];
  allowedBluetoothServiceClassIds?:(string|number)[];
  port?: SerialPortHandle;
  serial?: SerialAccess;
  workerUrl?: string | URL;
  /** Optional embedding/test factory. Default creates a dedicated module Worker. */
  workerFactory?(url: string | URL): SerialWorkerHandle;
  setupTimeoutMs?: number; shutdownTimeoutMs?: number;
}
export interface SerialConnection { readonly source: SourceIdentity; readonly closed: boolean; close(): Promise<void> }
export function supportsWebSerial(): boolean {
  return typeof navigator !== 'undefined' && Boolean((navigator as Navigator & { serial?: SerialAccess }).serial) && globalThis.isSecureContext === true;
}
/** Call directly from a user gesture. Hardware opens only inside the dedicated acquisition worker. */
export async function connectSerial(options: SerialConnectionOptions): Promise<SerialConnection> {
  const source = createSource({ targetUserId: options.targetUserId, connectionId: options.connectionId, deviceId: options.deviceId, transport: 'web-serial' });
  if (typeof options.onBlock !== 'function') throw new TypeError('onBlock callback required');
  const setupTimeout = integer(options.setupTimeoutMs ?? 10000, 1, 120000, 'setupTimeoutMs');
  const shutdownTimeout = integer(options.shutdownTimeoutMs ?? 1000, 1, 10000, 'shutdownTimeoutMs');
  const config: SerialWorkerConfig = structuredClone({ source, selection: {}, open: options.open, profile: options.profile, settings: options.settings, batchSamples: options.batchSamples, maxInFlight: options.maxInFlight, maxReadBytes: options.maxReadBytes, processing: options.processing });
  validateSerialOptions(config);
  const { signal, onBlock, onError, onDisconnect, workerFactory, workerUrl } = options;
  const abortError = () => new DOMException('Serial connection cancelled', 'AbortError');
  if (signal?.aborted) throw abortError();
  const serial = options.serial ?? (typeof navigator !== 'undefined' ? (navigator as Navigator & { serial?: SerialAccess }).serial : undefined);
  if (!options.port && !serial) throw new Error('Web Serial unavailable; use a supported browser or native/Node serial adapter');
  if (!options.serial && !options.port && globalThis.isSecureContext !== true) throw new Error('Web Serial requires HTTPS/localhost');
  // Preserve user activation: no await before requestPort. Never open the port in the UI thread.
  const port = options.port ?? await serial!.requestPort(options.filters||options.allowedBluetoothServiceClassIds ? structuredClone({filters:options.filters,allowedBluetoothServiceClassIds:options.allowedBluetoothServiceClassIds}) : undefined);
  if (signal?.aborted) throw abortError();
  config.selection = { ...port.getInfo() };
  if (port.readable) throw new Error('Selected serial port is already open');
  const worker = workerFactory ? workerFactory(workerUrl ?? new URL('../workers/serial-browser.js', import.meta.url)) : new Worker(workerUrl ?? new URL('../workers/serial-browser.js', import.meta.url), { type: 'module', name: 'health-codec-serial' });
  return new Promise<SerialConnection>((resolve, reject) => {
    let ready = false, ended = false, closing = false, closeReason = 'requested';
    let closePromise: Promise<void> | undefined, resolveClose: (() => void) | undefined;
    let shutdownTimer: ReturnType<typeof setTimeout> | undefined;
    const report = (error: unknown) => { try { onError?.(error); } catch { /* Observer must not strand hardware. */ } };
    const cleanup = () => {
      clearTimeout(setupTimer); clearTimeout(shutdownTimer); signal?.removeEventListener('abort', aborted);
      worker.removeEventListener('message', message); worker.removeEventListener('error', failed); worker.removeEventListener('messageerror', messageFailed); worker.terminate();
    };
    const finish = (reason: string) => {
      if (ended) return; ended = true; cleanup();
      if (!ready) reject(new Error(`Serial connection ended before ready (${reason})`));
      resolveClose?.(); try { onDisconnect?.(reason); } catch (error) { report(error); }
    };
    const close = () => {
      if (closePromise) return closePromise;
      if (ended) return Promise.resolve();
      closing = true; clearTimeout(setupTimer);
      closePromise = new Promise<void>(done => { resolveClose = done; });
      shutdownTimer = setTimeout(() => { report(new Error('Serial worker shutdown timed out; worker terminated')); finish('timeout'); }, shutdownTimeout);
      try { worker.postMessage({ type: 'close' }); } catch (error) { report(error); finish('error'); }
      return closePromise;
    };
    const aborted = () => { closeReason = 'aborted'; if (!ready) reject(abortError()); void close(); };
    const failed = (event: Event) => {
      (event as ErrorEvent).preventDefault?.(); const error = new Error((event as ErrorEvent).message || 'Serial worker failed');
      report(error); if (!ready) reject(error); finish('error');
    };
    const messageFailed = () => { report(new Error('Serial worker message could not be decoded')); if (!ready) reject(new Error('Serial worker message failed')); closeReason = 'error'; void close(); };
    const message = (event: Event) => {
      if (ended) return;
      const data = (event as MessageEvent).data;
      if (data.type === 'ready' && !ready && !closing) {
        ready = true; clearTimeout(setupTimer);
        resolve({ source, get closed() { return ended || closing; }, close });
      } else if (data.type === 'block' && ready && !closing) {
        // Ack only when the consumer finishes, bounding even asynchronous storage/analysis.
        void Promise.resolve().then(() => {
          validateBlock(data.block, config.processing?.maxSamplesPerBlock);
          for (const key of ['targetUserId', 'connectionId', 'deviceId', 'transport'] as const) if (data.block.source[key] !== source[key]) throw new Error('Serial worker source identity mismatch');
          data.block.source = source; return onBlock(data.block);
        }).then(() => { if (!ended && !closing) worker.postMessage({ type: 'ack', id: data.id }); }).catch(error => { report(error); closeReason = 'error'; void close(); });
      } else if (data.type === 'error') {
        const error = new Error(data.error.message); error.name = data.error.name; report(error); if (!ready) reject(error); closeReason = 'error'; void close();
      } else if (data.type === 'closed') finish(closing ? closeReason : data.reason);
    };
    const setupTimer = setTimeout(() => { const error = new Error('Serial worker setup timed out'); report(error); reject(error); closeReason = 'timeout'; void close(); }, setupTimeout);
    worker.addEventListener('message', message); worker.addEventListener('error', failed); worker.addEventListener('messageerror', messageFailed); signal?.addEventListener('abort', aborted, { once: true });
    if (signal?.aborted) { aborted(); return; }
    try { worker.postMessage({ type: 'start', config }); } catch (error) { report(error); reject(error); finish('error'); }
  });
}
