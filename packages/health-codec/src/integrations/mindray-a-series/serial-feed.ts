import { createSource, type SourceIdentity } from "../../core/index.js";
import {
  openByteSession,
  type ReadOnlyBytePort,
  type ByteSessionCloseReport,
} from "../../local/byte-session.js";
import {
  pullDevice,
  type PullDeviceDefinition,
  type PullRoute,
} from "../../api/pull.js";
import {
  MindrayAseriesError as E,
  type MindrayAseriesProfile,
  type MindrayAseriesSerialFrame,
} from "./types.js";
import { createAseriesSerialFeedDecoder } from "./serial.js";
import type {
  MindrayAseriesConnection,
  MindrayAseriesReading,
} from "./feed-types.js";
export interface MindrayAseriesSerialFeedOptions<
  P extends ReadOnlyBytePort = ReadOnlyBytePort,
> {
  readonly profile: MindrayAseriesProfile;
  readonly mode: "passive-authorized-serial";
  /** Host-owned routing attribution,not a patient association inferred from serial bytes. */
  readonly source: SourceIdentity;
  readonly openPort: (signal: AbortSignal) => P | Promise<P>;
  readonly signal?: AbortSignal;
  /** Setup/whole-read deadline,default15s,max300s. No timer remains during consumer pauses. */
  readonly timeoutMs?: number;
  /** Cleanup confirmation budget,default2s,max30s. Forced/unsettled transports stay leased. */
  readonly closeTimeoutMs?: number;
  /** Default1MiB,max16MiB-4;payload only,not the CRC suffix/boundaries. */
  readonly maxMessageBytes?: number;
  /** One native host chunk,default64KiB,max1MiB. */
  readonly maxChunkBytes?: number;
}
export interface MindrayAseriesSerialDiagnostics {
  readonly pendingBytes: number;
  readonly capacityBytes: number;
  readonly failed: boolean;
  readonly closed: boolean;
}
export interface MindrayAseriesSerialReport {
  readonly kind: "serial";
  /** Opaque optimized message and exact verified wire bytes. No Ethernet fields/measurement meaning is synthesized. */
  readonly frame: MindrayAseriesSerialFrame;
}
export interface MindrayAseriesSerialReceipt {
  readonly source: Readonly<SourceIdentity>;
  readonly frame: MindrayAseriesSerialFrame;
  /** Host receipt for the chunk completing this frame,never device/acquisition time. */
  readonly receivedTimeMs: number;
  readonly receivedPacketIndex: number;
  readonly diagnostics: MindrayAseriesSerialDiagnostics;
}
export type MindrayAseriesSerialReading = MindrayAseriesReading<
  MindrayAseriesSerialReceipt,
  MindrayAseriesSerialReport
>;
export interface MindrayAseriesSerialSession<
  P extends ReadOnlyBytePort = ReadOnlyBytePort,
> extends MindrayAseriesConnection<
  MindrayAseriesSerialReceipt,
  MindrayAseriesSerialReport
> {
  readonly source: Readonly<SourceIdentity>;
  readonly api: {
    readonly port: () => P;
    readonly lastCloseResult: ByteSessionCloseReport | undefined;
  };
  read(): Promise<MindrayAseriesSerialReading>;
  stats(): MindrayAseriesSerialDiagnostics;
  close(): Promise<ByteSessionCloseReport>;
}
function fields(
  value: unknown,
  allowed: readonly string[],
): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new E("input");
  const d = Object.getOwnPropertyDescriptors(value);
  if (
    Reflect.ownKeys(d).some(
      (k) => typeof k !== "string" || !allowed.includes(k),
    ) ||
    Object.values(d).some((p) => !("value" in p))
  )
    throw new E("input");
  return Object.fromEntries(Object.entries(d).map(([k, p]) => [k, p.value]));
}
const optionKeys = [
  "profile",
  "mode",
  "source",
  "openPort",
  "signal",
  "timeoutMs",
  "closeTimeoutMs",
  "maxMessageBytes",
  "maxChunkBytes",
] as const;
const bounded = (
  value: unknown,
  fallback: number,
  min: number,
  max: number,
) => {
  const n = value ?? fallback;
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new E("input");
  return n;
};
/** Read-only serial CRC acquisition on the shared byte-session owner. Host selects/authorizes/configures the port.
 * No chooser,writes,ACK,start/stop command,background read,successor-frame predecode or synthetic EOF. */
