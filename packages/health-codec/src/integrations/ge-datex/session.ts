import { createSource, type SourceIdentity } from "../../core/index.js";
import {
  openByteSession,
  runByteSessionIo,
  type ReadOnlyBytePort,
  type ByteSessionCloseReport,
} from "../../local/byte-session.js";
import {
  DatexError as E,
  type DatexDecodeOptions,
  type DatexSerialFrame,
} from "./types.js";
import { fields, bounded, options, integers } from "./validation.js";
import { createDatexDecoder } from "./framing.js";
export interface DatexFeedOptions extends DatexDecodeOptions {
  readonly mode: "passive-authorized-serial";
  readonly source: SourceIdentity;
  /** Host-selected,already transmitting bytes. No chooser,serial reconfiguration or requests are performed. */
  readonly openPort: (
    signal: AbortSignal,
  ) => ReadOnlyBytePort | Promise<ReadOnlyBytePort>;
  readonly signal?: AbortSignal;
  /** Whole setup/read budget,default15s,max300s. */
  readonly timeoutMs?: number;
  /** Cleanup acknowledgment budget,default2s,max30s;unconfirmed ownership is quarantined. */
  readonly closeTimeoutMs?: number;
  /** Maximum one host chunk,default64KiB,max1MiB. */
  readonly maxChunkBytes?: number;
}
export type DatexFeedMetadata = Required<DatexDecodeOptions> & {
  readonly maxChunkBytes: number;
} & (
    | { readonly mode: "passive-authorized-serial" }
    | {
        readonly mode: "active-host-reviewed-requests";
        /** Host write fulfillment only,not a native acceptance acknowledgment. */
        readonly readiness: "host-writes-completed";
        readonly startupRequests: number;
        readonly shutdownRequests: number;
        readonly expectedDriLevels: readonly number[];
        readonly expectedPlugIds?: readonly number[];
        /** Host-declared aggregate,not a measured device rate. */
        readonly declaredWaveformSamplesPerSecond: number;
      }
  );
