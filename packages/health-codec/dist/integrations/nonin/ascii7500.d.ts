import { type SourceIdentity } from "../../core/index.js";
import { type PullDeviceDefinition } from "../../api/pull.js";
import type { HealthEvent, HealthEventBatch } from "../../api/types.js";
import { type NoninLinkOptions, type NoninCloseReport, type NoninDiagnostics } from "./types.js";
export type Nonin7500Model = "7500" | "7500FO";
/** No missing-value sentinel or per-reading validity bit is specified by the audited ASCII format. */
export interface Nonin7500Quantity<U extends "%" | "beats/min" = "%" | "beats/min"> {
    /** Exact extracted token, excluding separator/padding whitespace. Original spacing stays in raw. */
    readonly token: string;
    /** Present only for a1..3 digit decimal token. Zero/out-of-display-range numbers remain unchanged. */
    readonly value?: number;
    readonly unit: U;
    readonly interpretation: "numeric" | "uninterpreted-token";
    readonly validity: "not-transmitted";
    /** Published display range, not clinical usability. Absent for a nonnumeric token. */
    readonly inDocumentedRange?: boolean;
}
interface LineBase<M extends Nonin7500Model> {
    /** Host-selected model, not an identity inferred from an advertising/header string. */
    readonly model: M;
    /** Owned original ASCII bytes, including CRLF. */
    readonly raw: Uint8Array;
    /** Exact printable ASCII/tab line body, excluding CRLF; startup header text is not parsed as a timestamp. */
    readonly text: string;
    readonly integrity: "ascii-crlf-only-no-checksum";
}
export type Nonin7500Line<M extends Nonin7500Model = Nonin7500Model> = LineBase<M> & ({
    readonly kind: "reading";
    readonly pulseRate: Nonin7500Quantity<"beats/min">;
    readonly oxygenSaturation: Nonin7500Quantity<"%">;
    /** Native trailing asterisk only. No software button write or physiological event inference. */
    readonly eventMarker: boolean;
    readonly nominalRecordRateHz: 1;
} | {
    readonly kind: "text";
});
export interface Nonin7500Diagnostics extends NoninDiagnostics {
    /** All complete native lines, including text; not a physiological sample count. */
    readonly acceptedLines: number;
    readonly readingLines: number;
    readonly textLines: number;
}
export interface Nonin7500Options<M extends Nonin7500Model = Nonin7500Model> extends NoninLinkOptions {
    readonly model: M;
    /** Including CRLF:default256,32..4096. Input chunks remain independently bounded. */
    readonly maxLineBytes?: number;
}
export interface Nonin7500Batch<M extends Nonin7500Model = Nonin7500Model> {
    readonly source: SourceIdentity;
    readonly packet: Nonin7500Line<M>;
    readonly receivedTimeMs: number;
    /** Accepted local line order includes header/text lines. No native sequence counter is supplied. */
    readonly receivedPacketIndex: number;
    readonly diagnostics: Nonin7500Diagnostics;
    readonly clock: "host-receipt-no-device-clock";
    readonly lossDetection: "ascii-crlf-only-no-sample-counter";
}
export interface Nonin7500Connection<M extends Nonin7500Model = Nonin7500Model> {
    readonly closed: boolean;
    /** Consume a native text or measurement line. No background drain. */
    read(): Promise<Nonin7500Batch<M>>;
    stats(): Nonin7500Diagnostics;
    close(): Promise<NoninCloseReport>;
}
/** Audited7500/7500FO ASCII serial line only. No OEM bit fields, missing sentinels, quality, date grammar or UTC conversion are invented.
 * Native field tokens/padding are preserved; unknown at-most3-character tokens stay uninterpreted, not zero/null.
 */
export declare function decodeNonin7500Line<const M extends Nonin7500Model>(selectedModel: M, input: Uint8Array, maxLineBytes?: number): Nonin7500Line<M>;
/** Fixed bounded line assembler with exact consumed-byte pause/resume. Malformed framing is terminal; no silent resynchronization. */
export declare function createNonin7500Decoder<const M extends Nonin7500Model>(selectedModel: M, options?: {
    readonly maxLineBytes?: number;
}): Readonly<{
    stats: () => Nonin7500Diagnostics;
    feed(input: Uint8Array, emit: (line: Nonin7500Line<M>) => boolean | void): number;
}>;
/** Read-only9600-baud,8-data-bit,2-stop-bit route. Host provides the7500SC/serial settings or an authorized byte tunnel.
 * Shared ownership/deadline/abort/close logic also prevents stealing a port from an OEM III connection.
 */
export declare function connectNonin7500<const M extends Nonin7500Model>(input: Nonin7500Options<M>): Promise<Nonin7500Connection<M>>;
/** Existing canonical event envelope. Marker uses received-line order; native header calendars are opaque and never asserted as UTC. */
export declare function nonin7500Events<M extends Nonin7500Model>(batch: Nonin7500Batch<M>): HealthEventBatch<Nonin7500Batch<M>>;
type Routes<M extends Nonin7500Model> = {
    heartRate: {
        read: (c: Nonin7500Connection<M>) => Promise<Nonin7500Batch<M>>;
        select: (b: Nonin7500Batch<M>) => Nonin7500Quantity<"beats/min"> | undefined;
    };
    oxygenSaturation: {
        read: (c: Nonin7500Connection<M>) => Promise<Nonin7500Batch<M>>;
        select: (b: Nonin7500Batch<M>) => Nonin7500Quantity<"%"> | undefined;
    };
    events: {
        read: (c: Nonin7500Connection<M>) => Promise<Nonin7500Batch<M>>;
        select: (b: Nonin7500Batch<M>) => readonly HealthEvent[] | undefined;
    };
};
/** Same familiar common getters for an explicit7500-family model. Each getter consumes the next matching line.
 * Header/text lines stay available via.api.connection().read(); no PPG/quality/raw optical channels are supplied by this format.
 * Events wait for a native starred reading; use its raw packet to correlate the readings and marker in one line.
 */
export declare function nonin7500Device<const M extends Nonin7500Model>(selectedModel: M, input: Omit<Nonin7500Options<M>, "model" | "signal">): PullDeviceDefinition<Record<string, never>, Nonin7500Connection<M>, Nonin7500Batch<M>, Routes<M>>;
export {};
