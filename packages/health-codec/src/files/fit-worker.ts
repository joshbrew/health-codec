import { FitError, readFit, type FitEvent, type FitReadOptions } from './fit.js';
export interface FitWorkerLike {
  postMessage(message: unknown, transfer?: Transferable[]): void;
  addEventListener(type: string, listener: EventListener): void;
  removeEventListener(type: string, listener: EventListener): void;
  terminate(): void;
}
export interface FitWorkerOptions extends FitReadOptions {
  /** Awaited before acknowledging the batch. There is at most one outstanding batch. */
  onBatch(events: readonly FitEvent[]): void | Promise<void>;
  batchSize?: number;
  /** Startup, processing and consumer acknowledgement deadline, default 30 seconds. */
  timeoutMs?: number;
  workerFactory?(): FitWorkerLike;
}
/** One import per isolated worker; copies input then transfers the owned snapshot. */
export function readFitInWorker(input: Uint8Array, options: FitWorkerOptions): Promise<void> {
  const batchSize = options.batchSize ?? 128, timeoutMs = options.timeoutMs ?? 30000, maxBytes = options.maxBytes ?? 16 * 1024 * 1024;
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 1024 || !Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 120000 ||
      !Number.isSafeInteger(maxBytes) || maxBytes < 1 || typeof options.onBatch !== 'function') return Promise.reject(new FitError('input', 0));
  if (!(input instanceof Uint8Array) || input.length > maxBytes || (typeof SharedArrayBuffer !== 'undefined' && input.buffer instanceof SharedArrayBuffer)) return Promise.reject(new FitError('input', 0));
  if (options.signal?.aborted) return Promise.reject(new FitError('aborted', 0));
  return new Promise((resolve, reject) => {
    let worker: FitWorkerLike;
    try { worker = options.workerFactory?.() ?? new Worker(new URL('../workers/fit-browser.js', import.meta.url), { type: 'module' }); }
    catch (error) { reject(error); return; }
    let finished = false, consuming = false, expected = 0, timer: ReturnType<typeof setTimeout>;
    const cleanup = (error?: unknown, success = false) => {
      if (finished) return; finished = true; clearTimeout(timer);
      options.signal?.removeEventListener('abort', aborted);
      worker.removeEventListener('message', message); worker.removeEventListener('error', failed); worker.removeEventListener('messageerror', failed);
      worker.terminate(); if (success) resolve(); else reject(error ?? new Error('FIT import failed'));
    };
    const arm = () => { clearTimeout(timer); timer = setTimeout(() => cleanup(new Error('FIT worker deadline exceeded')), timeoutMs); };
    const aborted = () => cleanup(new FitError('aborted', 0));
    const failed = () => cleanup(new Error('FIT worker failed'));
    const message: EventListener = event => {
      const data = (event as MessageEvent).data;
      if (finished) return;
      if (data?.type === 'error') { cleanup(new FitError(data.code, data.offset)); return; }
      if (data?.type === 'done' && !consuming) { cleanup(undefined, true); return; }
      if (data?.type !== 'batch' || consuming || data.sequence !== expected || !Array.isArray(data.events) || data.events.length < 1 || data.events.length > batchSize) { cleanup(new Error('Invalid FIT worker protocol')); return; }
      consuming = true; arm();
      Promise.resolve().then(() => { if (!finished) return options.onBatch(data.events); }).then(() => {
        if (finished) return; consuming = false; expected++; arm();
        try { worker.postMessage({ type: 'ack', sequence: data.sequence }); } catch (error) { cleanup(error); }
      }, cleanup);
    };
    worker.addEventListener('message', message); worker.addEventListener('error', failed); worker.addEventListener('messageerror', failed);
    options.signal?.addEventListener('abort', aborted, { once: true });
    if (options.signal?.aborted) { aborted(); return; }
    arm();
    const { maxRecords, maxFiles, maxDeveloperFields } = options;
    try { const bytes = new Uint8Array(input); worker.postMessage({ type: 'start', bytes, batchSize, options: { maxBytes, maxRecords, maxFiles, maxDeveloperFields } }, [bytes.buffer]); }
    catch (error) { cleanup(error); }
  });
}
export interface FitWorkerPort {
  postMessage(message: unknown, transfer?: Transferable[]): void;
  onMessage(listener: (message: any) => void): void;
}
/** Shared runtime for browser workers and an explicit host-owned Node worker entry. */
export function startFitWorker(port: FitWorkerPort): void {
  let iterator: IterableIterator<FitEvent> | undefined, awaiting = false, sequence = 0, started = false, closed = false, batchSize = 128;
  const fail = (error: unknown) => {
    if (closed) return; closed = true; iterator?.return?.(); iterator = undefined;
    port.postMessage({ type: 'error', code: error instanceof FitError ? error.code : 'input', offset: error instanceof FitError ? error.offset : 0 });
  };
  const pump = () => {
    try {
      const events: FitEvent[] = [];
      while (events.length < batchSize) { const next = iterator!.next(); if (next.done) break; events.push(next.value); }
      if (!events.length) { closed = true; iterator = undefined; port.postMessage({ type: 'done' }); return; }
      const buffers = new Set<ArrayBuffer>();
      const visit = (value: unknown): void => {
        if (value instanceof Uint8Array) { buffers.add(value.buffer as ArrayBuffer); return; }
        if (value && typeof value === 'object') for (const child of Object.values(value)) visit(child);
      };
      visit(events); awaiting = true; port.postMessage({ type: 'batch', sequence, events }, [...buffers]);
    } catch (error) { fail(error); }
  };
  port.onMessage(data => {
    if (closed) return;
    if (data?.type === 'ack' && awaiting && data.sequence === sequence) { awaiting = false; sequence++; pump(); return; }
    if (data?.type !== 'start' || started || !Number.isInteger(data.batchSize) || data.batchSize < 1 || data.batchSize > 1024) { fail(new FitError('input', 0)); return; }
    started = true; batchSize = data.batchSize;
    try { iterator = readFit(data.bytes, data.options); pump(); } catch (error) { fail(error); }
  });
}
