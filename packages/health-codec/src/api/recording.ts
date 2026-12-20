import {
  createSampleBuffer,
  type BufferOptions,
  type SampleBatch,
  type SampleBlock,
  type SamplePoint,
} from './sample-buffer.js';
import type { HealthFailure, HealthMetric } from './types.js';
import type { EdfWaveform } from '../files/edf-device.js';

/** The reason this particular subscription ended. The device may still be connected. */
export type StreamEnd =
  { reason: 'done' | 'stopped' } | { reason: 'error'; error: Error | HealthFailure };

export interface StreamEvents {
  /** Called once if the driver, data conversion or your callback failed. */
  onError?: (error: Error | HealthFailure) => void | Promise<void>;
  /** Called after the last callback and iterator cleanup, even after an error. */
  onStop?: (result: StreamEnd) => void | Promise<void>;
}
export interface Subscription {
  /** Resolves after cleanup. Check reason and error even when you don't use callbacks. */
  readonly done: Promise<StreamEnd>;
  /** Request cancellation. Wait for the current callback and cleanup before starting another reader. */
  stop(): Promise<StreamEnd>;
}
export type OnData<Data, Reading> = (
  data: Data,
  reading: Reading,
) => void | boolean | Promise<void | boolean>;
export interface SubscribeOptions<Data, Reading> extends StreamEvents {
  /** Decoded data first. The second argument contains source, receipt time and raw data.
   * Return false to finish. An async callback delays the next driver read. */
  onData: OnData<Data, Reading>;
}
export interface RecordOptions<Data, Reading> extends BufferOptions, StreamEvents {
  /** Map a native reading to one point or a block. Return undefined to skip it.
   * Keep this synchronous. By default we recognize numeric bridge batches,
   * SignalBlock, SamplePoint, same-rate EDF/BDF and standard Bluetooth heart rate. */
  select?: (data: Data, reading: Reading) => SamplePoint | SampleBlock | undefined;
  /** Samples per channel for getBatch() and onBatch. Defaults to 128 or capacity if smaller. */
  batchSize?: number;
  /** Send a partial batch this many milliseconds after the first available sample. */
  maxWaitMs?: number;
  /** Runs independently of acquisition. One callback at a time. Check batch.missed for rollover.
   * A final short batch is delivered on stop. Return false to end recording. */
  onBatch?: (batch: SampleBatch) => void | boolean | Promise<void | boolean>;
}
export interface BatchOptions {
  /** Start at an earlier read's nextCursor. Default 0 reports any loss since recording began. */
  cursor?: number;
  /** Flush a partial batch after this many milliseconds. No timer runs while empty. */
  maxWaitMs?: number;
  /** Stops just this reader. */
  signal?: AbortSignal;
}
export interface Recording
  extends Subscription, Omit<ReturnType<typeof createSampleBuffer>, 'push'> {
  /** Wait for the next unread samples per channel. Uses batchSize and maxWaitMs from record()
   * unless overridden. The wait timer starts with the first available sample.
   * Await one call at a time. Each successful read advances only this reader.
   * A final batch can be short. Once drained, resolves undefined on stop or completion
   * and rejects on a stream error. Aborting the wait rejects without stopping recording. */
  getBatch(size?: number, options?: Omit<BatchOptions, 'cursor'>): Promise<SampleBatch | undefined>;
  /** Each reader has its own position. Finishes with the remaining samples when recording ends. */
  batches(size: number, options?: BatchOptions): AsyncGenerator<SampleBatch>;
}

type Reading = { status: 'ok'; data: Partial<Record<HealthMetric, unknown>> };
type Open = (
  metric: HealthMetric,
  request: unknown,
  signal: AbortSignal,
) => AsyncIterable<unknown>;
type Options = SubscribeOptions<unknown, Reading> | RecordOptions<unknown, Reading>;
const asError = (e: unknown) =>
  e instanceof Error ? e : new Error('Stream callback failed');

function checkSize(size: number, capacity: number, wait?: number) {
  if (!Number.isSafeInteger(size) || size < 1 || size > capacity)
    throw new RangeError('Batch size must be between 1 and the recording capacity');
  if (wait !== undefined && (!Number.isSafeInteger(wait) || wait < 1 || wait > 2147483647))
    throw new RangeError('Invalid maxWaitMs');
}

