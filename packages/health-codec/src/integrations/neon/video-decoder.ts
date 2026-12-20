import { healthReading } from "../../api/index.js";
import type { HealthPayload } from "../../api/types.js";
import { neonInteger } from "./codec.js";
import { NeonError, type NeonReading } from "./models.js";
import {
  neonH264AnnexB,
  type NeonH264Nal,
  type NeonH264Sensor,
} from "./h264.js";
import {
  createNeonH264AccessUnitAssembler,
  type NeonH264AccessUnitOptions,
  type NeonH264AccessUnitResult,
  type NeonH264AccessUnitOutput,
  type NeonH264AccessUnitRaw,
  type NeonH264AccessUnitStats,
  type NeonH264AccessUnitDiscardReason,
} from "./h264-access-units.js";

/** Standard WebCodecs constructors are host supplied on Node;no SDK/module is installed or imported. */
export interface NeonVideoDecoderConstructor {
  new (
    init: VideoDecoderInit,
  ): Pick<VideoDecoder, "configure" | "decode" | "flush" | "close">;
}
export interface NeonVideoChunkConstructor {
  new (init: EncodedVideoChunkInit): EncodedVideoChunk;
}
export type NeonVideoDiscardReason =
  | NeonH264AccessUnitDiscardReason
  | "decoder-no-output"
  | "decoder-waiting-for-idr";
export interface NeonVideoRaw extends NeonH264AccessUnitRaw {
  /** Original encoded interpretation and exact NAL/parameter bytes;decoder chunk preparation does not edit these. */
  readonly accessUnit: NeonH264AccessUnitOutput;
}
interface VideoBase {
  readonly sensor: NeonH264Sensor;
  readonly ssrc: number;
  readonly rtpTimestamp: number;
  readonly timestampUnixNs: bigint | undefined;
}
export interface NeonRgbaVideo extends VideoBase {
  readonly kind: "rgba";
  readonly format: "rgba8";
  readonly width: number;
  readonly height: number;
  readonly stride: number;
  readonly pixels: Uint8Array;
  readonly codec: string;
  /** Signed unwrapped RTP ticks relative to this decoder generation's first picture. Not UTC. */
  readonly relativeRtpTicks: bigint;
  /** floor(relativeRtpTicks*1e6/90000),matching the native VideoFrame timestamp. Not UTC. */
  readonly decoderTimestampUs: number;
  readonly decoderGeneration: number;
  readonly decoderGeometry: Readonly<{
    codedWidth: number;
    codedHeight: number;
    visibleRect: Readonly<{
      x: number;
      y: number;
      width: number;
      height: number;
    }>;
    displayWidth: number;
    displayHeight: number;
  }>;
  readonly decoderColorSpace: Readonly<{
    primaries: string | null;
    transfer: string | null;
    matrix: string | null;
    fullRange: boolean | null;
  }>;
}
export type NeonVideoOutput =
  | NeonRgbaVideo
  | (VideoBase & {
      readonly kind: "discard";
      readonly reason: NeonVideoDiscardReason;
    });
