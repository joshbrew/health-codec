import { createSource, type SourceIdentity } from '../../core/index.js';
import { SignalProcessor, type SignalBlock } from '../../processing/processor.js';
import { integer, positive } from '../../processing/filters.js';
import { validateSerialOptions, type SerialPortHandle, type SerialPortInfo, type SerialWorkerConfig } from './options.js';
import { serialProfiles, type SerialProfile } from './profile.js';
/** Port identifiers are not unique hardware IDs. Never guess when multiple approved ports match. */
export function matchSerialPort(ports: readonly SerialPortHandle[], info: SerialPortInfo): SerialPortHandle {
  const keys = ['usbVendorId', 'usbProductId', 'bluetoothServiceClassId'] as const;
  const candidates = ports.filter(port => { const current = port.getInfo(); return keys.every(k => current[k] === info[k]); });
  if (candidates.length !== 1) throw new Error(candidates.length ? 'Ambiguous serial selection: multiple authorized ports share these identifiers' : 'Selected serial port is unavailable in this worker');
  return candidates[0];
}
export interface SerialSessionRuntime {
  getPorts(): Promise<SerialPortHandle[]>;
  post(message: unknown, transfer?: ArrayBuffer[]): void;
  now?(): number;
}
/** Worker-owned acquisition. One retained input chunk, one partial frame, one output batch plus bounded transferred batches. */
export function createSerialSession(runtime: SerialSessionRuntime, profiles: Readonly<Record<string, SerialProfile>> = serialProfiles) {
  let started = false, stopped = false, reason = 'requested';
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined, port: SerialPortHandle | undefined;
  let opened = false, cancellation: Promise<void> | undefined;
  const pending = new Set<number>(); let wake: (() => void) | undefined;
  const notify = () => { wake?.(); wake = undefined; };
  const waitUntil = async (condition: () => boolean) => { while (!stopped && !condition()) await new Promise<void>(resolve => { wake = resolve; }); };
  const stop = () => {
    if (stopped) return; stopped = true; notify();
    if (reader) cancellation = reader.cancel().catch(() => {});
  };
  const run = async (config: SerialWorkerConfig) => {
    try {
      validateSerialOptions(config);
      if (!Object.hasOwn(profiles, config.profile)) throw new Error(`Unknown serial profile: ${config.profile}`);
      const codec = profiles[config.profile].create(config.settings);
      integer(codec.frameBytes, 1, 1_048_576, 'frameBytes'); positive(codec.sampleRateHz, 'sampleRateHz'); integer(codec.channels.length, 1, 256, 'channels');
      const batchSamples = config.batchSamples ?? 128;
      if (batchSamples * codec.channels.length > (config.processing?.maxSamplesPerBlock ?? 1_048_576)) throw new RangeError('Serial batch exceeds processor sample budget');
      const source = createSource(config.source), processor = new SignalProcessor(config.processing ?? { channels: {} });
      const makeBlock = (values: Float64Array[], sequence: number, startTimeMs: number): SignalBlock => ({ source, streamId: config.profile, sequence, sampleRateHz: codec.sampleRateHz, startTimeMs, clockId: `host-estimated:${source.connectionId}`, channels: codec.channels.map((c, i) => ({ ...c, values: values[i] })) });
      // Validate the codec channels and filter parameters before opening hardware.
      processor.process(makeBlock(codec.channels.map(() => new Float64Array(1)), 0, 0)); processor.reset();
      const ports = await runtime.getPorts(); if (stopped) return;
      port = matchSerialPort(ports, config.selection);
      if (port.readable) throw new Error('Serial port is already open');
      await port.open({ bufferSize: 65536, ...config.open }); opened = true;
      if (stopped) return;
      const stream = (port as SerialPortHandle).readable;
      if (!stream) throw new Error('Serial port has no readable stream');
      const activeReader = stream.getReader(); reader = activeReader; runtime.post({ type: 'ready', source });
      const partial = new Uint8Array(codec.frameBytes); let partialCount = 0, filled = 0, sequence = 0, sampleCount = 0;
      let anchor: number | undefined, values = codec.channels.map(() => new Float64Array(batchSamples));
      const emit = async (count: number) => {
        await waitUntil(() => pending.size < (config.maxInFlight ?? 2)); if (stopped) return;
        const owned = count === batchSamples ? values : values.map(v => v.slice(0, count));
        const block = processor.process(makeBlock(owned, sequence, anchor! + sampleCount * 1000 / codec.sampleRateHz), { inPlace: true });
        const id = sequence++; pending.add(id); sampleCount += count;
        runtime.post({ type: 'block', id, block }, [...new Set(block.channels.map(c => c.values.buffer as ArrayBuffer))]);
        values = codec.channels.map(() => new Float64Array(batchSamples)); filled = 0;
      };
      while (!stopped) {
        await waitUntil(() => pending.size < (config.maxInFlight ?? 2)); if (stopped) break;
        const result = await activeReader.read(); if (stopped) break;
        if (result.done) {
          if (filled) await emit(filled);
          if (partialCount) throw new Error('Serial stream ended with a truncated frame');
          await waitUntil(() => pending.size === 0); if (!stopped) reason = 'ended'; break;
        }
        const bytes = result.value;
        if (!(bytes instanceof Uint8Array) || bytes.byteLength > (config.maxReadBytes ?? 1_048_576)) throw new RangeError('Serial read exceeds byte budget or has invalid type');
        let offset = 0; const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        while (offset < bytes.length && !stopped) {
          if (partialCount || bytes.length - offset < codec.frameBytes) {
            const n = Math.min(codec.frameBytes - partialCount, bytes.length - offset);
            partial.set(bytes.subarray(offset, offset + n), partialCount); partialCount += n; offset += n;
            if (partialCount < codec.frameBytes) continue;
            codec.decodeFrame(new DataView(partial.buffer), 0, values, filled); partialCount = 0;
          } else { codec.decodeFrame(view, offset, values, filled); offset += codec.frameBytes; }
          anchor ??= (runtime.now ?? Date.now)(); filled++;
          if (filled === batchSamples) await emit(filled);
        }
      }
    } catch (error) {
      if (!stopped) { reason = 'error'; const e = error instanceof Error ? error : new Error(String(error)); runtime.post({ type: 'error', error: { name: e.name, message: e.message } }); }
    } finally {
      stopped = true; notify(); pending.clear();
      try { if (cancellation) await cancellation; else await reader?.cancel(); } catch { /* Continue releasing port on read cancellation failure. */ }
      try { reader?.releaseLock(); } catch { /* Forced host termination has its own deadline. */ }
      if (opened) try { await port?.close(); } catch (error) { runtime.post({ type: 'error', error: { name: 'Error', message: `Serial port close failed: ${String(error)}` } }); }
      runtime.post({ type: 'closed', reason });
    }
  };
  return {
    handle(message: any) {
      if (message.type === 'start') {
        if (started) { runtime.post({ type: 'error', error: { name: 'Error', message: 'Serial session already started' } }); return; }
        started = true; void run(structuredClone(message.config));
      } else if (message.type === 'ack') { if (pending.delete(message.id)) notify(); }
      else if (message.type === 'close') {
        stop();
        if (!started) { started = true; runtime.post({ type: 'closed', reason: 'requested' }); }
      }
    }
  };
}
