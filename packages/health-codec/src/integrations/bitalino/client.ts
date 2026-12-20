import { createSource, type SourceIdentity } from '../../core/index.js';
import type { SignalBlock } from '../../processing/processor.js';
import { BitalinoError, createBitalinoDecoder, decodeBitalinoState } from './codec.js';
import type { BitalinoChannel, BitalinoModel } from './codec.js';
/** A fresh, exclusively owned duplex byte port. read/close must support cancellation; one read and one write may overlap for shutdown. */
export interface BitalinoPort {
  readonly ready: Promise<void>; readonly closed: boolean;
  read(): Promise<{ readonly bytes: Uint8Array; readonly receivedTimeMs: number }>;
  write(bytes: Uint8Array): Promise<void>;
  close(): Promise<{ readonly forced: boolean }>;
}
export interface BitalinoBatch {
  readonly source: SourceIdentity; readonly sequence: number; readonly sampleRateHz: 1 | 10 | 100 | 1000;
  /** Number of received samples since this connection began. Not a device timestamp or exact loss-corrected acquisition index. */
  readonly firstReceivedSampleIndex: number;
  /** Receipt time of the final contributing transport chunk, not acquisition time. */
  readonly receivedTimeMs: number;
  /** Native four-bit counters, including wraparound. Multiples of 16 lost frames cannot be detected. */
  readonly sequences: Uint8Array;
  /** Four native digital bit rows; electrical directions/meaning depend on the actual hardware. */
  readonly digital: readonly [Uint8Array, Uint8Array, Uint8Array, Uint8Array];
  /** Unscaled ADC counts in selected-channel order. First four packed positions are 10-bit, later positions 6-bit. */
  readonly analog: readonly { readonly channel: BitalinoChannel; readonly resolutionBits: 10 | 6; readonly counts: Uint16Array }[];
  /** Owned complete frames, including digital, counter, padding and CRC bits. */
  readonly raw: Uint8Array;
  /** Loss evidence only. minimumMissingSamples is batch-local; exactDroppedSamples is always unknown. */
  readonly counter: { readonly bits: 4; readonly discontinuities: number; readonly totalDiscontinuities: number; readonly minimumMissingSamples: number; readonly exactDroppedSamples: null };
}
export interface BitalinoOptions<Model extends BitalinoModel = BitalinoModel> {
  readonly model: Model; readonly source: SourceIdentity; readonly channels: readonly BitalinoChannel[]; readonly sampleRateHz: 1 | 10 | 100 | 1000;
  /** Host/worker creates an already configured, idle device port. No hidden Bluetooth discovery or first-device guessing. */
  readonly openPort: (signal: AbortSignal) => BitalinoPort | Promise<BitalinoPort>;
  readonly signal?: AbortSignal;
  /** 1..4096 samples; default min(32, sampleRateHz). Whole-batch acquisition must fit timeoutMs. */
  readonly batchSamples?: number;
  /** Whole-operation deadline, including fragmented replies/pacing. Default 15000ms, range 1..300000. */
  readonly timeoutMs?: number;
  /** Command pacing required by the documented API. Default100ms, minimum100ms; no per-sample timers. */
  readonly commandIntervalMs?: number;
  /** Default fail: stop acquisition on visible sequence gaps. report retains raw counters but DSP refuses the discontinuous session. */
  readonly discontinuity?: 'fail' | 'report';
}
export interface BitalinoCloseReport {
  /** True if stop/transport cleanup failed or exceeded its bound; uncertain resources remain quarantined. */
  readonly forced: boolean;
  /** Local write accepted a stop byte; not a firmware acknowledgement or verified device state. */
  readonly stopCommandSent: boolean;
}
interface BitalinoBaseConnection {
  readonly closed: boolean; readonly state: 'idle' | 'acquiring' | 'closed'; readonly port: BitalinoPort;
  /** First read starts acquisition. There is no background drain or fabricated UTC clock. */
  read(): Promise<BitalinoBatch>;
  /** Initial idle state only. Native line and exact bytes; no unbounded version retry. */
  version(): Promise<{ readonly text: string; readonly raw: Uint8Array }>;
  /** Initial idle only: native threshold register 0..63. sent is a local write, not device acknowledgement. */
  setBatteryThreshold(value: number): Promise<{ sent: true }>;
  /** Best-effort stop then transport release; idempotent. Retains an explicit forced-cleanup report. */
  close(): Promise<BitalinoCloseReport>;
}
/** Model-specific native methods remain visible only on the relevant concrete model. */
export type BitalinoConnection<Model extends BitalinoModel = BitalinoModel> = BitalinoBaseConnection & (Model extends 'bitalino-1' ? {
  /** Original generation: four native 0/1 outputs, acquiring mode only; no automatic actuation. */
  setDigitalOutputs(values: readonly [0 | 1, 0 | 1, 0 | 1, 0 | 1]): Promise<{ sent: true }>;
} : {
  /** Initial idle only. Returns six ADC words, battery ADC, threshold, digital bits and owned raw bytes. */
  getState(): Promise<ReturnType<typeof decodeBitalinoState>>;
  /** Modern generation PWM: integer 0..255. Explicit two-part output command with pacing, no firmware ACK. */
  setPwm(value: number): Promise<{ sent: true }>;
  /** Modern generation: two native 0/1 outputs; sent means local transport acceptance only. */
  setDigitalOutputs(values: readonly [0 | 1, 0 | 1]): Promise<{ sent: true }>;
});
const ownership = new WeakSet<object>();
const integer = (n: number, min: number, max: number) => { if (!Number.isSafeInteger(n) || n < min || n > max) throw new BitalinoError('input');return n; };
/** Independent command/stream coordinator. No vendor runtime, raw-data resynchronization guessing or firmware-mode auto-detection. */
export async function connectBitalino<Model extends BitalinoModel>(input: BitalinoOptions<Model>): Promise<BitalinoConnection<Model>> {
  const options = { ...input }, decoder = createBitalinoDecoder(input.channels), source = createSource(input.source);
  if (!['bitalino-1', 'bitalino-2', 'bitalino-52'].includes(options.model) || ![1, 10, 100, 1000].includes(options.sampleRateHz) || typeof options.openPort !== 'function' || options.discontinuity !== undefined && !['fail', 'report'].includes(options.discontinuity)) throw new BitalinoError('input');
  const batchSize = integer(options.batchSamples ?? Math.min(32, options.sampleRateHz), 1, 4096), timeout = integer(options.timeoutMs ?? 15000, 1, 300000), interval = integer(options.commandIntervalMs ?? 100, 100, 1000);
  const lifetime = new AbortController();let port: BitalinoPort | undefined, closed = false, acquiring = false, closing: Promise<BitalinoCloseReport> | undefined, busy = false, stopRequired = false;
  let pending = new Uint8Array(0), offset = 0, receipt = 0, sampleIndex = 0, sequence = 0, previous: number | undefined, totalDiscontinuities = 0, nextCommandAt = 0;
  const cancel = new Set<(error: BitalinoError) => void>();
  const check = () => { if (closed || options.signal?.aborted) throw new BitalinoError(options.signal?.aborted ? 'aborted' : 'closed'); };
  const bounded = <T>(operation: () => Promise<T>, max = timeout, allowClosed = false): Promise<T> => new Promise((resolve, reject) => {
    if (!allowClosed) { try { check(); } catch (e) { reject(e);return; } }
    let done = false;const finish = (error?: unknown, value?: T) => { if (done) return;done = true;clearTimeout(timer);cancel.delete(abort);if (error) reject(error);else resolve(value as T); };
    const abort = (error: BitalinoError) => finish(error);
    const timer = setTimeout(() => { finish(new BitalinoError('deadline'));if (!allowClosed) void close().catch(() => {}); }, max);
    if (!allowClosed) cancel.add(abort);
    Promise.resolve().then(operation).then(value => finish(undefined, value), error => finish(error instanceof BitalinoError ? error : new BitalinoError('transport')));
  });
  async function close(): Promise<BitalinoCloseReport> {
    if (closing) return closing;
    closed = true;options.signal?.removeEventListener('abort', aborted);for (const abort of [...cancel]) abort(new BitalinoError(options.signal?.aborted ? 'aborted' : 'closed'));
    closing = (async () => {
      let stopCommandSent = false, forced = false;
      if (port) {
        if (stopRequired) { try { await bounded(async () => { const remaining = nextCommandAt - Date.now();if (remaining > 0) await new Promise(resolve => setTimeout(resolve, remaining));await port!.write(Uint8Array.of(0)); }, Math.min(timeout, 2000), true);stopCommandSent = true; } catch { forced = true; } }
        lifetime.abort();try { const report = await bounded(() => port!.close(), Math.min(timeout, 2000), true);forced ||= report.forced || !port!.closed; } catch { forced = true; }
        if (!forced && port.closed) ownership.delete(port);
      } else lifetime.abort();
      pending = new Uint8Array(0);return { forced, stopCommandSent };
    })();return closing;
  }
  const aborted = () => { void close().catch(() => {}); };options.signal?.addEventListener('abort', aborted, { once: true });
  const wait = () => bounded(() => new Promise(resolve => setTimeout(resolve, interval)));
  const send = async (bytes: Uint8Array) => {
    const remaining = nextCommandAt - Date.now();if (remaining > 0) await bounded(() => new Promise(resolve => setTimeout(resolve, remaining)));
    await bounded(() => port!.write(bytes));nextCommandAt = Date.now() + interval;check();
  };
  const replenish = async () => {
    check();if (offset === pending.length) {
      const packet = await bounded(() => port!.read());check();
      if (!(packet.bytes instanceof Uint8Array) || !(packet.bytes.buffer instanceof ArrayBuffer) || !packet.bytes.length || packet.bytes.length > 65536 || !Number.isFinite(packet.receivedTimeMs)) throw new BitalinoError('capacity');
      pending = packet.bytes.slice();offset = 0;receipt = packet.receivedTimeMs;
    }
  };
  const byte = async () => { if (offset === pending.length) await replenish();return pending[offset++]; };
  const exactInto = async (output: Uint8Array, start: number, count: number) => {
    let copied = 0;while (copied < count) { if (offset === pending.length) await replenish();const n = Math.min(count - copied, pending.length - offset);output.set(pending.subarray(offset, offset + n), start + copied);offset += n;copied += n; }
  };
  const exact = async (count: number) => { const bytes = new Uint8Array(count);await exactInto(bytes, 0, count);return bytes; };
  const operation = async <T>(action: () => Promise<T>, idle = false): Promise<T> => {
    check();if (busy) throw new BitalinoError('busy');if (idle && acquiring) throw new BitalinoError('busy');busy = true;
    try { return await bounded(action); }
    catch (error) { await close();throw error instanceof BitalinoError ? error : new BitalinoError('transport'); }
    finally { busy = false; }
  };
  try {
    check();const opening = Promise.resolve().then(() => options.openPort(lifetime.signal)).then(async candidate => {
      if (!candidate || typeof candidate.read !== 'function' || typeof candidate.write !== 'function' || typeof candidate.close !== 'function' || candidate.closed || ownership.has(candidate)) throw new BitalinoError('ownership');
      ownership.add(candidate);
      // A late non-cancelable open is closed independently of an already-settled startup timeout.
      if (closed) { try { const report = await candidate.close();if (!report.forced && candidate.closed) ownership.delete(candidate); } catch {}throw new BitalinoError('closed'); }
      port = candidate;return candidate;
    });
    await bounded(() => opening);check();await bounded(() => port!.ready);check();
    const api = {
      port: port!, get closed() { return closed; }, get state() { return closed ? 'closed' as const : acquiring ? 'acquiring' as const : 'idle' as const; }, close,
      version: () => operation(async () => {
        await send(Uint8Array.of(7));const bytes: number[] = [];
        while (bytes.length < 256) { const v = await byte();bytes.push(v);if (v === 10) break; }
        if (bytes[bytes.length - 1] !== 10) throw new BitalinoError('capacity');
        const raw = Uint8Array.from(bytes), text = new TextDecoder('utf-8', { fatal: true }).decode(raw).trim();
        if (!text.startsWith('BITalino')) throw new BitalinoError('input');return { text, raw };
      }, true),
      getState: () => operation(async () => {
        if (options.model === 'bitalino-1') throw new BitalinoError('unsupported');
        await send(Uint8Array.of(11));return decodeBitalinoState(await exact(options.model === 'bitalino-52' ? 17 : 16), options.model);
      }, true),
      setBatteryThreshold: (value: number) => operation(async () => { await send(Uint8Array.of(integer(value, 0, 63) << 2));await wait();return { sent: true as const }; }, true),
      setPwm: (value: number) => operation(async () => { if (options.model === 'bitalino-1') throw new BitalinoError('unsupported');const pwm = integer(value, 0, 255);await send(Uint8Array.of(163));await wait();await send(Uint8Array.of(pwm));await wait();return { sent: true as const }; }),
      setDigitalOutputs: (values: readonly number[]) => operation(async () => {
        const n = options.model === 'bitalino-1' ? 4 : 2;
        if (!Array.isArray(values) || values.length !== n || values.some(v => v !== 0 && v !== 1) || options.model === 'bitalino-1' && !acquiring) throw new BitalinoError('input');
        await send(Uint8Array.of(values.reduce((word, value, i) => word | value << (i + 2), options.model === 'bitalino-1' ? 3 : 179)));await wait();return { sent: true as const };
      }),
      read: () => operation(async (): Promise<BitalinoBatch> => {
        if (!acquiring) {
          await send(Uint8Array.of([1, 10, 100, 1000].indexOf(options.sampleRateHz) << 6 | 3));await wait();
          stopRequired = true;await send(Uint8Array.of(decoder.channels.reduce<number>((mask, channel) => mask | 1 << (channel + 2), 1)));acquiring = true;
        }
        const sequences = new Uint8Array(batchSize), digital = Array.from({ length: 4 }, () => new Uint8Array(batchSize)) as [Uint8Array, Uint8Array, Uint8Array, Uint8Array], analog = decoder.channels.map((channel, i) => ({ channel, resolutionBits: decoder.resolutionBits[i], counts: new Uint16Array(batchSize) }));
        const raw = new Uint8Array(decoder.frameBytes * batchSize), analogBuffers = analog.map(c => c.counts);let discontinuities = 0, minimumMissingSamples = 0;
        for (let i = 0; i < batchSize; i++) {
          await exactInto(raw, i * decoder.frameBytes, decoder.frameBytes);
          const frame = raw.subarray(i * decoder.frameBytes, (i + 1) * decoder.frameBytes), counter = decoder.writeFrame(frame, analogBuffers, digital, sequences, i);
          if (previous !== undefined && counter !== ((previous + 1) & 15)) { discontinuities++;totalDiscontinuities++;minimumMissingSamples += Math.max(0, (counter - previous + 16) % 16 - 1);if (options.discontinuity !== 'report') throw new BitalinoError('discontinuity'); }
          previous = counter;
        }
        const batch: BitalinoBatch = { source, sequence: sequence++, sampleRateHz: options.sampleRateHz, firstReceivedSampleIndex: sampleIndex, receivedTimeMs: receipt, sequences, digital, analog, raw,
          counter: { bits: 4, discontinuities, totalDiscontinuities, minimumMissingSamples, exactDroppedSamples: null } };
        sampleIndex += batchSize;return batch;
      }),
    };
    const descriptors = Object.getOwnPropertyDescriptors(api);
    if (options.model === 'bitalino-1') { Reflect.deleteProperty(descriptors, 'getState');Reflect.deleteProperty(descriptors, 'setPwm'); }
    return Object.freeze(Object.defineProperties({}, descriptors)) as BitalinoConnection<Model>;
  } catch (error) { await close();throw error instanceof BitalinoError ? error : new BitalinoError('transport'); }
}
export interface BitalinoCalibration { readonly scale: number; readonly offset?: number; readonly unit: string }
/** Explicit calibration on new arrays. No sensor gain/supply/placement is guessed, and discontinuous sessions cannot be made dense silently. */
export function bitalinoBatchToSignalBlock(batch: BitalinoBatch, options: { channels?: readonly BitalinoChannel[]; calibration?: Partial<Record<BitalinoChannel, BitalinoCalibration>> } = {}): SignalBlock {
  if (batch.counter.totalDiscontinuities || !Number.isSafeInteger(batch.firstReceivedSampleIndex) || batch.firstReceivedSampleIndex < 0) throw new BitalinoError('discontinuity');
  if (!(batch.sequences instanceof Uint8Array) || !(batch.sequences.buffer instanceof ArrayBuffer) || !batch.sequences.length || batch.sequences.length > 4096 || !Number.isSafeInteger(batch.sequence) || batch.sequence < 0 || ![1, 10, 100, 1000].includes(batch.sampleRateHz)) throw new BitalinoError('input');
  const selection = options.channels ?? batch.analog.map(c => c.channel);
  if (!selection.length || new Set(selection).size !== selection.length) throw new BitalinoError('input');
  const channels = selection.map(id => {
    const row = batch.analog.find(c => c.channel === id), calibration = options.calibration?.[id];
    if (!row || !(row.counts instanceof Uint16Array) || !(row.counts.buffer instanceof ArrayBuffer) || row.counts.length !== batch.sequences.length || calibration && (!Number.isFinite(calibration.scale) || !Number.isFinite(calibration.offset ?? 0) || typeof calibration.unit !== 'string' || !calibration.unit.trim())) throw new BitalinoError('input');
    const values = Float64Array.from(row.counts, n => n * (calibration?.scale ?? 1) + (calibration?.offset ?? 0));
    if (!values.every(Number.isFinite)) throw new BitalinoError('input');
    return { key: `analog:${id}`, unit: calibration?.unit ?? 'adc-count', values };
  });
  return { source: createSource(batch.source), streamId: 'bitalino', sequence: batch.sequence, sampleRateHz: batch.sampleRateHz, startTimeMs: batch.firstReceivedSampleIndex * 1000 / batch.sampleRateHz, clockId: `bitalino:${batch.source.connectionId}:nominal-received-samples`, channels };
}