export type NeonVideoResult = HealthPayload<NeonVideoOutput, NeonVideoRaw>;
export interface NeonVideoDecoderOptions extends NeonH264AccessUnitOptions {
  /** Serialized consumer credit. Resolve only when ready for more;signal aborts on close/failure. */
  readonly onResult: (
    result: NeonVideoResult,
    signal: AbortSignal,
  ) => void | Promise<void>;
  /** Default8,max32 AUs retained across codec delay,copy and consumer credit. */
  readonly maxPendingPictures?: number;
  /** Default32MiB,max256MiB encoded NAL/RTP/parameter retention including a conservative metadata allowance. */
  readonly maxPendingBytes?: number;
  /** Default64MiB,max256MiB per visible RGBA image. Actual coded dimensions also capped at8192 each. */
  readonly maxOutputBytes?: number;
  /** Default10s,max120s per operation and from picture admission through consumer credit;includes idle decoder delay. */
  readonly timeoutMs?: number;
  readonly hardwareAcceleration?:
    "no-preference" | "prefer-hardware" | "prefer-software";
  /** Optional lifetime cancellation;pre-aborted construction rejects without loading a codec. */
  readonly signal?: AbortSignal;
  /** Defaults are looked up only when the first eligible picture is submitted. */
  readonly VideoDecoder?: NeonVideoDecoderConstructor;
  readonly EncodedVideoChunk?: NeonVideoChunkConstructor;
}
export interface NeonVideoDecoderStats {
  readonly assembler: NeonH264AccessUnitStats;
  readonly submittedPictures: number;
  readonly deliveredPictures: number;
  readonly pendingPictures: number;
  readonly pendingBytes: number;
  readonly decoderGenerations: number;
}
export interface NeonVideoDecoder {
  readonly closed: boolean;
  /** Stored sanitized asynchronous codec/consumer/deadline failure;next operation rejects it. */
  readonly error: NeonError | undefined;
  /** One operation at a time,no caller-operation queue. Native readings are snapshotted before awaiting credit.
   * Resolution means admitted,not necessarily decoded/delivered;native codecs may delay output until later pictures.
   */
  push(
    reading: NeonReading<NeonH264Sensor>,
    request?: { readonly signal?: AbortSignal },
  ): Promise<void>;
  expire(request?: { readonly signal?: AbortSignal }): Promise<void>;
  /** Process explicit final syntax,flush already delimited pictures,report missing outputs/final discard,then close. */
  finish(request?: { readonly signal?: AbortSignal }): Promise<void>;
  /** Synchronous release;does not stop the camera/upstream handle or wait for an uncooperative host callback. */
  close(): void;
  stats(): NeonVideoDecoderStats;
}
type Access = NeonH264AccessUnitResult & {
  data: Extract<NeonH264AccessUnitOutput, { kind: "access-unit" }>;
};
type Pending = {
  event: Access | undefined;
  bytes: number;
  timestamp: number;
  ticks: bigint;
  generation: number;
  timer: ReturnType<typeof setTimeout>;
  frame?: VideoFrame;
  received: boolean;
};

/** Opt-in streaming H264→RGBA WebCodecs coordinator on the existing native readings.
 * Native prediction/reorder state persists between pictures. No per-picture flush,no auto download,no inferred UTC.
 * Use in an existing acquisition/module worker to keep copy/conversion and callbacks off the UI thread.
 */
