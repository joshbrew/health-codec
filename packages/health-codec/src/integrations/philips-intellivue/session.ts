import { createSource, type SourceIdentity } from "../../core/index.js";
import {
  connectDatagramFeed,
  type DatagramPort,
  type DatagramCloseReport,
} from "../../local/datagrams.js";
import { fields, integer } from "./binary.js";
import { decodeIntellivueDataExport } from "./codec.js";
import {
  IntellivueError as E,
  type IntellivueDataExportFrame,
  type IntellivueDecodeOptions,
} from "./types.js";
export interface IntellivueFeedOptions extends IntellivueDecodeOptions {
  /** Explicitly authorized/already-associated data-export packets. This does not request an association or send commands. */
  readonly mode: "passive-authorized-packets";
  readonly source: SourceIdentity;
  readonly openDatagrams: (
    signal: AbortSignal,
  ) => DatagramPort | Promise<DatagramPort>;
  readonly signal?: AbortSignal;
  /** Setup/per-read bound,default15s,max300s. */ readonly timeoutMs?: number;
  /** Default2s,max30s acknowledgment wait;forced cleanup is reported. */ readonly closeTimeoutMs?: number;
}
export type IntellivueSessionMetadata = Required<IntellivueDecodeOptions> &
  (
    | { readonly mode: "passive-authorized-packets" }
    | {
        readonly mode: "active-read-only";
        readonly initialDatagramIndex: number;
      }
  );
export interface IntellivueReading {
  readonly source: Readonly<SourceIdentity>;
  readonly frame: IntellivueDataExportFrame;
  /** Host receipt supplied by the authorized source;not monitor/acquisition time. */ readonly receivedTimeMs: number;
  /** Local datagram order only;not a device counter or loss estimate. */ readonly receivedDatagramIndex: number;
  readonly peer?: Readonly<{ address: string; port: number }>;
}
export interface IntellivueSession {
  readonly source: Readonly<SourceIdentity>;
  readonly closed: boolean;
  metadata(): Readonly<IntellivueSessionMetadata>;
  /** One complete Data Export APDU per read. Linked replies remain individual packets;use the explicit tracker when complete groups are needed. */
  read(): Promise<IntellivueReading>;
  stats(): Readonly<{ datagrams: number; packets: number }>;
  close(): Promise<DatagramCloseReport>;
}
export function snapshotIntellivueSource(input: unknown) {
  const s = fields(input, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport",
  ]);
  for (const k of ["targetUserId", "connectionId", "deviceId", "transport"])
    if (
      typeof s[k] !== "string" ||
      !s[k].trim() ||
      s[k].length > 256 ||
      /[\x00-\x1f\x7f]/.test(s[k] as string)
    )
      throw new E("input");
  return createSource(s as unknown as SourceIdentity);
}
export function snapshotIntellivueMetadata(
  input: unknown,
): Readonly<IntellivueSessionMetadata> {
  const m = fields(input, [
    "mode",
    "profile",
    "contextId",
    "maxPacketBytes",
    "maxItems",
    "initialDatagramIndex",
  ]);
  if (
    (m.mode !== "passive-authorized-packets" &&
      m.mode !== "active-read-only") ||
    m.profile !== "philips-data-export-2015-08"
  )
    throw new E("input");
  if (
    m.mode === "passive-authorized-packets" &&
    m.initialDatagramIndex !== undefined
  )
    throw new E("input");
  if (m.mode === "active-read-only" && m.contextId !== 2) throw new E("input");
  return Object.freeze({
    mode: m.mode,
    profile: m.profile,
    contextId: integer(m.contextId, 0, 65535),
    maxPacketBytes: integer(m.maxPacketBytes ?? 1380, 8, 65507),
    maxItems: integer(m.maxItems ?? 1024, 1, 16384),
    ...(m.mode === "active-read-only"
      ? {
          initialDatagramIndex: integer(
            m.initialDatagramIndex,
            0,
            Number.MAX_SAFE_INTEGER - 1,
          ),
        }
      : {}),
  }) as Readonly<IntellivueSessionMetadata>;
}
/** Owns a single granted packet port through the canonical cross-integration owner.
 * Pure demand reads:no association,polling,acknowledgment,prefetch,linked retention or socket discovery. */
export async function openIntellivueFeed(
  input: IntellivueFeedOptions,
): Promise<IntellivueSession> {
  const o = fields(input, [
    "mode",
    "profile",
    "contextId",
    "maxPacketBytes",
    "maxItems",
    "source",
    "openDatagrams",
    "signal",
    "timeoutMs",
    "closeTimeoutMs",
  ]);
  const metadata = snapshotIntellivueMetadata({
      mode: o.mode,
      profile: o.profile,
      contextId: o.contextId,
      maxPacketBytes: o.maxPacketBytes,
      maxItems: o.maxItems,
    }),
    source = snapshotIntellivueSource(o.source);
  if (
    typeof o.openDatagrams !== "function" ||
    (o.signal !== undefined && !(o.signal instanceof AbortSignal))
  )
    throw new E("input");
  const timeoutMs = integer(o.timeoutMs ?? 15000, 1, 300000),
    closeTimeoutMs = integer(o.closeTimeoutMs ?? 2000, 1, 30000);
  const feed = await connectDatagramFeed(
    {
      source,
      openDatagrams: o.openDatagrams as IntellivueFeedOptions["openDatagrams"],
      signal: o.signal as AbortSignal | undefined,
      timeoutMs,
      closeTimeoutMs,
      maxDatagramBytes: Math.max(32, metadata.maxPacketBytes),
      maxPacketsPerDatagram: 1,
    },
    E,
    (d, c) => {
      if (
        !Number.isSafeInteger(c.index) ||
        c.index < 0 ||
        !Number.isSafeInteger(c.index + 1)
      )
        throw new E("capacity");
      if (
        d.peer &&
        (!d.peer.address.trim() ||
          d.peer.address.length > 256 ||
          /[\x00-\x1f\x7f]/.test(d.peer.address))
      )
        throw new E("format");
      const frame = decodeIntellivueDataExport(
        d.bytes,
        metadataOptions(metadata),
      );
      return {
        packetCount: 1,
        batch: Object.freeze({
          source,
          frame,
          receivedTimeMs: d.receivedTimeMs,
          receivedDatagramIndex: c.index,
          ...(d.peer
            ? {
                peer: Object.freeze({
                  address: d.peer.address,
                  port: d.peer.port,
                }),
              }
            : {}),
        }),
      };
    },
  );
  return Object.freeze({
    source,
    get closed() {
      return feed.closed;
    },
    metadata() {
      if (feed.closed) throw new E("closed");
      return metadata;
    },
    read: feed.read,
    stats: feed.stats,
    close: feed.close,
  });
}
function metadataOptions(
  m: IntellivueSessionMetadata,
): IntellivueDecodeOptions {
  return {
    profile: m.profile,
    contextId: m.contextId,
    maxPacketBytes: m.maxPacketBytes,
    maxItems: m.maxItems,
  };
}
