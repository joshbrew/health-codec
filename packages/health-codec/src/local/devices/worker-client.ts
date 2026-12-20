import { createSource } from '../../core/index.js';
import { getDeviceProfile } from './profiles.js';
import type { DecoderSettings, DevicePacket } from './types.js';
import type { DeviceReading } from './client.js';
import type {ProfilePacket} from './profile-models.js';
import type { DeviceSerialPort } from './worker-runtime.js';
import type {SerialRequestOptions} from '../serial.js';
export interface DeviceWorkerHandle {
  postMessage(message: unknown, transfer?: Transferable[]): void;
  addEventListener(type: string, listener: EventListener): void;
  removeEventListener(type: string, listener: EventListener): void;
  terminate(): void;
}
export interface DeviceDecodeWorkerOptions {
  profile: string; streams: string[]; settings?: DecoderSettings; environment?: 'bmp280' | 'bme280';
  workerFactory?(): DeviceWorkerHandle;
  maxInFlight?: number; timeoutMs?: number;
  onError?(error: unknown): void;
}
/** Transferable packets and fixed in-flight bounds. One persistent decoder state per configured stream. */
export async function createDeviceDecodeWorker<const Id extends string>(options: Omit<DeviceDecodeWorkerOptions,'profile'>&{profile:Id}) {
  getDeviceProfile(options.profile);
  const max = options.maxInFlight ?? 4, timeout = options.timeoutMs ?? 10000;
  if (!Number.isInteger(max) || max < 1 || max > 64 || !Number.isInteger(timeout) || timeout < 1 || timeout > 60000) throw new RangeError('Invalid worker bounds');
  const worker: DeviceWorkerHandle = options.workerFactory?.() ?? new Worker(new URL('../../workers/device-browser.js', import.meta.url), { type: 'module' });
  let closed = false, nextId = 0;
  const pending = new Map<number, { resolve(value: any): void; reject(error: unknown): void; timer: ReturnType<typeof setTimeout> }>();
  let serialListener: ((message: { type: string; packets: DevicePacket[]; receivedTimeMs?: number }) => void) | undefined;
  function shutdown(error = new Error('Device worker closed')) {
    if (closed) return; closed = true;
    worker.removeEventListener('message', message); worker.removeEventListener('error', failed); worker.removeEventListener('messageerror', failed); worker.terminate();
    for (const p of pending.values()) { clearTimeout(p.timer); p.reject(error); } pending.clear();
  }
  function fatal(error: Error) { try { options.onError?.(error); } finally { shutdown(error); } }
  const failed = () => fatal(new Error('Device worker failed'));
  const message: EventListener = event => {
    const data = (event as MessageEvent).data;
    if (data.type === 'packets' || data.type === 'end') { serialListener?.(data); return; }
    const item = pending.get(data.id);
    if (!item) { if (data.type === 'error') fatal(new Error(data.error)); return; }
    pending.delete(data.id); clearTimeout(item.timer);
    if (data.type === 'error') item.reject(new Error(data.error)); else item.resolve(data);
  };
  worker.addEventListener('message', message); worker.addEventListener('error', failed); worker.addEventListener('messageerror', failed);
  function request(type: string, payload: object = {}, transfer: Transferable[] = []): Promise<any> {
    if (closed) return Promise.reject(new Error('Device worker closed'));
    if (pending.size >= max) return Promise.reject(new Error('Device worker queue is full'));
    const id = nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => fatal(new Error('Device worker operation timed out')), timeout);
      pending.set(id, { resolve, reject, timer });
      try { worker.postMessage({ type, id, ...payload }, transfer); } catch (e) { clearTimeout(timer); pending.delete(id); reject(e); }
    });
  }
  try { await request('init', { profile: options.profile, streams: options.streams, settings: options.settings, environment: options.environment }); }
  catch (e) { shutdown(); throw e; }
  return {
    get closed() { return closed; },
    async decode<Stream extends string>(stream: Stream, input: Uint8Array): Promise<ProfilePacket<Id,Stream>[]> {
      if (input.length > 65536 || !options.streams.includes(stream)) throw new RangeError('Invalid worker input/stream');
      const bytes = input.slice(); return (await request('decode', { stream, bytes }, [bytes.buffer])).packets;
    },
    /** Used by connectDeviceSerial; serial reads stay in this worker. */
    async openSerial(info: { usbVendorId?: number; usbProductId?: number;bluetoothServiceClassId?:string; baudRate?: number }, listener: NonNullable<typeof serialListener>) { serialListener = listener; await request('serial-open', info); },
    acknowledge() { if (!closed) worker.postMessage({ type: 'ack' }); },
    async write(input: Uint8Array) { if (input.length > 65536) throw new RangeError('Command exceeds limit'); const bytes = input.slice(); await request('write', { bytes }, [bytes.buffer]); },
    async close() { if (closed) return; try { await request('close'); } finally { shutdown(); } }
  };
}
export interface DeviceSerialOptions extends Omit<DeviceDecodeWorkerOptions, 'streams'> {
  targetUserId: string; connectionId: string;
  serial?: { requestPort(options?:SerialRequestOptions): Promise<DeviceSerialPort> };
  request?:SerialRequestOptions;
  port?: DeviceSerialPort; baudRate?: number; signal?: AbortSignal;
  onReading(reading: DeviceReading): void | Promise<void>;
  onDisconnect?(reason: 'requested' | 'aborted' | 'end' | 'error'): void;
}
/** Call directly from a gesture for requestPort. Worker owns serial reads, writes and decoding. */
export async function connectDeviceSerial(options: DeviceSerialOptions) {
  const profile = getDeviceProfile(options.profile);
  if (!profile.serial || typeof options.onReading !== 'function') throw new TypeError('Serial profile and onReading are required');
  createSource({ ...options, deviceId: 'pending', transport: 'web-serial-worker' });
  if (options.signal?.aborted) throw new DOMException('Serial connection aborted', 'AbortError');
  const serial = options.serial ?? (typeof navigator === 'undefined' ? undefined : (navigator as Navigator & { serial?: DeviceSerialOptions['serial'] }).serial);
  if (!options.port && !serial) throw new Error('Web Serial is unavailable');
  // No await before chooser: preserves user activation.
  const port = options.port ?? await serial!.requestPort(options.request?structuredClone(options.request):undefined), info = port.getInfo();
  if (info.bluetoothServiceClassId===undefined&&(info.usbVendorId === undefined || info.usbProductId === undefined)) throw new Error('Worker selection requires explicit USB identifiers or a paired RFCOMM service ID');
  const source = createSource({ ...options, deviceId: info.bluetoothServiceClassId?`rfcomm:${info.bluetoothServiceClassId}`:`usb:${info.usbVendorId}:${info.usbProductId}`, transport: 'web-serial-worker' });
  let closed = false, worker: Awaited<ReturnType<typeof createDeviceDecodeWorker>> | undefined, sequence = 0, closing:Promise<void>|undefined;
  const report = (error: unknown) => { try { options.onError?.(error); } catch {} };
  const aborted = () => { void close('aborted').catch(report); };
  function close(reason: 'requested' | 'aborted' | 'end' | 'error' = 'requested'):Promise<void> {
    if(closing)return closing;closed = true; options.signal?.removeEventListener('abort', aborted);
    // Install before cleanup/callback re-entry. Abort and explicit close must await
    // the same worker-owned reader/port shutdown, not merely observe closed=true.
    closing=Promise.resolve().then(async()=>{try { await worker?.close(); } finally { options.onDisconnect?.(reason); }});
    return closing;
  }
  options.signal?.addEventListener('abort', aborted, { once: true });
  try {
    worker = await createDeviceDecodeWorker({ ...options, streams: ['serial'], onError(error) { report(error); void close('error').catch(report); } });
    if (closed || options.signal?.aborted) { await worker.close(); throw new DOMException('Serial connection aborted', 'AbortError'); }
    await worker.openSerial({ usbVendorId: info.usbVendorId, usbProductId: info.usbProductId,bluetoothServiceClassId:info.bluetoothServiceClassId, baudRate: options.baudRate }, async message => {
      if (closed) return;
      try {
        for (const p of message.packets) {
          if (closed) break;
          await options.onReading({ source, profileId: profile.id, stream: 'serial', sequence: sequence++, receivedTimeMs: message.receivedTimeMs ?? Date.now(), packet: p });
        }
        if (message.type === 'end') await close('end'); else worker?.acknowledge();
      } catch (e) { report(e); await close('error').catch(report); }
    });
    return { source, get closed() { return closed; }, write: (bytes: Uint8Array) => worker!.write(bytes),
      async start() { if (!profile.commands?.start) throw new Error('No declared serial start command'); await worker!.write(profile.commands.start); },
      async stop() { if (!profile.commands?.stop) throw new Error('No declared stop command'); await worker!.write(profile.commands.stop); }, close: () => close() };
  } catch (e) { await close('error').catch(report); throw e; }
}
