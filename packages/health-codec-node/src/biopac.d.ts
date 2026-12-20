import type { SourceIdentity } from "health-codec";
import type {
  BiopacBinaryLayout,
  BiopacBinaryConnection,
  BiopacBinaryReading,
  BiopacMapping,
  BiopacError,
  biopacStreamDevice,
} from "health-codec/local/biopac";
interface Stream {
  /** Host key preserved on every reading; unique within this receiver, max128 characters. */
  readonly id: string;
  /** Local destination port0..65535;0 selects an ephemeral port reported in addresses. */
  readonly port: number;
  /** Exact source wire order/formats/dividers and explicit index basis; no source defaults inferred. */
  readonly layout: BiopacBinaryLayout;
}
export type BiopacReceiverOptions = {
  /** Explicit local IPv4 interface. A specific interface is preferred;0.0.0.0 is an explicit wide bind. */
  readonly localAddress: string;
  /** Exact unicast IPv4 peer filter, not authenticated hardware identity; no DNS/discovery. */
  readonly remoteAddress: string;
  /** Trusted host registration, snapshotted before I/O; never inferred from the peer IP or graph. */
  readonly source: SourceIdentity;
  /** Default256,1..4096;total channel*frame workspace slots across streams<=262144. */
  readonly maxFramesPerSegment?: number;
  /** Default256,1..4096;overflow fails closed,with no silent overwrite/prefetch. */
  readonly maxBufferedPackets?: number;
  /** Owned output buffers only:default8MiB,4096..64MiB. Separate from heap and OS socket memory. */
  readonly maxBufferedBytes?: number;
  /** UDP requested OS receive buffer:default1MiB,8192..8MiB;actual size appears in addresses. */
  readonly receiveBufferBytes?: number;
  /** Startup and each parent/worker request:default5000,1..300000ms. Not a UDP acquisition-end timeout. */
  readonly timeoutMs?: number;
  /** Actual worker exit deadline:default2000,1..30000ms;forced termination is reported. */
  readonly closeTimeoutMs?: number;
  /** Cancels setup and the owned worker lifetime;does not stop source acquisition/physical outputs. */
  readonly signal?: AbortSignal;
} & (
  | {
      /** Reverse TCP:AcqKnowledge connects to these listeners;one accepted acquisition per stream. */
      readonly transport: "tcp";
      readonly streams: readonly (Stream & {
        /** Explicit host-declared first base/connection index;TCP has no native counter. */ readonly startIndex: number;
      })[];
    }
  | {
      /** Fixed-size native datagrams;no automatic retransmit,reorder,wrap/reset inference or end marker. */
      readonly transport: "udp";
      readonly streams: readonly (Stream & {
        /** Exact configured fixed datagram size8..65507,including eight-byte header and padding. */
        readonly packetBytes: number;
        /** Optional exact source UDP port1..65535;remoteAddress is always checked. */
        readonly remotePort?: number;
        /** Optional known first native uint32 index;otherwise first receipt makes no earlier-loss claim. */
        readonly expectedStartIndex?: number;
      })[];
    }
);
export interface BiopacReceiverStats {
  /** Decoded UDP packets or TCP output segments;TCP network chunking affects this count. */
  readonly receivedPackets: number;
  readonly queuedPackets: number;
  readonly queuedBytes: number;
  readonly rejectedPeers: number;
  /** Queued/overflow packets explicitly discarded on failure/close;not a kernel/source loss count. */
  readonly discardedPackets: number;
  readonly endedStreams: readonly string[];
  readonly closed: boolean;
}
export interface BiopacReceiver extends BiopacBinaryConnection {
  /** Sanitized native error code;raw sensor bytes are never logged or attached to error text. */
  readonly lastFailure: BiopacError | undefined;
  /** Bound addresses only;no proof of peer,acquisition or authenticated device identity. */
  readonly addresses: readonly {
    readonly id: string;
    readonly address: string;
    readonly port: number;
    readonly transport: "tcp" | "udp";
    readonly receiveBufferBytes?: number;
  }[];
  /** Returns one owned native packet or null while idle. One read/inspect at a time;no parent prefetch.
   * Raw bytes and native typed arrays retain source values;TCP EOF closes after queued packets drain.
   * UDP silence is not interpreted as end-of-acquisition. */
  read(): Promise<BiopacBinaryReading | null>;
  /** Most recent worker snapshot;use inspect() for a fresh serialized request. */ stats(): Readonly<BiopacReceiverStats>;
  /** Fresh serialized worker counters;shares the operation guard with read(). */
  inspect(): Promise<Readonly<BiopacReceiverStats>>;
  /** Stops owned listeners/sockets and waits for worker exit. forced:true means termination was required.
   * Never sends a graph,acquisition,output or stimulation command to AcqKnowledge. */
  close(): Promise<{ readonly forced: boolean }>;
}
/** Explicit built-in Node receiver worker;ready means bound listeners,not a connected/licensed/acquiring device.
 * No native SDK,FFI,BrainFlow,LSL or WebSocket dependency is installed/loaded. Configuration is immutable per session. */
export function openBiopacReceiver(
  options: BiopacReceiverOptions,
): Promise<BiopacReceiver>;
/** Canonical common waveform handle with only host-mapped metric getters and full receiver tools on .api.connection().
 * Trusted options cannot be overridden by common/remote setup input;each fresh setup owns its receiver worker. */
export function biopacDevice<const M extends BiopacMapping>(
  mapping: M,
  options:
    | Omit<Extract<BiopacReceiverOptions, { transport: "tcp" }>, "signal">
    | Omit<Extract<BiopacReceiverOptions, { transport: "udp" }>, "signal">,
): ReturnType<
  typeof biopacStreamDevice<M, Record<string, never>, BiopacReceiver>
>;
