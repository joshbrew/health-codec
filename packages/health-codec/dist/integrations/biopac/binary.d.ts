import type { SourceIdentity } from "../../core/index.js";
import { type BiopacChannel, type BiopacDataType } from "./types.js";
export interface BiopacBinaryChannel {
    readonly channel: BiopacChannel;
    readonly format: BiopacDataType;
    /** Positive integer schedule divisor; no rate/default is inferred from the channel number. */
    readonly divider: number;
    readonly label?: string;
    readonly unit?: string;
    /** Optional native short calibration; retained, never applied to raw values. */
    readonly scaling?: {
        readonly scale: number;
        readonly offset: number;
    };
}
export interface BiopacBinaryLayout {
    /** Base frame Hz, or individual connection Hz for connection-samples. Not UTC. */
    readonly sampleRateHz: number;
    /** Explicit index interpretation. connection-samples requires exactly one channel with divider1. */
    readonly indexBasis: "base-frames" | "connection-samples";
    /** Exact source wire order. No automatic channel sorting or type/default inference. */
    readonly channels: readonly BiopacBinaryChannel[];
}
export interface BiopacBinarySegment {
    readonly layout: BiopacBinaryLayout;
    /** Source schedule indices; TCP indices are host-declared/counted, not loss-verifiable. */
    readonly frameIndices: Float64Array;
    readonly channels: readonly {
        readonly config: BiopacBinaryChannel;
        readonly sampleRateHz: number;
        readonly indices: Float64Array;
        readonly values: Int16Array | Float32Array | Float64Array;
    }[];
    /** Owned exact complete frame bytes; unscaled values preserve native IEEE754 nonfinite values. */
    readonly raw: Uint8Array;
    readonly nextIndex: number;
}
export type BiopacBinaryContinuity = {
    readonly kind: "tcp-counted";
    readonly sourceLoss: "not-observable";
} | {
    readonly kind: "first" | "contiguous" | "forward-gap" | "backward-duplicate-wrap-or-reset";
    readonly observedIndex: number;
    readonly expectedIndex?: number;
};
export interface BiopacBinaryPacket {
    readonly transport: "tcp" | "udp";
    readonly continuity: BiopacBinaryContinuity;
    readonly segments: readonly BiopacBinarySegment[];
    /** Complete datagram including padding for UDP; exact complete frame bytes for a TCP segment. */
    readonly raw: Uint8Array;
    readonly udp?: {
        readonly startIndex: number;
        readonly dataBytes: number;
        readonly nextIndex: number;
    };
}
export interface BiopacBinaryReading {
    readonly source: Readonly<SourceIdentity>;
    readonly streamId: string;
    readonly packet: BiopacBinaryPacket;
}
export interface BiopacBinaryConnection {
    readonly closed: boolean;
    read(): Promise<BiopacBinaryReading | null>;
    close(): unknown;
}
export interface BiopacTcpDecoder {
    readonly layout: BiopacBinaryLayout;
    /** Copies consumed bytes synchronously. false yields at a complete output segment; retain the unconsumed input suffix. */
    feed(bytes: Uint8Array, emit: (segment: BiopacBinarySegment) => boolean | void): number;
    /** Native TCP EOF. Rejects an incomplete final sample frame. No acquisition/output command. */
    finish(): void;
    close(): void;
    stats(): Readonly<{
        closed: boolean;
        pendingBytes: number;
        nextIndex: number;
        frames: number;
        workspaceBytes: number;
    }>;
}
export declare function validateBiopacBinaryLayout(input: BiopacBinaryLayout): BiopacBinaryLayout;
/** Bounded headerless frame decoder. Explicit start index is required: TCP carries neither a sample counter nor a graph identity. */
export declare function createBiopacTcpDecoder(input: BiopacBinaryLayout, options: {
    readonly startIndex: number;
    readonly maxFramesPerSegment?: number;
    readonly maxBytesPerFeed?: number;
}): BiopacTcpDecoder;
/** One exact fixed-size datagram. Padding is preserved but never decoded as samples. No reordering,wrap/reset inference or retransmit. */
export declare function decodeBiopacDatagram(bytes: Uint8Array, input: BiopacBinaryLayout, options: {
    readonly packetBytes: number;
    readonly expectedIndex?: number;
    readonly maxFramesPerSegment?: number;
}): BiopacBinaryPacket;
