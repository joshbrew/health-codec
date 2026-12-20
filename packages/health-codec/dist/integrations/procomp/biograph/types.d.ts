import type { SourceIdentity } from "../../../core/index.js";
import type { OwnedFileInput } from "../../../files/owned-input.js";
import type { BinaryFileSource } from "../../../files/binary.js";
/** Selected PsPM-compatible text export only; not proprietary .ttl databases or live TCP/COM. */
export type BioGraphMode = "channel" | "interval";
export type BioGraphMetric = "eeg" | "emg" | "ecg" | "ppg" | "eda" | "temperature" | "respiration" | "heartRate" | "hrv";
export interface BioGraphReadOptions {
    /** Exact export workflow pin. Both layouts require nine header lines and two numeric CSV columns. */
    readonly mode: BioGraphMode;
    /** Host assertion, never inferred by concatenating header digits. Omit for unknown/irregular timing. */
    readonly sampleRateHz?: number;
    /** Optional absolute tolerance for checking adjacent timestamps against the asserted rate, including across reads. Requires sampleRateHz. */
    readonly toleranceSeconds?: number;
    /** Optional exact nine decoded header lines, in order, without CR/LF. */
    readonly expectedHeader?: readonly string[];
    readonly maxFileBytes?: number;
    readonly maxHeaderBytes?: number;
    readonly maxRows?: number;
    readonly chunkBytes?: number;
    readonly maxCellChars?: number;
    readonly signal?: AbortSignal;
}
export interface BioGraphHeader {
    readonly layout: "biograph-nine-line-two-column";
    readonly mode: BioGraphMode;
    /** Verbatim decoded UTF-8 header lines. No patient/date/unit strings are interpreted. */
    readonly lines: readonly string[];
    readonly dataOffset: number;
    readonly fileBytes: number;
    readonly sampleRateHz: number | null;
    readonly toleranceSeconds: number | null;
    readonly encoding: "utf-8";
}
export interface BioGraphRow {
    readonly index: number;
    readonly lineStart: number;
    readonly lineEnd: number;
    /** Original two CSV cells, including numeric precision and surrounding whitespace. */
    readonly cells: readonly [string, string];
    /** First-column seconds as IEEE754 Number;the raw cell remains authoritative for lexical/arbitrary precision. No UTC,missing samples,R peaks or interval durations are inferred. */
    readonly timeSeconds: number;
    /** Second-column IEEE754 Number,without scaling/filtering/unit conversion. Original precision remains in cells[1]. */
    readonly value: number;
}
export interface BioGraphFile {
    readonly header: BioGraphHeader;
    headerBytes(): Uint8Array;
    /** One bounded cursor; consuming a second iterator is rejected. Consumer return stops range I/O. */
    rows(): AsyncGenerator<BioGraphRow>;
    /** Original bytes, bounded to chunkBytes per request. Source must remain open and immutable. */
    readBytes(offset: number, length: number): Promise<Uint8Array>;
}
export type BioGraphInput = Uint8Array | Blob | BinaryFileSource;
export interface BioGraphReading {
    readonly source: Readonly<SourceIdentity>;
    readonly header: BioGraphHeader;
    readonly rows: readonly BioGraphRow[];
    readonly clockId: string;
    readonly done: boolean;
}
export interface BioGraphData<M extends BioGraphMetric = BioGraphMetric> {
    readonly metric: M;
    /** Explicit host assertion; null means unknown. Exported values remain unaltered in either case. */
    readonly unit: string | null;
    readonly sampleRateHz: number | null;
    readonly clock: "export-relative-seconds";
    readonly clockId: string;
    readonly rows: readonly BioGraphRow[];
    readonly done: boolean;
}
export interface BioGraphConnection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): BioGraphHeader;
    headerBytes(): Uint8Array;
    readBytes(offset: number, length: number): Promise<Uint8Array>;
    read(): Promise<BioGraphReading>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export interface BioGraphDeviceOptions<Input, M extends BioGraphMetric> {
    readonly source: SourceIdentity;
    /** Sensor meaning is explicit. A BioGraph processed channel is not automatically a raw waveform. */
    readonly metric: M;
    readonly unit: string | null;
    readonly parser: Omit<BioGraphReadOptions, "signal">;
    readonly open: (input: Input, signal: AbortSignal) => OwnedFileInput | Promise<OwnedFileInput>;
    readonly blockRows?: number;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
}