// EDF and BDF can mix rates in one record. The record onset also preserves gaps.
function fileSamples(record: EdfWaveform): SampleBlock | undefined {
  if (record.done && !record.channels.length) return;
  const rate = record.channels[0]?.signal.sampleRateHz;
  if (
    record.onsetSeconds === null ||
    !rate ||
    record.channels.some(({ signal }) => signal.sampleRateHz !== rate)
  ) {
    throw new TypeError(
      'Use select to choose channels with one sample rate and a known onset',
    );
  }
  return {
    clockId: record.clockId,
    startTimeMs: record.onsetSeconds * 1000,
    sampleRateHz: rate,
    channels: record.channels.map(({ signal, digital, physical }) => ({
      key: `signal:${signal.index}`,
      unit: physical ? signal.unit : 'count',
      values: physical ?? digital,
    })),
  };
}

function nativeSamples(
  metric: HealthMetric,
  data: unknown,
): SampleBlock | SamplePoint | undefined {
  if (data && typeof data === 'object') {
    if (
      'clockId' in data &&
      typeof data.clockId === 'string' &&
      data.clockId.startsWith('edf-recording-seconds:') &&
      'onsetSeconds' in data
    )
      return fileSamples(data as EdfWaveform);
    if (
      'clockId' in data &&
      (('channels' in data &&
        Array.isArray(data.channels) &&
        data.channels[0]?.values !== undefined &&
        ('timestamps' in data || 'timestampsMs' in data || 'startTimeMs' in data)) ||
        ('timeMs' in data && 'value' in data))
    )
      return data as SampleBlock | SamplePoint;
    if (
      metric === 'heartRate' &&
      'hr' in data &&
      typeof data.hr === 'number' &&
      'timestamp' in data &&
      typeof data.timestamp === 'number' &&
      'source' in data &&
      (data.source as { service?: string })?.service === 'heart_rate'
    )
      return {
        clockId: 'unix:host',
        key: 'heartRate',
        unit: 'bpm',
        timeMs: data.timestamp,
        value: data.hr,
      };
  }
  throw new TypeError('Use select to tell the recorder which values and timestamps to keep');
}

