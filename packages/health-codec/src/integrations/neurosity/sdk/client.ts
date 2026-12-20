import { createSource, type SourceIdentity } from '../../../core/index.js';
import type { SignalBlock } from '../../../processing/processor.js';
import { neurosityStreams } from './models.js';
import type { NeurositySdk, NeurosityObservable, NeurositySubscription, NeurosityDeviceInfo, NeurosityStream, NeurosityReading, NeurosityReadingFor, NeurosityStreamingState } from './models.js';
import { NeurosityError, validateNeurosityDevice, validateNeurosityReading } from './validate.js';
export { NeurosityError } from './validate.js';
const used = new WeakSet<object>();
export interface NeurosityFactory<Sdk extends NeurositySdk> {
  /** Must return a fresh, exclusively owned SDK. Configure autoSelectDevice:false and transport here.
   * Browser Bluetooth choosers belong in a user gesture, not an automatic retry.
   */
  createClient(): Sdk | Promise<Sdk>;
  /** Required host-owned SDK teardown. This wrapper first unsubscribes all its observers.
   * SDK disconnect() alone closes only the active transport; stop auto-connect and release authentication/cloud resources as appropriate.
   * Reusing a disposed SDK is refused. Native calls cannot be forcibly cancelled by JavaScript.
   */
  dispose(sdk: Sdk): void | Promise<void>;
}
export interface NeurositySetup<Sdk extends NeurositySdk> {
  /** Exact, explicitly chosen claimed device ID; no first-device/account guessing. */
  readonly deviceId: string;
  /** Host owns API-key/password/custom-token/OAuth login and refresh. Never copied into readings or diagnostics. */
  readonly authenticate: (sdk: Sdk) => void | Promise<void>;
  /** Optional authenticated UID binding. A change after setup always closes collection. */
  readonly expectedUserId?: string;
}
export interface NeurosityConnection<Sdk extends NeurositySdk> {
  readonly sdk: Sdk;
  readonly info: NeurosityDeviceInfo;
  readonly closed: boolean;
  readonly streamingState: Readonly<NeurosityStreamingState> | null;
  /** Only selected streams are subscribed. Subscription alone can activate upstream device/cloud acquisition. */
  start(streams: readonly NeurosityStream[]): void;
  /** Unsubscribe acquisition while retaining account/device guard observers. */
  stop(): void;
  /** Unsubscribe synchronously, then await host disposal. Fences late SDK callbacks and pending setup. */
  close(): Promise<void>;
  stats(): { received: number; pending: number; retainedBytes: number };
}
export type NeurosityConnectOptions<Sdk extends NeurositySdk> = NeurosityFactory<Sdk> & NeurositySetup<Sdk> & {
  readonly signal?: AbortSignal;
  readonly onReading: (reading: NeurosityReading) => void | Promise<void>;
  readonly onError?: (error: NeurosityError) => void;
  readonly maxBufferedReadings?: number;
  readonly maxBufferedBytes?: number;
  readonly clock?: () => number;
};
const bounded = (v: number, min: number, max: number) => { if (!Number.isSafeInteger(v) || v < min || v > max) throw new RangeError('Invalid Neurosity bounds');return v; };
/** Read-only collection bridge for an explicitly owned official SDK. No runtime import, login, polling or device choice at construction.
 * Native SDK subscriptions push without ACK; overflow visibly closes acquisition, never replaces old EEG epochs.
 */
