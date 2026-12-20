import {BytePortError} from '../../local/ports.js';
export interface SerialBytePort {readonly ready:Promise<void>;readonly closed:boolean;read():Promise<{readonly bytes:Uint8Array;readonly receivedTimeMs:number}>;write(bytes:Uint8Array):Promise<void>;close():Promise<{readonly forced:boolean}>}
export interface SerialByteNativeOptions {
  readonly baudRate:number;
  readonly dataBits:7|8;
  readonly stopBits:1|2;
  readonly parity:'none'|'even'|'odd';
  readonly flowControl:'none'|'hardware';
}
/** Explicit UART parameters; defaults remain8N1/no flow control. These configure the selected port, not device firmware/output modes. */
export interface SerialByteOptions extends Partial<Omit<SerialByteNativeOptions,'baudRate'>> {
  readonly baudRate:number;
  readonly signal?:AbortSignal;
  readonly timeoutMs?:number;
  readonly closeTimeoutMs?:number;
  readonly clock?:()=>number;
}
export interface SerialPortLike {
  readonly readable: ReadableStream<Uint8Array> | null;
  readonly writable: WritableStream<Uint8Array> | null;
  open(options: SerialByteNativeOptions): Promise<void>;
  close(): Promise<void>;
}
const leases = new WeakSet<object>();
/** Already authorized Web Serial / RFCOMM port. Call requestPort in a user gesture; a worker can rediscover an explicitly matched authorized port.
 * Serial I/O/decoding can run in that worker without DOM or Node dependencies. This is not BLE GATT.
 */
export function openSerialBytePort(native: SerialPortLike, options: SerialByteOptions): SerialBytePort {
  options = { ...options };const timeout = options.timeoutMs ?? 15000, closeTimeout = options.closeTimeoutMs ?? 2000;
  const dataBits=options.dataBits===undefined?8:options.dataBits,stopBits=options.stopBits===undefined?1:options.stopBits,parity=options.parity===undefined?'none':options.parity,flowControl=options.flowControl===undefined?'none':options.flowControl;
  if(![7,8].includes(dataBits)||![1,2].includes(stopBits)||!['none','even','odd'].includes(parity)||!['none','hardware'].includes(flowControl))throw new BytePortError('input');
  if (!Number.isSafeInteger(options.baudRate) || options.baudRate < 1 || options.baudRate > 4000000 || !Number.isInteger(timeout) || timeout < 1 || timeout > 300000 || !Number.isInteger(closeTimeout) || closeTimeout < 1 || closeTimeout > 30000) throw new BytePortError('input');
  if (!native || typeof native.open !== 'function' || typeof native.close !== 'function' || leases.has(native) || native.readable || native.writable) throw new BytePortError('ownership');
  if (options.signal?.aborted) throw new BytePortError('aborted');leases.add(native);
  let closed = false, opened = false, reading = false, writing = false, closing: Promise<{ forced: boolean }> | undefined;
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined, writer: WritableStreamDefaultWriter<Uint8Array> | undefined;
  const pending = new Set<Promise<unknown>>(), cancels = new Set<(error: BytePortError) => void>();
  const track = <T>(promise: Promise<T>) => { pending.add(promise);void promise.finally(() => pending.delete(promise)).catch(() => {});return promise; };
  const opening = track(Promise.resolve().then(async () => {
    if (closed) throw new BytePortError('closed');
    await native.open({ baudRate: options.baudRate, dataBits, stopBits, parity, flowControl });opened = true;
    if (closed) throw new BytePortError('closed');
    if (!native.readable || !native.writable) throw new BytePortError('transport');
    reader = native.readable.getReader();writer = native.writable.getWriter();
  }));
  function close(): Promise<{ forced: boolean }> {
    if (closing) return closing;closed = true;options.signal?.removeEventListener('abort', aborted);
    for (const cancel of [...cancels]) cancel(new BytePortError(options.signal?.aborted ? 'aborted' : 'closed'));
    const cancelRead = reader?.cancel().catch(() => {}), cancelWrite = writer?.abort().catch(() => {});
    const settled = (async () => {
      await opening.catch(() => {});await Promise.allSettled([cancelRead, cancelWrite, ...pending]);
      try { reader?.releaseLock();writer?.releaseLock();if (opened || native.readable || native.writable) await native.close(); }
      catch { return false; }
      if (native.readable || native.writable) return false;
      leases.delete(native);return true;
    })();
    closing = new Promise(resolve => { const timer = setTimeout(() => resolve({ forced: true }), closeTimeout);void settled.then(ok => { clearTimeout(timer);resolve({ forced: !ok }); }); });return closing;
  }
  const aborted = () => { void close(); };options.signal?.addEventListener('abort', aborted, { once: true });
  const bounded = <T>(fn: () => Promise<T>): Promise<T> => new Promise((resolve, reject) => {
    if (closed) { reject(new BytePortError('closed'));return; }
    let done = false;const finish = (error?: BytePortError, result?: T) => { if (done) return;done = true;clearTimeout(timer);cancels.delete(cancel);if (error) reject(error);else resolve(result as T); };
    const cancel = (error: BytePortError) => finish(error);cancels.add(cancel);
    const timer = setTimeout(() => { finish(new BytePortError('deadline'));void close(); }, timeout);
    track(Promise.resolve().then(fn)).then(value => finish(undefined, value), error => { finish(error instanceof BytePortError ? error : new BytePortError('transport'));void close(); });
  });
  const ready = bounded(() => opening);void ready.catch(() => {});
  return Object.freeze({ ready, get closed() { return closed; }, close,
    async read() {
      if (reading) throw new BytePortError('busy');reading = true;
      try { return await bounded(async () => { await ready;if (closed) throw new BytePortError('closed');const part = await reader!.read();if (part.done) throw new BytePortError('closed');
        const bytes = part.value;if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || !bytes.length || bytes.length > 65536) throw new BytePortError('capacity');
        const receivedTimeMs = (options.clock ?? Date.now)();if (!Number.isFinite(receivedTimeMs)) throw new BytePortError('input');return { bytes: Uint8Array.from(bytes), receivedTimeMs };
      }); } finally { reading = false; }
    },
    async write(input: Uint8Array) {
      if (writing) throw new BytePortError('busy');if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer) || input.length < 1 || input.length > 65536) throw new BytePortError('input');
      const bytes = Uint8Array.from(input);writing = true;
      try { await bounded(async () => { await ready;if (closed) throw new BytePortError('closed');await writer!.write(bytes); }); } finally { writing = false; }
    },
  });
}
