import { healthReading } from "../../api/index.js";
import type { HealthPayload } from "../../api/types.js";
import { createSource, type SourceIdentity } from "../../core/index.js";
import { neonInteger } from "./codec.js";
import {
  NeonError,
  type NeonReading,
  type NeonStreamDescriptor,
} from "./models.js";
import { parseNeonAacConfiguration } from "./aac-config.js";
import {
  createNeonAacDepacketizer,
  type NeonAacOptions,
  type NeonAacResult,
  type NeonAacDiscardReason,
  type NeonAacStats,
} from "./aac.js";

/** Structural WebCodecs surface,also usable by an explicitly supplied Node host. No backend import. */
export interface NeonDecodedAudioData {
  readonly timestamp: number;
  readonly duration: number;
  readonly sampleRate: number;
  readonly numberOfChannels: number;
  readonly numberOfFrames: number;
  readonly format: string | null;
  copyTo(
    destination: Float32Array,
    options: { planeIndex: number; format: "f32-planar" },
  ): void;
  close(): void;
}
export interface NeonAudioChunkInit {
  readonly type: "key";
  readonly timestamp: number;
  readonly duration: number;
  readonly data: Uint8Array;
}
export interface NeonAudioChunkConstructor {
  new (init: NeonAudioChunkInit): object;
}
export interface NeonAudioDecoderConstructor {
  new (init: {
    output: (data: NeonDecodedAudioData) => void;
    error: (error: unknown) => void;
  }): {
    configure(config: {
      codec: string;
      description: Uint8Array;
      sampleRate: number;
      numberOfChannels: number;
    }): void;
    decode(chunk: object): void;
    flush(): Promise<void>;
    close(): void;
  };
}
/** Exact encoded interpretation is retained with its original RTP/UTC evidence. */
export interface NeonAudioInput {
  readonly encoded: NeonAacResult & {
    readonly data: Extract<NeonAacResult["data"], { kind: "access-units" }>;
  };
  readonly unitIndex: number;
  /** Signed unwrapped sample ticks from this generation's first AU. Not UTC. */
  readonly relativeRtpTicks: bigint;
  /** floor(relativeRtpTicks*1e6/ASC.sampleRate),not capture time. */
  readonly decoderTimestampUs: number;
  readonly decoderGeneration: number;
}
export interface NeonAudioContribution {
  readonly input: NeonAudioInput;
  readonly offsetFrames: number;
  readonly frames: number;
  /** Undefined for an explicit unrepresented-input report. */
  readonly outputOffsetFrames: number | undefined;
}
export interface NeonAudioRaw {
  readonly source: Readonly<SourceIdentity>;
  readonly descriptor: NeonStreamDescriptor;
  /** Native packet/clock journal. PCM contributions point to individual AUs within these results. */
  readonly encoded: readonly NeonAacResult[];
  readonly contributions: readonly NeonAudioContribution[];
}
export type NeonAudioOutput =
  | {
      readonly kind: "pcm";
      readonly sensor: "audio";
      readonly format: "f32-planar";
      /** Owned,one Float32Array per channel;no resampling,normalization,playback or hidden priming trim. */
      readonly planes: readonly Float32Array[];
      readonly sampleRate: number;
      readonly channels: number;
      readonly frames: number;
      /** Native AudioData presentation timing;relative to the decoder generation,never substituted for UTC. */
      readonly decoderTimestampUs: number;
      readonly decoderDurationUs: number;
      readonly decoderGeneration: number;
      readonly nativeFormat: string;
    }
  | {
      readonly kind: "discard";
      readonly sensor: "audio";
      readonly reason: NeonAacDiscardReason | "decoder-unrepresented";
      /** Only for decoder-unrepresented. Could be priming,trimming or backend omission;cause is not inferred. */
      readonly frames: number | undefined;
    };
