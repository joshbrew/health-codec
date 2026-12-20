import { createProfileStream } from './profile-stream.js';
import { loadWorkerProfile } from './profile-loader.js';
import type { DeviceProfile } from './profile-types.js';
import type { DecoderSettings, DevicePacket } from './types.js';
export interface DeviceSerialPort {
  getInfo(): { usbVendorId?: number; usbProductId?: number;bluetoothServiceClassId?:string };
  open(options: { baudRate: number; bufferSize?: number }): Promise<void>;
  close(): Promise<void>;
  readonly readable: ReadableStream<Uint8Array> | null;
  readonly writable: WritableStream<Uint8Array> | null;
}
export interface DeviceWorkerEnvironment {
  post(message: unknown, transfer?: Transferable[]): void;
  getPorts?(): Promise<DeviceSerialPort[]>;
}
export type DeviceWorkerRequest =
  | { type: 'init'; id: number; profile: string; streams: string[]; settings?: DecoderSettings; environment?: 'bmp280' | 'bme280' }
  | { type: 'decode'; id: number; stream: string; bytes: Uint8Array }
  | { type: 'serial-open'; id: number; usbVendorId?: number; usbProductId?: number;bluetoothServiceClassId?:string; baudRate?: number }
  | { type: 'write'; id: number; bytes: Uint8Array }
  | { type: 'ack' }
  | { type: 'close'; id: number };
