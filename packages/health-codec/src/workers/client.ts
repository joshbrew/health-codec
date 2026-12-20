import { validateBlock, type SignalBlock } from '../processing/block.js';
import type { ProcessedBlock, ProcessorOptions } from '../processing/processor.js';
import { integer } from '../processing/validation.js';
export interface WorkerPort {
  post(message: unknown, transfer: ArrayBuffer[]): void;
  listen(message: (value: any) => void, failed: (error: Error) => void): () => void;
  terminate(): void;
}
export interface WorkerOptions { maxInFlight?: number; timeoutMs?: number }
export class BackpressureError extends Error { constructor() { super('Processing capacity reached; await an outstanding block before submitting more'); this.name = 'BackpressureError'; } }
export function transferBuffers(block: SignalBlock): ArrayBuffer[] {
  return [...new Set(block.channels.map(c => c.values.buffer as ArrayBuffer))];
}
/** One message per block, bounded requests, no raw history, code strings, eval or hidden retry loops. */
export class SignalWorkerClient {
  readonly ready: Promise<void>;
  private pending = new Map<number, { resolve: (value: any) => void; reject: (reason: Error) => void; timer: ReturnType<typeof setTimeout> }>();
  private nextId = 0; private stopped = false; private unlisten: () => void;
  constructor(private port: WorkerPort, private config: ProcessorOptions, private options: WorkerOptions = {}) {
    integer(options.maxInFlight ?? 2, 1, 32, 'maxInFlight'); integer(options.timeoutMs ?? 30_000, 1, 300_000, 'timeoutMs');
    this.config = structuredClone(config); this.options = { ...options };
    this.unlisten = port.listen(message => {
      const pending = this.pending.get(message.id); if (!pending) return;
      this.pending.delete(message.id); clearTimeout(pending.timer);
      if (message.error) { const error = new Error(message.error.message); error.name = message.error.name; pending.reject(error); }
      else pending.resolve(message.result);
    }, error => this.close(error));
    this.ready = this.request('init', { config: this.config }).then(() => {}, error => { this.close(error); throw error; });
    // The public promise still rejects for awaiters; suppress unhandled startup errors before they attach.
    void this.ready.catch(() => {});
  }
  get inFlight() { return this.pending.size; }
  get closed() { return this.stopped; }
  private request(type: string, payload: object, transfer: ArrayBuffer[] = []): Promise<any> {
    if (this.stopped) return Promise.reject(new Error('Processor is closed'));
    if (this.pending.size >= (this.options.maxInFlight ?? 2)) return Promise.reject(new BackpressureError());
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => this.close(new Error('Worker processing timed out')), this.options.timeoutMs ?? 30_000);
      this.pending.set(id, { resolve, reject, timer });
      try { this.port.post({ id, type, ...payload }, transfer); }
      catch (error) { this.pending.delete(id); clearTimeout(timer); reject(error as Error); }
    });
  }
  /** Await ready first. Default structured clone preserves caller buffers; transfer explicitly detaches them. */
  process(block: SignalBlock, { transfer = false }: { transfer?: boolean } = {}): Promise<ProcessedBlock> {
    try {
      validateBlock(block, this.config.maxSamplesPerBlock);
      if (transfer) for (const c of block.channels) {
        if (c.values.byteOffset !== 0 || c.values.byteLength !== c.values.buffer.byteLength) throw new TypeError('Transfer requires whole, exclusively owned channel buffers; use slice() for a view');
      }
      return this.request('process', { block }, transfer ? transferBuffers(block) : []);
    } catch (error) { return Promise.reject(error); }
  }
  reset(): Promise<void> { return this.request('reset', {}); }
  release(source: SignalBlock['source'], streamId: string): Promise<void> { return this.request('release', { source, streamId }); }
  close(error = new Error('Processor closed')): void {
    if (this.stopped) return; this.stopped = true;
    this.unlisten();
    for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(error); }
    this.pending.clear(); this.port.terminate();
  }
}
