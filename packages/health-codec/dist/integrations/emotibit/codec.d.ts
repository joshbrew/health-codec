import { type EmotiBitPacket, type EmotiBitSignal, type EmotiBitBatch } from "./types.js";
import type { HealthEventBatch } from "../../api/types.js";
import { type EmotiBitInfoFile } from "./metadata.js";
export declare function emotiBound(v: number, min: number, max: number): number;
/** One newline-delimited native CSV packet. Payload is not RFC4180 CSV: commas/quotes/newlines in user text require the vendor's own representation. */
export declare function decodeEmotiBitPacket(bytes: Uint8Array): EmotiBitPacket;
/** Datagram boundaries are authoritative. Never join fragments across UDP loss/reordering; each packet must end with LF. All parsing is bounded before projecting any signal. */
export declare function decodeEmotiBitDatagram(bytes: Uint8Array, options?: {
    readonly maxDatagramBytes?: number;
    readonly maxPacketsPerDatagram?: number;
}): readonly EmotiBitPacket[];
/** Protocol1 scalar projection. Text,composite,unknown/future-version and native truncated payloads remain raw. Known scalar length/lexical faults reject,never fill or guess. */
export declare function emotiBitSignal(packet: EmotiBitPacket, info?: EmotiBitInfoFile): EmotiBitSignal | undefined;
/** Existing canonical event rows; packet clock has no per-sample offsets and may wrap/reset. Native user/control/log payloads remain on raw. */
export declare function emotiBitEvents(batch: EmotiBitBatch): HealthEventBatch<EmotiBitPacket>;