function transfers(packets: DevicePacket[]): Transferable[] {
  const result = new Set<ArrayBuffer>();
  for (const p of packets) { result.add(p.raw.buffer as ArrayBuffer); for (const sample of Object.values(p.samples ?? {})) result.add(sample.buffer as ArrayBuffer); }
  return [...result];
}
/** Portable worker logic; the browser entry only binds messages and Web Serial. */
export function createDeviceWorkerRuntime(environment: DeviceWorkerEnvironment) {
  let streams = new Map<string, ReturnType<typeof createProfileStream>>();
  let selectedProfile: DeviceProfile | undefined, initializing = false;
  let closed = false, opening = false, writing = false, port: DeviceSerialPort | undefined, reader: ReadableStreamDefaultReader<Uint8Array> | undefined, writer: WritableStreamDefaultWriter<Uint8Array> | undefined;
  let reading: Promise<void> | undefined, releaseAck: (() => void) | undefined;
  let openedHere = false;
  let openingDone: Promise<void> | undefined, finishOpening: (() => void) | undefined;
  const post = (id: number, result: unknown = {}) => environment.post({ type: 'result', id, ...result as object });
  const failure = (id: number | undefined, error: unknown) => environment.post({ type: 'error', id, error: error instanceof Error ? error.message : String(error) });
  async function cleanup() {
    if (closed) return; closed = true;
    // Start cancellation while this reader still owns its lock. Releasing ACK
    // first can let the read loop release its reader before cancellation begins.
    const cancelling=reader?.cancel();if(cancelling)void cancelling.catch(()=>{});
    releaseAck?.(); releaseAck = undefined;let failure:unknown;
    try{await openingDone;}catch(error){failure=error;}
    try{await cancelling;await reading;}catch(error){failure??=error;}
    try{writer?.releaseLock();}catch(error){failure??=error;}writer = undefined;
    try{if (port && openedHere) await port.close();}catch(error){failure??=error;}port = undefined; openedHere = false;
    streams.forEach(s => s.reset()); streams.clear();if(failure)throw failure;
  }
  function decode(stream: string, bytes: Uint8Array) {
    if (closed || !streams.has(stream)) throw new Error('Device worker is closed or stream is not initialized');
    const packets: DevicePacket[] = []; streams.get(stream)!.push(bytes, p => packets.push(p)); return packets;
  }
  async function read() {
    try {
      while (!closed) {
        const { done, value } = await reader!.read(); if (done) break;
        const receivedTimeMs = Date.now(), packets = decode('serial', value);
        const ack = new Promise<void>(resolve => { releaseAck = resolve; });
        environment.post({ type: 'packets', packets, receivedTimeMs }, transfers(packets));
        // At most one read/chunk waiting on the main thread or its asynchronous consumer.
        await ack; releaseAck = undefined;
      }
      if (!closed) { const packets: DevicePacket[] = []; streams.get('serial')!.finish(p => packets.push(p)); environment.post({ type: 'end', packets }, transfers(packets)); }
    } catch (e) { if (!closed) failure(undefined, e); }
    finally { reader?.releaseLock(); reader = undefined; }
  }
  return { async handle(message: DeviceWorkerRequest) {
    const id = 'id' in message ? message.id : undefined;
    try {
      if (message.type === 'ack') { releaseAck?.(); return; }
      if (message.type === 'close') { await cleanup(); post(message.id); return; }
      if (closed) throw new Error('Device worker is closed');
      if (message.type === 'init') {
        if (selectedProfile || initializing || !message.streams.length || message.streams.length > 16 || new Set(message.streams).size !== message.streams.length) throw new TypeError('One initialization with unique streams is required');
        const { profile: profileId, streams: requestedStreams, settings, environment: sensor } = structuredClone(message);
        initializing = true;
        try {
          const profile = await loadWorkerProfile(profileId);
          if (closed) throw new Error('Device worker is closed');
          streams = new Map(requestedStreams.map(stream => [stream, createProfileStream({ profile, stream, settings, environment: sensor })]));
          selectedProfile = profile;
          post(message.id);
        } finally {
          initializing = false;
        }
      } else if (message.type === 'decode') {
        if (port || opening) throw new Error('Serial worker owns decoding while reading');
        const packets = decode(message.stream, message.bytes); environment.post({ type: 'result', id: message.id, packets }, transfers(packets));
      } else if (message.type === 'serial-open') {
        if (opening || port || !selectedProfile?.serial || !streams.has('serial') || !environment.getPorts) throw new Error('Serial port is not available or already owned');
        opening = true;
        openingDone = new Promise(resolve => { finishOpening = resolve; });
        try {
          const bluetooth=message.bluetoothServiceClassId;
          if(bluetooth!==undefined?typeof bluetooth!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(bluetooth)||message.usbVendorId!==undefined||message.usbProductId!==undefined:!Number.isInteger(message.usbVendorId)||!Number.isInteger(message.usbProductId)||message.usbVendorId!<0||message.usbVendorId!>65535||message.usbProductId!<0||message.usbProductId!>65535)throw new Error('Explicit USB or RFCOMM selection required');
          const candidates = (await environment.getPorts()).filter(p => { const info = p.getInfo(); return info.usbVendorId === message.usbVendorId && info.usbProductId === message.usbProductId&&info.bluetoothServiceClassId===bluetooth; });
          if (candidates.length !== 1) throw new Error('Worker serial selection must match exactly one granted port');
          const selected = candidates[0]; const baudRate = message.baudRate ?? selectedProfile.serial.baudRate;
          if (!Number.isInteger(baudRate) || baudRate < 300 || baudRate > 12000000) throw new RangeError('Invalid baudRate');
          await selected.open({ baudRate, bufferSize: 65536 });
          if (closed) { await selected.close(); throw new Error('Serial port opened after worker closed'); }
          port = selected; openedHere = true;
          if (!port.readable || !port.writable) throw new Error('Serial port has no readable/writable streams');
          reader = port.readable.getReader(); writer = port.writable.getWriter(); post(message.id); reading = read();
        } finally { opening = false; finishOpening?.(); openingDone = finishOpening = undefined; }
      } else if (message.type === 'write') {
        if (!writer || writing || message.bytes.byteLength > 65536) throw new Error('Serial writer is unavailable, busy or command too large');
        writing = true; try { await writer.write(message.bytes); post(message.id); } finally { writing = false; }
      }
    } catch (e) { failure(id, e); if (message.type === 'serial-open') { try { await cleanup(); } catch (error) { failure(undefined, error); } } }
  } };
}
export function startDeviceWorker() {
  const runtime = createDeviceWorkerRuntime({
    post: (message, transfer = []) => globalThis.postMessage(message, { transfer }),
    getPorts: async () => {
      const serial = (navigator as Navigator & { serial?: { getPorts(): Promise<DeviceSerialPort[]> } }).serial;
      if (!serial) throw new Error('Web Serial is unavailable in this worker'); return serial.getPorts();
    }
  });
  globalThis.addEventListener('message', (event: MessageEvent<DeviceWorkerRequest>) => { void runtime.handle(event.data); });
}