export type NeonAudioResult = HealthPayload<NeonAudioOutput, NeonAudioRaw>;
export interface NeonAudioDecoderOptions extends NeonAacOptions {
  /** Serialized credit,including discard reports. Native resources are closed before calling the consumer. */
  readonly onResult: (
    result: NeonAudioResult,
    signal: AbortSignal,
  ) => void | Promise<void>;
  /** Default32,max256 AUs across codec delay and consumer credit. */ readonly maxPendingUnits?: number;
  /** Default8MiB,max64MiB conservative encoded/RTP retention budget. */ readonly maxPendingBytes?: number;
  /** Default32,max256 queued PCM/discard deliveries,including the active callback. */ readonly maxPendingOutputs?: number;
  /** Default8MiB,max64MiB PCM retained through consumer credit. */ readonly maxPendingPcmBytes?: number;
  /** Default4MiB,max64MiB per native PCM block. */ readonly maxOutputBytes?: number;
  /** Default10s,max120s per operation and per admitted AU through final consumer credit,even while idle. */ readonly timeoutMs?: number;
  readonly signal?: AbortSignal;
  /** Looked up lazily on first complete AAC AU;missing host support rejects without installing anything. */
  readonly AudioDecoder?: NeonAudioDecoderConstructor;
  readonly EncodedAudioChunk?: NeonAudioChunkConstructor;
}
export interface NeonAudioDecoderStats {
  readonly depacketizer: NeonAacStats;
  readonly submittedUnits: number;
  readonly deliveredBlocks: number;
  readonly deliveredFrames: number;
  readonly unrepresentedFrames: number;
  readonly pendingUnits: number;
  readonly pendingBytes: number;
  readonly pendingOutputs: number;
  readonly pendingPcmBytes: number;
  readonly decoderGenerations: number;
}
export interface NeonAudioDecoder {
  readonly closed: boolean;
  readonly error: NeonError | undefined;
  /** Admits snapshotted native data;resolution does not imply native codec output. One operation at a time. */
  push(
    reading: NeonReading<"audio">,
    request?: { readonly signal?: AbortSignal },
  ): Promise<void>;
  expire(request?: { readonly signal?: AbortSignal }): Promise<void>;
  /** Flush once,report all input not represented by PCM,await consumer credit,then close. */
  finish(request?: { readonly signal?: AbortSignal }): Promise<void>;
  /** Release this helper only;does not stop the microphone/upstream session. */ close(): void;
  stats(): NeonAudioDecoderStats;
}
type Pending = {
  input: NeonAudioInput | undefined;
  start: number;
  frames: number;
  cursor: number;
  refs: number;
  bytes: number;
  timer: ReturnType<typeof setTimeout>;
};
type Job = {
  result: NeonAudioResult | undefined;
  items: Pending[];
  bytes: number;
};

/** Opt-in AAC-LC→PCM streaming coordinator. Split/grouped/primed outputs are correlated on the sample timeline.
 * Gaps drain and replace the codec;no cross-gap concealment,silence synthesis,per-AU flush or UTC inference.
 * Run in your acquisition/module worker. A stalled backend/consumer fails at the explicit retention/deadline bounds.
 */