/** Shared local and remote consumer. No driver or callback is started when creating these methods. */
export function streamControls(open: Open) {
  function start(
    metric: HealthMetric,
    options: Options,
    request: unknown,
    recording: boolean,
  ) {
    const settings = options as RecordOptions<unknown, Reading>;
    const buffer = recording ? createSampleBuffer(settings) : undefined;
    const onData = (options as SubscribeOptions<unknown, Reading>).onData;
    const { onError, onStop } = options;
    const { select, onBatch, maxWaitMs } = settings;
    if (!recording && typeof onData !== 'function')
      throw new TypeError('Provide an onData callback');
    for (const fn of [onError, onStop, select, onBatch])
      if (fn !== undefined && typeof fn !== 'function')
        throw new TypeError('Expected a stream callback');
    const capacity = buffer?.stats().capacity ?? 0;
    const size = settings.batchSize ?? Math.min(capacity, 128);
    if (recording) checkSize(size, capacity, maxWaitMs);
    const controller = new AbortController();
    const external =
      request &&
      typeof request === 'object' &&
      'signal' in request &&
      request.signal instanceof AbortSignal
        ? request.signal
        : undefined;
    const cancel = () => controller.abort();
    if (external?.aborted) cancel();
    else external?.addEventListener('abort', cancel, { once: true });
    let finished = false,
      outcome: StreamEnd | undefined;
    let total = 0;
    const waiters = new Map<() => void, number>();
    function wake() {
      for (const [notify, target] of waiters) if (finished || total >= target) notify();
    }
    function wait(target: number, signal?: AbortSignal, delay?: number) {
      return new Promise<void>((resolve) => {
        let timer: ReturnType<typeof setTimeout> | undefined;
        function notify() {
          waiters.delete(notify);
          if (timer !== undefined) clearTimeout(timer);
          signal?.removeEventListener('abort', notify);
          resolve();
        }
        waiters.set(notify, target);
        signal?.addEventListener('abort', notify, { once: true });
        if (delay !== undefined) timer = setTimeout(notify, delay);
      });
    }
    async function nextBatch(cursor: number, count: number, waitMs?: number, signal?: AbortSignal) {
      let deadline: number | undefined;
      while (!signal?.aborted) {
        const available = total - cursor;
        if (!available && finished) return;
        if (available && waitMs && deadline === undefined)
          deadline = performance.now() + waitMs;
        const remaining = deadline === undefined ? undefined : deadline - performance.now();
        if (available >= count || finished || (remaining !== undefined && remaining <= 0)) {
          return buffer!.read({ cursor, limit: count });
        } else await wait(cursor + (!available && waitMs ? 1 : count), signal, remaining);
      }
    }
    let batchCursor = 0;
    let pending = false;
    async function getBatch(count = size, options: Omit<BatchOptions, 'cursor'> = {}) {
      const { signal, maxWaitMs: waitMs = maxWaitMs } = options;
      checkSize(count, capacity, waitMs);
      signal?.throwIfAborted();
      if (pending) throw new Error('Await the previous getBatch() or use batches() for another reader');
      pending = true;
      try {
        const batch = await nextBatch(batchCursor, count, waitMs, signal);
        signal?.throwIfAborted();
        if (batch) batchCursor = batch.nextCursor;
        else if (outcome?.reason === 'error') throw outcome.error;
        return batch;
      } finally {
        pending = false;
      }
    }
    async function* batches(count: number, config: BatchOptions = {}) {
      const { signal, maxWaitMs: waitMs } = config;
      checkSize(count, capacity, waitMs);
      let cursor = config.cursor ?? 0;
      if (!Number.isSafeInteger(cursor) || cursor < 0 || cursor > total)
        throw new RangeError('Invalid recording cursor');
      while (!signal?.aborted) {
        const batch = await nextBatch(cursor, count, waitMs, signal);
        if (!batch || signal?.aborted) return;
        cursor = batch.nextCursor;
        yield batch;
      }
    }
    function fail(error: Error | HealthFailure) {
      outcome ??= { reason: 'error', error };
      cancel();
    }
    async function deliver() {
      if (!onBatch) return;
      try {
        for await (const batch of batches(size, { maxWaitMs })) {
          if ((await onBatch(batch)) === false) {
            cancel();
            return;
          }
        }
      } catch (e) {
        fail(asError(e));
      }
    }
    async function run(): Promise<StreamEnd> {
      const delivery = deliver();
      let burstStart = performance.now(),
        burstCount = 0;
      try {
        if (!controller.signal.aborted) {
          for await (const item of open(metric, request, controller.signal)) {
            if (controller.signal.aborted) break;
            const reading = item as Reading | HealthFailure;
            if (reading.status !== 'ok') {
              fail(reading);
              break;
            }
            const data = reading.data[metric];
            if (buffer) {
              const samples = select ? select(data, reading) : nativeSamples(metric, data);
              if (samples !== undefined) {
                total = buffer.push(samples);
                if (waiters.size) wake();
              }
            } else if ((await onData(data, reading)) === false) {
              // Returning from a yielded stream allows a clean, reusable device session.
              outcome = { reason: 'stopped' };
              break;
            }
            if (controller.signal.aborted) break;
            // An immediately resolved playback loop can otherwise starve timers,
            // rendering and stop requests indefinitely. Live sources usually yield on I/O.
            const now = performance.now();
            if (now - burstStart >= 8) {
              if (burstCount >= 32)
                await new Promise<void>((resolve) => setTimeout(resolve, 0));
              burstStart = now;
              burstCount = 0;
              if (controller.signal.aborted) break;
            }
            burstCount++;
          }
        }
      } catch (e) {
        if (!controller.signal.aborted) fail(asError(e));
      } finally {
        finished = true;
        wake();
        external?.removeEventListener('abort', cancel);
      }
      await delivery;
      const result: StreamEnd = outcome ?? {
        reason: controller.signal.aborted ? 'stopped' : 'done',
      };
      try {
        if (result.reason === 'error') await onError?.(result.error);
      } catch (e) {
        outcome = { reason: 'error', error: asError(e) };
      }
      try {
        await onStop?.(outcome ?? result);
      } catch (e) {
        outcome = { reason: 'error', error: asError(e) };
      }
      return outcome ?? result;
    }
    const done = run();
    const stop = () => {
      cancel();
      return done;
    };
    return buffer
      ? { done, stop, getBatch, batches, read: buffer.read, latest: buffer.latest, stats: buffer.stats }
      : { done, stop };
  }
  return {
    subscribe(
      metric: HealthMetric,
      callbacks: SubscribeOptions<unknown, Reading> | OnData<unknown, Reading>,
      request?: unknown,
    ) {
      return start(
        metric,
        typeof callbacks === 'function' ? { onData: callbacks } : callbacks,
        request,
        false,
      );
    },
    record(
      metric: HealthMetric,
      options: RecordOptions<unknown, Reading> = {},
      request?: unknown,
    ) {
      return start(metric, options, request, true);
    },
  };
}