export async function openMindrayAseriesSerialFeed<P extends ReadOnlyBytePort>(
  input: MindrayAseriesSerialFeedOptions<P>,
): Promise<MindrayAseriesSerialSession<P>> {
  const o = fields(input, optionKeys);
  if (
    o.profile !== "a-series-dsp-03.03.00" ||
    o.mode !== "passive-authorized-serial" ||
    typeof o.openPort !== "function" ||
    (o.signal !== undefined && !(o.signal instanceof AbortSignal))
  )
    throw new E("input");
  const identity = fields(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport",
  ]);
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"])
    if (
      typeof identity[key] !== "string" ||
      !(identity[key] as string).trim() ||
      (identity[key] as string).length > 256
    )
      throw new E("input");
  const source = createSource(identity as unknown as SourceIdentity),
    maxMessageBytes = bounded(o.maxMessageBytes, 1048576, 1, 16777212),
    maxChunkBytes = bounded(o.maxChunkBytes, 65536, 1, 1048576),
    timeoutMs = bounded(o.timeoutMs, 15000, 1, 300000),
    closeTimeoutMs = bounded(o.closeTimeoutMs, 2000, 1, 30000);
  const decoder = createAseriesSerialFeedDecoder({
    profile: o.profile,
    maxMessageBytes,
    maxChunkBytes,
    maxFramesPerChunk: 1,
  });
  let port: P | undefined,
    native: Awaited<
      ReturnType<
        typeof openByteSession<
          MindrayAseriesSerialFrame,
          MindrayAseriesSerialDiagnostics,
          MindrayAseriesSerialReceipt,
          E
        >
      >
    >;
  try {
    native = await openByteSession(
      {
        source,
        openPort: async (signal) => {
          const selected = await (
            o.openPort as MindrayAseriesSerialFeedOptions<P>["openPort"]
          )(signal);
          port = selected;
          return selected;
        },
        signal: o.signal as AbortSignal | undefined,
        timeoutMs,
        closeTimeoutMs,
        maxChunkBytes,
      },
      decoder,
      (frame, meta) => Object.freeze({ ...meta, frame }),
      1,
      E,
    );
  } catch (error) {
    decoder.close();
    throw error;
  }
  let closing: Promise<ByteSessionCloseReport> | undefined,
    lastClose: ByteSessionCloseReport | undefined;
  const close = () => {
    if (!closing) {
      (o.signal as AbortSignal | undefined)?.removeEventListener(
        "abort",
        aborted,
      );
      const pending = native.close();
      decoder.close();
      closing = pending.then((result) => {
        lastClose = result;
        return result;
      });
    }
    return closing;
  };
  const aborted = () => {
    void close();
  };
  (o.signal as AbortSignal | undefined)?.addEventListener("abort", aborted, {
    once: true,
  });
  if ((o.signal as AbortSignal | undefined)?.aborted) {
    const result = await close(),
      error = new E("aborted");
    Object.defineProperty(error, "closeResult", { value: result });
    throw error;
  }
  return Object.freeze({
    source,
    api: Object.freeze({
      port: () => port!,
      get lastCloseResult() {
        return lastClose;
      },
    }),
    get closed() {
      return native.closed;
    },
    stats: decoder.stats,
    close,
    async read() {
      try {
        const receipt = await native.read();
        return Object.freeze({
          done: false as const,
          report: Object.freeze({
            kind: "serial" as const,
            frame: receipt.frame,
          }),
          native: receipt,
        });
      } catch (error) {
        if (native.closed) await close();
        throw error;
      }
    },
  });
}
type SerialRoute<P extends ReadOnlyBytePort> = PullRoute<
  MindrayAseriesSerialSession<P>,
  MindrayAseriesSerialReading
> & {
  readonly select: (
    r: MindrayAseriesSerialReading,
  ) => MindrayAseriesSerialReading;
};
export type MindrayAseriesSerialDefinition<
  P extends ReadOnlyBytePort = ReadOnlyBytePort,
> = PullDeviceDefinition<
  MindrayAseriesSerialFeedOptions<P>,
  MindrayAseriesSerialSession<P>,
  MindrayAseriesSerialReading,
  { readonly events: SerialRoute<P> }
>;
/** Only common events are advertised for opaque optimized serial payloads. Exact native methods/port remain on .api.connection(). */
export function mindrayAseriesSerialDevice<
  P extends ReadOnlyBytePort = ReadOnlyBytePort,
>(): MindrayAseriesSerialDefinition<P> {
  return pullDevice<
    MindrayAseriesSerialFeedOptions<P>,
    MindrayAseriesSerialSession<P>,
    MindrayAseriesSerialReading,
    { events: SerialRoute<P> }
  >({
    id: "mindray-a-series",
    transport: "serial",
    connect: (input, signal) => {
      const copied = fields(input, optionKeys);
      if (
        copied.signal !== undefined &&
        !(copied.signal instanceof AbortSignal)
      )
        throw new E("input");
      return openMindrayAseriesSerialFeed({
        ...copied,
        signal: copied.signal
          ? AbortSignal.any([signal, copied.signal as AbortSignal])
          : signal,
      } as unknown as MindrayAseriesSerialFeedOptions<P>);
    },
    routes: { events: { read: (c) => c.read(), select: (r) => r } },
  });
}
