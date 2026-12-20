import type { ViatomEcgCalibration, ViatomEcgWave } from "./types.js";
export type ViatomEcgRecordFamily = "er1" | "er2";
export interface ViatomEcgRecordOptions<F extends ViatomEcgRecordFamily = ViatomEcgRecordFamily> {
    readonly family: F;
    /** Explicit SDK1.3.9 structural profile;not inferred from a native filename or a USB marketing name. */
    readonly profile: "er1-er2-10-20-v1";
    /** Exact caller-reviewed version byte and native u32 LE trailer marker. No presumed default magic/version. */
    readonly expectedVersion: number;
    readonly expectedMagic: number;
    /** Required acknowledgement:the u16 data CRC is preserved,not verified because its algorithm/coverage are not established. */
    readonly checksum: "preserve";
    /** Native signed counts by default;calibrated output is separately tagged and opt-in. */
    readonly calibration?: ViatomEcgCalibration;
    /** Default4MiB,hard64MiB. Applied before copying input. */
    readonly maxBytes?: number;
    /** Default1,000,000,hard8,000,000 decoded samples. Checked in bounded preflight before exposing data. */
    readonly maxSamples?: number;
}
export interface ViatomEcgRecordHeader<F extends ViatomEcgRecordFamily = ViatomEcgRecordFamily> {
    readonly family: F;
    readonly profile: "er1-er2-10-20-v1";
    readonly fileVersion: number;
    /** Exact native u32 at trailer0;not recomputed from sample count or converted to a start time. */
    readonly recordingTimeSeconds: number;
    readonly dataCrc: number;
    readonly magic: number;
    readonly integrity: "unverified";
    readonly header: Uint8Array;
    readonly trailer: Uint8Array;
    readonly compressedBytes: number;
    readonly samples: number;
    /** Documented125Hz timebase;this file profile contains no established UTC start timestamp. */
    readonly sampleRateHz: 125;
    readonly clockBasis: "sample-index";
    readonly codec: "delta8-mask16-v1";
    readonly calibration: ViatomEcgCalibration;
}
export interface ViatomEcgRecordBlock<F extends ViatomEcgRecordFamily = ViatomEcgRecordFamily> {
    readonly family: F;
    readonly start: number;
    readonly count: number;
    readonly done: boolean;
    /** Offsets into the compressed waveform,excluding the10-byte file header. */
    readonly compressedOffset: number;
    readonly nextCompressedOffset: number;
    /** Native counts include -32768 and32767;only32767 is masked invalid. raw is this block's exact compressed bytes. */
    readonly wave: ViatomEcgWave;
}
export interface ViatomEcgRecording<F extends ViatomEcgRecordFamily = ViatomEcgRecordFamily> {
    readonly closed: boolean;
    /** Fresh copies of header/trailer. Reading metadata never advances the waveform. */
    metadata(): ViatomEcgRecordHeader<F>;
    /** Complete original file snapshot;no inferred header correction,CRC repair or filesystem write. */
    bytes(): Uint8Array;
    /** Sequential finite cursor,default256,max65536 samples. No seek/replay,history or sample deduplication. Repeated EOF returns a checked empty final block. */
    readBlock(count?: number): ViatomEcgRecordBlock<F>;
    close(): {
        readonly forced: false;
    };
}
/** Explicit ER1/ER2 native recording envelope and bounded scalar delta reader.
 * One bounded preflight counts/validates the compressed stream;demand reads decode again without retaining full decoded history.
 * Original source counts are preserved;SDK display-side -32768 dropping/32767-to-zero substitution is intentionally absent.
 */
export declare function openViatomEcgRecording<const F extends ViatomEcgRecordFamily>(input: Uint8Array, options: ViatomEcgRecordOptions<F>): ViatomEcgRecording<F>;