export interface DatexReading {
  readonly source: Readonly<SourceIdentity>;
  readonly frame: DatexSerialFrame;
  /** Host receipt of the chunk completing the frame; not a monitor/sample clock. */
  readonly receivedTimeMs: number;
  /** Local monotonic packet index,not the8-bit device record number or a loss estimate. */
  readonly receivedPacketIndex: number;
}
export interface DatexSession {
  readonly source: Readonly<SourceIdentity>;
  readonly closed: boolean;
  metadata(): Readonly<DatexFeedMetadata>;
  /** One native record,without background prefetch or another frame queue. */
  read(): Promise<DatexReading>;
  stats(): Readonly<{
    pendingBytes: number;
    frames: number;
    serialBytes: number;
  }>;
  close(): Promise<ByteSessionCloseReport>;
}
export function snapshotDatexSource(value: unknown) {
  const s = fields(value, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport",
  ]);
  for (const k of Object.keys(s))
    if (
      typeof s[k] !== "string" ||
      !(s[k] as string).trim() ||
      (s[k] as string).length > 256 ||
      /[\x00-\x1f\x7f]/.test(s[k] as string)
    )
      throw new E("input");
  try {
    return createSource(s as unknown as SourceIdentity);
  } catch {
    throw new E("input");
  }
}
export function snapshotDatexMetadata(
  value: unknown,
): Readonly<DatexFeedMetadata> {
  const m = fields(value, [
    "profile",
    "mode",
    "maxRecordBytes",
    "maxSubrecords",
    "maxChunkBytes",
    "readiness",
    "startupRequests",
    "shutdownRequests",
    "expectedDriLevels",
    "expectedPlugIds",
    "declaredWaveformSamplesPerSecond",
  ]);
  const active = m.mode === "active-host-reviewed-requests";
  if (!active && m.mode !== "passive-authorized-serial") throw new E("input");
  if (
    !active &&
    [
      "readiness",
      "startupRequests",
      "shutdownRequests",
      "expectedDriLevels",
      "expectedPlugIds",
      "declaredWaveformSamplesPerSecond",
    ].some((k) => m[k] !== undefined)
  )
    throw new E("input");
  if (active && m.readiness !== "host-writes-completed") throw new E("input");
  const o = options({
    profile: m.profile,
    maxRecordBytes: m.maxRecordBytes,
    maxSubrecords: m.maxSubrecords,
  } as DatexDecodeOptions);
  return Object.freeze({
    profile: o.profile,
    maxRecordBytes: o.maxRecordBytes,
    maxSubrecords: o.maxSubrecords,
    maxChunkBytes: bounded(m.maxChunkBytes ?? 65536, 1, 1048576),
    ...(active
      ? {
          mode: "active-host-reviewed-requests" as const,
          readiness: "host-writes-completed" as const,
          startupRequests: bounded(m.startupRequests, 1, 8),
          shutdownRequests: bounded(m.shutdownRequests, 1, 8),
          expectedDriLevels: integers(m.expectedDriLevels, 0, 255),
          ...(m.expectedPlugIds === undefined
            ? {}
            : { expectedPlugIds: integers(m.expectedPlugIds, 0, 65535) }),
          declaredWaveformSamplesPerSecond: bounded(
            m.declaredWaveformSamplesPerSecond,
            0,
            600,
          ),
        }
      : { mode: "passive-authorized-serial" as const }),
  });
}
/** Passive feed over the shared byte-port owner. It never writes,starts/stops the monitor or infers patient identity. */
export async function openOwnedDatexFeed(input: DatexFeedOptions) {
  const o = fields(input, [
    "profile",
    "maxRecordBytes",
    "maxSubrecords",
    "mode",
    "source",
    "openPort",
    "signal",
    "timeoutMs",
    "closeTimeoutMs",
    "maxChunkBytes",
  ]);
  if (o.mode !== "passive-authorized-serial") throw new E("input");
  const metadata = snapshotDatexMetadata({
      profile: o.profile,
      mode: o.mode,
      maxRecordBytes: o.maxRecordBytes,
      maxSubrecords: o.maxSubrecords,
      maxChunkBytes: o.maxChunkBytes,
    }),
    source = snapshotDatexSource(o.source);
  if (typeof o.openPort !== "function") throw new E("input");
  if (o.signal !== undefined && !(o.signal instanceof AbortSignal))
    throw new E("input");
  const decoder = createDatexDecoder({
    profile: metadata.profile,
    maxRecordBytes: metadata.maxRecordBytes,
    maxSubrecords: metadata.maxSubrecords,
    maxChunkBytes: metadata.maxChunkBytes,
  });
  const native = await openByteSession(
    {
      source,
      openPort: o.openPort as DatexFeedOptions["openPort"],
      signal: o.signal as AbortSignal | undefined,
      timeoutMs: bounded(o.timeoutMs ?? 15000, 1, 300000),
      closeTimeoutMs: bounded(o.closeTimeoutMs ?? 2000, 1, 30000),
      maxChunkBytes: metadata.maxChunkBytes,
    },
    decoder,
    (frame, meta): DatexReading => ({
      source: meta.source,
      frame,
      receivedTimeMs: meta.receivedTimeMs,
      receivedPacketIndex: meta.receivedPacketIndex,
    }),
    1,
    E,
  );
  const session: DatexSession = Object.freeze({
    source,
    get closed() {
      return native.closed;
    },
    metadata: () => metadata,
    read: async () => {
      try {
        return await native.read();
      } catch (error) {
        if (native.closed) decoder.close();
        throw error;
      }
    },
    stats: native.stats,
    close: () => {
      const p = native.close();
      decoder.close();
      return p;
    },
  });
  return {
    session,
    runIo: <T>(fn: () => Promise<T>) => runByteSessionIo(native, fn),
  };
}
/** Passive connection; no write capability or command plan is acquired. */
export async function openDatexFeed(
  input: DatexFeedOptions,
): Promise<DatexSession> {
  return (await openOwnedDatexFeed(input)).session;
}