export function createNeonAudioDecoder(
  input: NeonAudioDecoderOptions,
): NeonAudioDecoder {
  const options = { ...input },
    config = parseNeonAacConfiguration(options.descriptor),
    depacketizer = createNeonAacDepacketizer(options),
    maxUnits = neonInteger(options.maxPendingUnits ?? 32, 1, 256),
    maxBytes = neonInteger(
      options.maxPendingBytes ?? 8 * 1024 ** 2,
      1024,
      64 * 1024 ** 2,
    ),
    maxOutputs = neonInteger(options.maxPendingOutputs ?? 32, 1, 256),
    maxPcm = neonInteger(
      options.maxPendingPcmBytes ?? 8 * 1024 ** 2,
      4,
      64 * 1024 ** 2,
    ),
    maxOutput = neonInteger(
      options.maxOutputBytes ?? 4 * 1024 ** 2,
      4,
      64 * 1024 ** 2,
    ),
    timeout = neonInteger(options.timeoutMs ?? 10000, 1, 120000),
    lifetime = new AbortController(),
    pending: Pending[] = [],
    jobs = new Set<Job>(),
    waiters = new Set<() => void>(),
    interruptions = new Set<(e: NeonError) => void>();
  if (typeof options.onResult !== "function") throw new NeonError("input");
  // Keep integer-microsecond rounding below half a sample for unambiguous nearest-sample correlation.
  if (config.sampleRate > 384000) throw new NeonError("unsupported");
  if (options.signal?.aborted) throw new NeonError("aborted");
  let closed = false,
    busy = false,
    failure: NeonError | undefined,
    native: InstanceType<NeonAudioDecoderConstructor> | undefined,
    Chunk: NeonAudioChunkConstructor | undefined,
    generation = 0,
    epoch = 0,
    lastRtp: number | undefined,
    nextSample = 0,
    outputEnd = 0,
    retained = 0,
    pcmBytes = 0,
    submitted = 0,
    delivered = 0,
    frames = 0,
    unrepresented = 0,
    tail: Promise<void> = Promise.resolve();
  const source = createSource(options.source),
    descriptor = Object.freeze({ ...options.descriptor });
  const notify = () => {
    for (const wake of waiters) wake();
    waiters.clear();
  };
  const safeClose = (value?: { close(): void }) => {
    try {
      value?.close();
    } catch {}
  };
  const check = () => {
    if (failure) throw failure;
    if (closed) throw new NeonError("closed");
  };
  function close() {
    if (closed) return;
    closed = true;
    epoch++;
    lifetime.abort();
    depacketizer.close();
    safeClose(native);
    native = undefined;
    options.signal?.removeEventListener("abort", abortLifetime);
    for (const item of pending) {
      clearTimeout(item.timer);
      item.input = undefined;
    }
    pending.length = 0;
    for (const job of jobs) {
      job.result = undefined;
      job.items.length = 0;
    }
    jobs.clear();
    retained = pcmBytes = 0;
    tail = Promise.resolve();
    for (const reject of interruptions)
      reject(failure ?? new NeonError("closed"));
    interruptions.clear();
    notify();
  }
  function fail(error: unknown) {
    if (closed) return;
    failure =
      error instanceof NeonError
        ? error
        : new NeonError(
            (error as { name?: string })?.name === "NotSupportedError"
              ? "unsupported"
              : "format",
          );
    close();
  }
  function abortLifetime() {
    fail(new NeonError("aborted"));
  }
  options.signal?.addEventListener("abort", abortLifetime, { once: true });
  if (options.signal?.aborted) abortLifetime();
  async function changed() {
    check();
    await new Promise<void>((r) => waiters.add(r));
    check();
  }
  function prune() {
    for (let i = pending.length - 1; i >= 0; i--) {
      const item = pending[i];
      if (item.cursor === item.frames && item.refs === 0) {
        clearTimeout(item.timer);
        retained -= item.bytes;
        item.input = undefined;
        pending.splice(i, 1);
      }
    }
    notify();
  }
  function raw(
    contributions: readonly NeonAudioContribution[],
    encoded?: readonly NeonAacResult[],
  ): NeonAudioRaw {
    return {
      source,
      descriptor,
      contributions,
      encoded: encoded ?? [
        ...new Set(contributions.map((c) => c.input.encoded)),
      ],
    };
  }
  function enqueue(result: NeonAudioResult, items: Pending[], bytes = 0) {
    check();
    if (jobs.size >= maxOutputs || pcmBytes + bytes > maxPcm)
      throw new NeonError("capacity");
    const job: Job = { result, items: [...new Set(items)], bytes };
    for (const item of job.items) item.refs++;
    jobs.add(job);
    pcmBytes += bytes;
    const delivery = tail.then(async () => {
      check();
      const value = job.result!;
      try {
        await options.onResult(value, lifetime.signal);
      } catch {
        throw new NeonError("upstream");
      }
      check();
      if (value.data.kind === "pcm") {
        delivered++;
        frames += value.data.frames;
      } else if (value.data.reason === "decoder-unrepresented")
        unrepresented += value.data.frames!;
      for (const item of job.items) item.refs--;
      pcmBytes -= job.bytes;
      jobs.delete(job);
      job.result = undefined;
      job.items.length = 0;
      prune();
    });
    tail = delivery.catch((error) => fail(error));
  }
  function missing(item: Pending, until: number) {
    if (until <= item.cursor) return;
    const count = until - item.cursor;
    enqueue(
      healthReading(
        {
          kind: "discard",
          sensor: "audio",
          reason: "decoder-unrepresented",
          frames: count,
        },
        raw([
          {
            input: item.input!,
            offsetFrames: item.cursor,
            frames: count,
            outputOffsetFrames: undefined,
          },
        ]),
      ),
      [item],
    );
    item.cursor = until;
  }
  function output(frame: NeonDecodedAudioData, token: number) {
    if (closed || token !== epoch) {
      safeClose(frame);
      return;
    }
    try {
      if (
        frame.sampleRate !== config.sampleRate ||
        frame.numberOfChannels !== config.channels ||
        ![
          "u8",
          "s16",
          "s32",
          "f32",
          "u8-planar",
          "s16-planar",
          "s32-planar",
          "f32-planar",
        ].includes(frame.format ?? "") ||
        !Number.isSafeInteger(frame.timestamp) ||
        frame.timestamp < 0 ||
        !Number.isSafeInteger(frame.duration) ||
        frame.duration < 0
      )
        throw new NeonError("format");
      if (
        !Number.isSafeInteger(frame.numberOfFrames) ||
        frame.numberOfFrames < 1
      )
        throw new NeonError("format");
      const length = frame.numberOfFrames,
        size = length * config.channels * 4;
      if (
        size > maxOutput ||
        pcmBytes + size > maxPcm ||
        jobs.size >= maxOutputs
      )
        throw new NeonError("capacity");
      // WebCodecs uses integer microseconds;accept at most one microsecond of rounding from sample ticks.
      const start = Number(
          (BigInt(frame.timestamp) * BigInt(config.sampleRate) + 500000n) /
            1000000n,
        ),
        end = start + length;
      if (
        !Number.isSafeInteger(start) ||
        !Number.isSafeInteger(end) ||
        start < outputEnd ||
        start < 0 ||
        Math.abs(frame.timestamp - (start * 1e6) / config.sampleRate) > 1 ||
        Math.abs(frame.duration - (length * 1e6) / config.sampleRate) > 1 ||
        end > nextSample
      )
        throw new NeonError("format");
      const contributions: NeonAudioContribution[] = [],
        items: Pending[] = [];
      let accounted = 0;
      for (const item of pending) {
        const from = Math.max(start, item.start),
          to = Math.min(end, item.start + item.frames);
        if (to <= from) continue;
        if (from - item.start < item.cursor) throw new NeonError("format");
        contributions.push({
          input: item.input!,
          offsetFrames: from - item.start,
          frames: to - from,
          outputOffsetFrames: from - start,
        });
        items.push(item);
        accounted += to - from;
      }
      if (accounted !== length) throw new NeonError("format");
      const planes = Array.from(
        { length: config.channels },
        (_, planeIndex) => {
          const values = new Float32Array(length);
          frame.copyTo(values, { planeIndex, format: "f32-planar" });
          return values;
        },
      );
      check();
      // Report earlier input ranges separately;do not silently call a missing range encoder priming.
      for (const item of pending)
        missing(item, Math.min(item.frames, Math.max(0, start - item.start)));
      enqueue(
        healthReading(
          {
            kind: "pcm",
            sensor: "audio",
            format: "f32-planar",
            planes,
            sampleRate: frame.sampleRate,
            channels: frame.numberOfChannels,
            frames: length,
            decoderTimestampUs: frame.timestamp,
            decoderDurationUs: frame.duration,
            decoderGeneration: generation,
            nativeFormat: frame.format!,
          },
          raw(contributions),
        ),
        items,
        size,
      );
      for (let i = 0; i < items.length; i++)
        items[i].cursor =
          contributions[i].offsetFrames + contributions[i].frames;
      outputEnd = end;
      prune();
    } catch (error) {
      fail(error);
    } finally {
      safeClose(frame);
    }
  }
  function open() {
    const host = globalThis as unknown as {
        AudioDecoder?: NeonAudioDecoderConstructor;
        EncodedAudioChunk?: NeonAudioChunkConstructor;
      },
      Backend = options.AudioDecoder ?? host.AudioDecoder;
    Chunk = options.EncodedAudioChunk ?? host.EncodedAudioChunk;
    if (typeof Backend !== "function" || typeof Chunk !== "function")
      throw new NeonError("unsupported");
    generation++;
    const token = ++epoch;
    const created = new Backend({
      output: (frame) => output(frame, token),
      error: (error) => {
        if (token === epoch) fail(error);
      },
    });
    if (closed) {
      safeClose(created);
      check();
    }
    native = created;
    native.configure({
      codec: config.codec,
      description: new Uint8Array(config.description),
      sampleRate: config.sampleRate,
      numberOfChannels: config.channels,
    });
    check();
  }
  async function drain() {
    if (native) await native.flush();
    check();
    await tail;
    check();
    for (const item of [...pending]) {
      while (jobs.size >= maxOutputs) await changed();
      missing(item, item.frames);
    }
    await tail;
    check();
    prune();
  }
  async function reset() {
    await drain();
    epoch++;
    safeClose(native);
    native = undefined;
    lastRtp = undefined;
    nextSample = outputEnd = 0;
  }
  async function consume(event: NeonAacResult) {
    if (event.data.kind === "discard") {
      if (!["duplicate", "reordered"].includes(event.data.reason))
        await reset();
      while (jobs.size >= maxOutputs) await changed();
      enqueue(
        healthReading(
          {
            kind: "discard",
            sensor: "audio",
            reason: event.data.reason,
            frames: undefined,
          },
          raw([], [event]),
        ),
        [],
      );
      await tail;
      check();
      return;
    }
    // Snapshot private submission bytes before any consumer can observe/mutate a shared aggregate result.
    const units = event.data.units.map((unit) => ({
        ...unit,
        bytes: new Uint8Array(unit.bytes),
      })),
      rawBytes = event.raw.readings.reduce(
        (n, r) => n + r.packet.raw.length,
        0,
      );
    if (native && event.data.sequence.status === "gap") {
      await reset();
      while (jobs.size >= maxOutputs) await changed();
      enqueue(
        healthReading(
          {
            kind: "discard",
            sensor: "audio",
            reason: "sequence-gap",
            frames: undefined,
          },
          raw([], [event]),
        ),
        [],
      );
    }
    for (let index = 0; index < units.length; index++) {
      const unit = units[index];
      if (
        lastRtp !== undefined &&
        (unit.rtpTimestamp - lastRtp) >>> 0 !== config.frameSamples
      )
        await reset();
      if (!native) open();
      // Conservative per-AU charge intentionally counts shared aggregate/fragment metadata again.
      const bytes = 4096 + 2 * unit.bytes.length + rawBytes;
      if (bytes > maxBytes) throw new NeonError("capacity");
      while (
        pending.length >= maxUnits ||
        retained + bytes > maxBytes ||
        jobs.size >= maxOutputs ||
        pcmBytes >= maxPcm
      )
        await changed();
      check();
      const timestamp = Number(
        (BigInt(nextSample) * 1000000n) / BigInt(config.sampleRate),
      );
      if (
        !Number.isSafeInteger(timestamp) ||
        !Number.isSafeInteger(nextSample + config.frameSamples)
      )
        throw new NeonError("capacity");
      const item: Pending = {
        input: {
          encoded: event as NeonAudioInput["encoded"],
          unitIndex: index,
          relativeRtpTicks: BigInt(nextSample),
          decoderTimestampUs: timestamp,
          decoderGeneration: generation,
        },
        start: nextSample,
        frames: config.frameSamples,
        cursor: 0,
        refs: 0,
        bytes,
        timer: setTimeout(() => fail(new NeonError("deadline")), timeout),
      };
      pending.push(item);
      retained += bytes;
      nextSample += config.frameSamples;
      lastRtp = unit.rtpTimestamp;
      submitted++;
      native!.decode(
        new Chunk!({
          type: "key",
          timestamp,
          duration: Math.round((config.frameSamples * 1e6) / config.sampleRate),
          data: unit.bytes,
        }),
      );
      check();
    }
  }
  async function operation(
    work: () => Promise<void>,
    request: { readonly signal?: AbortSignal } = {},
  ) {
    check();
    if (busy) throw new NeonError("busy");
    if (request.signal?.aborted) throw new NeonError("aborted");
    busy = true;
    const abort = () => fail(new NeonError("aborted")),
      timer = setTimeout(() => fail(new NeonError("deadline")), timeout);
    request.signal?.addEventListener("abort", abort, { once: true });
    if (request.signal?.aborted) abort();
    let reject: (e: NeonError) => void = () => {};
    const interrupted = new Promise<never>((_, r) => {
      reject = r;
      interruptions.add(r);
      if (closed) r(failure ?? new NeonError("closed"));
    });
    try {
      await Promise.race([work(), interrupted]);
      check();
    } catch (error) {
      fail(error);
      throw failure ?? error;
    } finally {
      clearTimeout(timer);
      interruptions.delete(reject);
      request.signal?.removeEventListener("abort", abort);
      busy = false;
      notify();
    }
  }
  return Object.freeze({
    get closed() {
      return closed;
    },
    get error() {
      return failure;
    },
    close,
    push(
      reading: NeonReading<"audio">,
      request?: { readonly signal?: AbortSignal },
    ) {
      return operation(async () => {
        for (const event of depacketizer.push(reading)) await consume(event);
      }, request);
    },
    expire(request?: { readonly signal?: AbortSignal }) {
      return operation(async () => {
        for (const event of depacketizer.expire()) await consume(event);
      }, request);
    },
    async finish(request?: { readonly signal?: AbortSignal }) {
      await operation(async () => {
        const events = depacketizer.finish();
        for (const event of events) await consume(event);
        await drain();
        await tail;
        check();
      }, request);
      close();
    },
    stats: () => ({
      depacketizer: depacketizer.stats(),
      submittedUnits: submitted,
      deliveredBlocks: delivered,
      deliveredFrames: frames,
      unrepresentedFrames: unrepresented,
      pendingUnits: pending.length,
      pendingBytes: retained,
      pendingOutputs: jobs.size,
      pendingPcmBytes: pcmBytes,
      decoderGenerations: generation,
    }),
  });
}