export function createNeonVideoDecoder(
  input: NeonVideoDecoderOptions,
): NeonVideoDecoder {
  const options = { ...input },
    maxPending = neonInteger(options.maxPendingPictures ?? 8, 1, 32),
    maxPendingBytes = neonInteger(
      options.maxPendingBytes ?? 32 * 1024 ** 2,
      1024,
      256 * 1024 ** 2,
    ),
    maxOutput = neonInteger(
      options.maxOutputBytes ?? 64 * 1024 ** 2,
      4,
      256 * 1024 ** 2,
    ),
    timeout = neonInteger(options.timeoutMs ?? 10000, 1, 120000),
    hardware = options.hardwareAcceleration ?? "no-preference";
  if (
    typeof options.onResult !== "function" ||
    !["no-preference", "prefer-hardware", "prefer-software"].includes(hardware)
  )
    throw new NeonError("input");
  if (options.signal?.aborted) throw new NeonError("aborted");
  const assembler = createNeonH264AccessUnitAssembler(options),
    lifetime = new AbortController(),
    pending = new Map<number, Pending>(),
    waiters = new Set<() => void>(),
    interruptions = new Set<(error: NeonError) => void>();
  let closed = false,
    failure: NeonError | undefined,
    busy = false,
    native:
      | Pick<VideoDecoder, "configure" | "decode" | "flush" | "close">
      | undefined,
    Chunk: NeonVideoChunkConstructor | undefined,
    activeSequence: Uint8Array | undefined,
    activePicture: Uint8Array | undefined,
    generation = 0,
    epochSerial = 0,
    lastOutputTimestamp: number | undefined,
    retained = 0,
    submitted = 0,
    delivered = 0,
    lastRtp: number | undefined,
    unwrapped = 0n,
    tail: Promise<void> = Promise.resolve(),
    sinkTail: Promise<void> = Promise.resolve();
  const notify = () => {
    for (const wake of waiters) wake();
    waiters.clear();
  };
  const check = () => {
    if (failure) throw failure;
    if (closed) throw new NeonError("closed");
  };
  const safeClose = (frame?: { close(): void }) => {
    try {
      frame?.close();
    } catch {}
  };
  function release() {
    safeClose(native);
    native = undefined;
    activeSequence = activePicture = undefined;
    lastRtp = undefined;
    unwrapped = 0n;
    for (const item of pending.values()) {
      clearTimeout(item.timer);
      safeClose(item.frame);
      item.frame = undefined;
      item.event = undefined;
    }
    pending.clear();
    retained = 0;
    tail = Promise.resolve();
    sinkTail = Promise.resolve();
  }
  function close() {
    if (closed) return;
    closed = true;
    epochSerial++;
    lifetime.abort();
    options.signal?.removeEventListener("abort", abortLifetime);
    assembler.close();
    release();
    for (const interrupt of interruptions)
      interrupt(failure ?? new NeonError("closed"));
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
    await new Promise<void>((resolve) => waiters.add(resolve));
    check();
  }
  function raw(event: NeonH264AccessUnitResult): NeonVideoRaw {
    return { ...event.raw, accessUnit: event.data };
  }
  async function deliver(result: NeonVideoResult) {
    check();
    const delivery = sinkTail.then(() => {
      check();
      return options.onResult(result, lifetime.signal);
    });
    sinkTail = delivery.then(
      () => {},
      () => {},
    );
    try {
      await delivery;
    } catch {
      throw new NeonError("upstream");
    }
    check();
  }
  async function discard(
    event: NeonH264AccessUnitResult,
    reason: NeonVideoDiscardReason,
  ) {
    const { sensor, ssrc, rtpTimestamp, timestampUnixNs } = event.data;
    await deliver(
      healthReading(
        {
          kind: "discard",
          reason,
          sensor,
          ssrc,
          rtpTimestamp,
          timestampUnixNs,
        },
        raw(event),
      ),
    );
  }
  function complete(item: Pending) {
    clearTimeout(item.timer);
    pending.delete(item.timestamp);
    retained -= item.bytes;
    item.event = undefined;
    notify();
  }
  async function convert(item: Pending) {
    check();
    const frame = item.frame!,
      event = item.event!;
    try {
      const rect = frame.visibleRect,
        expected = event.data.sequence.crop;
      for (const n of [frame.codedWidth, frame.codedHeight])
        neonInteger(n, 1, 8192);
      if (
        !rect ||
        ![rect.x, rect.y, rect.width, rect.height].every(
          Number.isSafeInteger,
        ) ||
        rect.x < 0 ||
        rect.y < 0 ||
        rect.width !== expected.width ||
        rect.height !== expected.height ||
        rect.x + rect.width > frame.codedWidth ||
        rect.y + rect.height > frame.codedHeight ||
        frame.timestamp !== item.timestamp
      )
        throw new NeonError("format");
      neonInteger(frame.displayWidth, 1, 65536);
      neonInteger(frame.displayHeight, 1, 65536);
      const size = rect.width * rect.height * 4;
      if (size > maxOutput) throw new NeonError("capacity");
      const pixels = new Uint8Array(size),
        geometry = {
          codedWidth: frame.codedWidth,
          codedHeight: frame.codedHeight,
          visibleRect: {
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
          },
          displayWidth: frame.displayWidth,
          displayHeight: frame.displayHeight,
        },
        colour = frame.colorSpace;
      const color = {
        primaries: colour.primaries,
        transfer: colour.transfer,
        matrix: colour.matrix,
        fullRange: colour.fullRange,
      };
      await frame.copyTo(pixels, {
        format: "RGBA",
        rect: geometry.visibleRect,
        layout: [{ offset: 0, stride: rect.width * 4 }],
      });
      check();
      safeClose(frame);
      item.frame = undefined;
      const { sensor, ssrc, rtpTimestamp, timestampUnixNs } = event.data;
      await deliver(
        healthReading(
          {
            kind: "rgba",
            format: "rgba8",
            width: rect.width,
            height: rect.height,
            stride: rect.width * 4,
            pixels,
            codec: event.data.sequence.codec,
            sensor,
            ssrc,
            rtpTimestamp,
            timestampUnixNs,
            relativeRtpTicks: item.ticks,
            decoderTimestampUs: item.timestamp,
            decoderGeneration: item.generation,
            decoderGeometry: geometry,
            decoderColorSpace: color,
          },
          raw(event),
        ),
      );
      delivered++;
      complete(item);
    } finally {
      safeClose(item.frame);
      item.frame = undefined;
    }
  }
  function output(frame: VideoFrame, epoch: number) {
    if (closed || epoch !== epochSerial) {
      safeClose(frame);
      return;
    }
    const item = pending.get(frame.timestamp);
    if (
      !item ||
      item.received ||
      (lastOutputTimestamp !== undefined &&
        frame.timestamp <= lastOutputTimestamp)
    ) {
      safeClose(frame);
      fail(new NeonError("format"));
      return;
    }
    item.received = true;
    lastOutputTimestamp = frame.timestamp;
    item.frame = frame;
    tail = tail.then(() => convert(item)).catch(fail);
  }
  const equal = (a: Uint8Array | undefined, b: Uint8Array) =>
    !!a && a.length === b.length && a.every((n, i) => n === b[i]);
  async function drain() {
    if (!native) return;
    await native.flush();
    check();
    await tail;
    check();
    // A successful flush emits all outputs. Missing pictures remain observable rather than fabricated.
    for (const item of [...pending.values()]) {
      if (item.event) await discard(item.event, "decoder-no-output");
      complete(item);
    }
  }
  async function reset() {
    await drain();
    epochSerial++;
    safeClose(native);
    native = undefined;
    activeSequence = activePicture = undefined;
    lastRtp = undefined;
    unwrapped = 0n;
    lastOutputTimestamp = undefined;
  }
  function open(event: Access) {
    const Backend =
      options.VideoDecoder ??
      (globalThis as unknown as { VideoDecoder?: NeonVideoDecoderConstructor })
        .VideoDecoder;
    Chunk =
      options.EncodedVideoChunk ??
      (
        globalThis as unknown as {
          EncodedVideoChunk?: NeonVideoChunkConstructor;
        }
      ).EncodedVideoChunk;
    if (typeof Backend !== "function" || typeof Chunk !== "function")
      throw new NeonError("unsupported");
    generation++;
    const epoch = ++epochSerial;
    const created = new Backend({
      output: (frame) => output(frame, epoch),
      error: (error) => {
        if (epoch === epochSerial) fail(error);
      },
    });
    if (closed) {
      safeClose(created);
      check();
    }
    native = created;
    native.configure({
      codec: event.data.sequence.codec,
      hardwareAcceleration: hardware,
      optimizeForLatency: true,
    });
    check();
    activeSequence = new Uint8Array(event.data.parameterSets.sequence);
    activePicture = new Uint8Array(event.data.parameterSets.picture);
  }
  function footprint(event: Access) {
    return (
      4096 +
      event.data.units.reduce((n, u) => n + u.bytes.length, 0) +
      event.raw.readings.reduce((n, r) => n + r.packet.raw.length, 0) +
      event.raw.boundaryReadings.reduce((n, r) => n + r.packet.raw.length, 0) +
      event.data.parameterSets.sequence.length +
      event.data.parameterSets.picture.length
    );
  }
  function chunkBytes(event: Access) {
    const units = event.data.units;
    if (!event.data.idr) return neonH264AnnexB(units, 64 * 1024 ** 2);
    // Explicit decoder representation:canonical active parameters after AUD,before other prefixes/VCL.
    const nals: NeonH264Nal[] = [],
      rest = units[0]?.type === 9 ? units.slice(1) : units;
    if (units[0]?.type === 9) nals.push(units[0]);
    for (const bytes of [
      event.data.parameterSets.sequence,
      event.data.parameterSets.picture,
    ])
      nals.push({
        type: bytes[0] & 31,
        referenceIdc: (bytes[0] >> 5) & 3,
        bytes,
      });
    nals.push(...rest.filter((n) => n.type !== 7 && n.type !== 8));
    return neonH264AnnexB(nals, 64 * 1024 ** 2);
  }
  async function submit(event: Access) {
    const size =
      event.data.sequence.crop.width * event.data.sequence.crop.height * 4;
    if (size > maxOutput) throw new NeonError("capacity");
    if (
      native &&
      (!equal(activeSequence, event.data.parameterSets.sequence) ||
        !equal(activePicture, event.data.parameterSets.picture))
    )
      await reset();
    if (!native) {
      if (!event.data.idr) {
        await discard(event, "decoder-waiting-for-idr");
        return;
      }
      open(event);
    }
    const bytes = footprint(event);
    if (bytes > maxPendingBytes) throw new NeonError("capacity");
    while (pending.size >= maxPending || retained + bytes > maxPendingBytes)
      await changed();
    check();
    if (lastRtp !== undefined) {
      const delta =
        ((event.data.rtpTimestamp - lastRtp + 0x80000000) >>> 0) - 0x80000000;
      unwrapped += BigInt(delta);
    }
    lastRtp = event.data.rtpTimestamp;
    const numerator = unwrapped * 1000000n,
      us =
        numerator >= 0n
          ? numerator / 90000n
          : -((-numerator + 89999n) / 90000n),
      timestamp = Number(us);
    if (!Number.isSafeInteger(timestamp) || pending.has(timestamp))
      throw new NeonError("format");
    const item: Pending = {
      event,
      bytes,
      timestamp,
      ticks: unwrapped,
      generation,
      timer: setTimeout(() => fail(new NeonError("deadline")), timeout),
      received: false,
    };
    pending.set(timestamp, item);
    retained += bytes;
    submitted++;
    native!.decode(
      new Chunk!({
        type: event.data.idr ? "key" : "delta",
        timestamp,
        data: chunkBytes(event),
      }),
    );
    check();
  }
  async function consume(event: NeonH264AccessUnitResult) {
    if (event.data.kind === "access-unit") await submit(event as Access);
    else {
      if (!["duplicate", "reordered"].includes(event.data.reason))
        await reset();
      await tail;
      check();
      await discard(event, event.data.reason);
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
    // Failure/close wakes an operation even when a native flush/copy/consumer promise never settles.
    let interrupt: (error: NeonError) => void = () => {};
    const interrupted = new Promise<never>((_, reject) => {
      interrupt = reject;
      interruptions.add(interrupt);
      if (closed) reject(failure ?? new NeonError("closed"));
    });
    try {
      await Promise.race([work(), interrupted]);
      check();
    } catch (error) {
      fail(error);
      throw failure ?? error;
    } finally {
      clearTimeout(timer);
      interruptions.delete(interrupt);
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
      reading: NeonReading<NeonH264Sensor>,
      request?: { readonly signal?: AbortSignal },
    ) {
      return operation(async () => {
        for (const event of assembler.push(reading)) await consume(event);
      }, request);
    },
    expire(request?: { readonly signal?: AbortSignal }) {
      return operation(async () => {
        for (const event of assembler.expire()) await consume(event);
      }, request);
    },
    async finish(request?: { readonly signal?: AbortSignal }) {
      await operation(async () => {
        const events = assembler.finish();
        for (const event of events)
          if (event.data.kind === "access-unit") await submit(event as Access);
        await drain();
        for (const event of events)
          if (event.data.kind === "discard")
            await discard(event, event.data.reason);
      }, request);
      close();
    },
    stats: () => ({
      assembler: assembler.stats(),
      submittedPictures: submitted,
      deliveredPictures: delivered,
      pendingPictures: pending.size,
      pendingBytes: retained,
      decoderGenerations: generation,
    }),
  });
}