export async function connectNeurosity<Sdk extends NeurositySdk>(options: NeurosityConnectOptions<Sdk>): Promise<NeurosityConnection<Sdk>> {
  if (typeof options.createClient !== 'function' || typeof options.dispose !== 'function' || typeof options.authenticate !== 'function' || typeof options.onReading !== 'function' || typeof options.deviceId !== 'string' || !options.deviceId.trim() || options.deviceId.length > 256 || options.expectedUserId !== undefined && (typeof options.expectedUserId !== 'string' || !options.expectedUserId)) throw new TypeError('Explicit Neurosity owner/device lifecycle required');
  const maxCount = bounded(options.maxBufferedReadings ?? 4, 1, 64), maxBytes = bounded(options.maxBufferedBytes ?? 1048576, 1, 67108864);
  let sdk: Sdk | undefined, disposal: Promise<void> | undefined, closed = false, closing: Promise<void> | undefined, cleanup: (() => Promise<void>) | undefined;
  const check = () => { if (options.signal?.aborted) throw new NeurosityError('aborted');if (closed) throw new NeurosityError('closed'); };
  const dispose = () => { if (sdk && !disposal) { const owned = sdk;disposal = Promise.resolve().then(() => options.dispose(owned)); }return disposal ?? Promise.resolve(); };
  try {
    check();sdk = await options.createClient();
    if (!sdk || typeof sdk !== 'object' || used.has(sdk)) { sdk = undefined;throw new NeurosityError('sdk-reused'); }
    used.add(sdk);check();
    await options.authenticate(sdk);check();
    const selected = await sdk.selectDevice(devices => {
      check();if (!Array.isArray(devices) || devices.length > 1024) throw new NeurosityError('invalid-output');
      const matches = devices.filter(d => d.deviceId === options.deviceId);
      if (matches.length !== 1) throw new NeurosityError('identity-changed');return matches[0];
    });check();validateNeurosityDevice(selected);
    if (selected.deviceId !== options.deviceId) throw new NeurosityError('identity-changed');
    const actual = await sdk.getSelectedDevice();check();if (actual?.deviceId !== options.deviceId) throw new NeurosityError('identity-changed');
    const info = await sdk.getInfo();check();validateNeurosityDevice(info);
    if (info.deviceId !== options.deviceId) throw new NeurosityError('identity-changed');
    // Detach small format metadata once so later SDK mutations cannot retarget channel/rate validation.
    const format: NeurosityDeviceInfo = { ...info, channelNames: [...info.channelNames] };
    type Slot = { subscription?: NeurositySubscription; cancelled: boolean };
    const guards = new Set<Slot>(), acquisition = new Set<Slot>();
    let generation = 0, active = false, received = 0, pending = 0, bytes = 0, owner: string | undefined, transport: Readonly<NeurosityStreamingState> | null = null;
    let authReadyResolve!: () => void, authReadyReject!: (e: NeurosityError) => void;
    const authReady = new Promise<void>((resolve, reject) => { authReadyResolve = resolve;authReadyReject = reject; });
    void authReady.catch(() => {});
    const cancel = (slots: Set<Slot>) => { for (const slot of slots) { slot.cancelled = true;try { slot.subscription?.unsubscribe(); } catch {} }slots.clear(); };
    const stop = () => { generation++;active = false;cancel(acquisition); };
    const close = (): Promise<void> => {
      if (closing) return closing;
      closed = true;stop();cancel(guards);options.signal?.removeEventListener('abort', aborted);authReadyReject(new NeurosityError('closed'));
      closing = Promise.resolve().then(dispose);return closing;
    };
    cleanup = close;
    const fail = (error: unknown) => {
      if (closed) return;
      const clean = error instanceof NeurosityError ? error : new NeurosityError('source-error');
      authReadyReject(clean);void close().catch(() => {});try { options.onError?.(clean); } catch {}
    };
    const aborted = () => fail(new NeurosityError('aborted'));
    options.signal?.addEventListener('abort', aborted, { once: true });
    const subscribe = (source: NeurosityObservable<unknown>, slots: Set<Slot>, next: (value: unknown) => void, terminal = true) => {
      const slot: Slot = { cancelled: false };slots.add(slot);
      try {
        slot.subscription = source.subscribe({ next: value => { if (!closed && !slot.cancelled) { try { next(value); } catch (error) { fail(error); } } }, error: fail, complete: () => { if (terminal && !closed && !slot.cancelled) fail(new NeurosityError('source-error')); } });
        if (!slot.subscription || typeof slot.subscription.unsubscribe !== 'function') throw new NeurosityError('invalid-output');
        if (closed || slot.cancelled) slot.subscription.unsubscribe();
      } catch (error) { fail(error); }
    };
    subscribe(sdk.onAuthStateChanged(), guards, value => {
      const uid = value && typeof value === 'object' ? (value as { uid?: unknown }).uid : undefined;
      if (typeof uid !== 'string' || !uid || owner !== undefined && uid !== owner || options.expectedUserId !== undefined && uid !== options.expectedUserId) throw new NeurosityError('identity-changed');
      owner = uid;authReadyResolve();
    });
    if (!closed) subscribe(sdk.onDeviceChange(), guards, value => {
      if (!value || typeof value !== 'object' || (value as { deviceId?: unknown }).deviceId !== options.deviceId) throw new NeurosityError('identity-changed');
    });
    if (!closed) subscribe(sdk.streamingState(), guards, value => {
      validateNeurosityReading('streamingState', value, format);transport = Object.freeze({ ...(value as NeurosityStreamingState) });
    });
    await authReady;check();
    const resolveStream = (kind: NeurosityStream): NeurosityObservable<unknown> => {
      if (['raw', 'rawUnfiltered', 'psd', 'powerByBand'].includes(kind)) return sdk!.brainwaves(kind as 'raw');
      if (kind === 'signalQualityV2' && !sdk!.signalQualityV2) throw new NeurosityError('unsupported');
      return (sdk![kind as Exclude<NeurosityStream, 'raw' | 'rawUnfiltered' | 'psd' | 'powerByBand'>] as () => NeurosityObservable<unknown>).call(sdk);
    };
    return Object.freeze({
      sdk, info: Object.freeze({ ...format, channelNames: Object.freeze([...format.channelNames]) }) as unknown as NeurosityDeviceInfo,
      get closed() { return closed; }, get streamingState() { return transport; }, stop, close,
      stats: () => ({ received, pending, retainedBytes: bytes }),
      start(streams: readonly NeurosityStream[]) {
        check();if (active) throw new NeurosityError('busy');
        if (!Array.isArray(streams) || !streams.length || streams.length > neurosityStreams.length || new Set(streams).size !== streams.length || streams.some(k => !neurosityStreams.includes(k))) throw new TypeError('Select Neurosity streams explicitly');
        // Resolve all methods before subscribing; a missing optional method cannot leave partial acquisition.
        const sources = streams.map(kind => [kind, resolveStream(kind)] as const);check();active = true;const epoch = ++generation;
        for (const [kind, source] of sources) {
          if (closed || epoch !== generation) break;
          subscribe(source, acquisition, value => {
            if (epoch !== generation || !active) return;
            const cost = validateNeurosityReading(kind, value, format) + 1024;
            if (pending >= maxCount || bytes + cost > maxBytes) throw new NeurosityError('capacity');
            const receivedTimeMs = (options.clock ?? Date.now)();if (!Number.isFinite(receivedTimeMs)) throw new NeurosityError('invalid-output');
            const reading = Object.freeze({ kind, native: value, deviceId: format.deviceId, receivedTimeMs, transport }) as NeurosityReading;
            received++;pending++;bytes += cost;
            let result: void | Promise<void>;
            try { result = options.onReading(reading); }
            catch (error) { pending--;bytes -= cost;throw error; }
            void Promise.resolve(result).catch(fail).finally(() => { pending--;bytes -= cost; });
          });
        }
        check();
      },
    });
  } catch (error) {
    if (cleanup) await cleanup().catch(() => {});else { closed = true;await dispose().catch(() => {}); }
    throw error instanceof NeurosityError ? error : new NeurosityError('source-error');
  }
}
/** Explicit one-copy conversion for worker DSP. Original epoch remains untouched; PSD/band powers are not time-domain samples.
 * Native start time/sample rate are used nominally; this does not establish LSL synchronization or per-sample timing precision.
 * The caller declares units because firmware/SDK revisions must be verified before physical scaling is asserted.
 */
export function neurosityEpochToSignalBlock(reading: NeurosityReadingFor<'raw' | 'rawUnfiltered'>, options: { source: SourceIdentity; sequence: number; unit: string; clockId?: string }): SignalBlock {
  if (!['raw', 'rawUnfiltered'].includes(reading.kind) || options.source.deviceId !== reading.deviceId || !Number.isSafeInteger(options.sequence) || options.sequence < 0 || typeof options.unit !== 'string' || !options.unit.trim()) throw new NeurosityError('invalid-output');
  const epoch = reading.native;
  const device = { channels: epoch.info.channelNames.length, channelNames: epoch.info.channelNames, samplingRate: epoch.info.samplingRate } as NeurosityDeviceInfo;
  validateNeurosityReading(reading.kind, epoch, device);
  return { source: createSource(options.source), sequence: options.sequence, streamId: `neurosity:${reading.kind}`, sampleRateHz: epoch.info.samplingRate, startTimeMs: epoch.info.startTime,
    clockId: options.clockId ?? `neurosity:${reading.deviceId}:device-unix-ms`, channels: epoch.data.map((row, i) => ({ key: epoch.info.channelNames[i], unit: options.unit, values: Float64Array.from(row) })) };
}
