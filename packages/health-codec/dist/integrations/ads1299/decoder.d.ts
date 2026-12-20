export type Ads1299Channels = 4 | 6 | 8;
export type Ads1299Gain = 1 | 2 | 4 | 6 | 8 | 12 | 24;
export interface Ads1299Scale {
    /** Host-verified differential reference voltage. No internal-reference default is inferred. */
    readonly referenceVolts: number;
    /** Actual programmed gain, one common value or one per channel. */
    readonly gain: Ads1299Gain | readonly Ads1299Gain[];
}
export interface Ads1299Config<C extends Ads1299Channels = Ads1299Channels> {
    readonly channels: C;
    readonly scale?: Ads1299Scale;
}
export interface Ads1299Status {
    readonly word: number;
    /** Raw LOFF_STATP bits. Validity depends on the externally configured lead-off sensing registers. */
    readonly leadOffPositive: number;
    /** Raw LOFF_STATN bits; not a universal electrode/contact-quality verdict. */
    readonly leadOffNegative: number;
    /** Data bits [7:4] of the GPIO register, represented as the output status nibble. */
    readonly gpio: number;
}
export interface Ads1299Frame<C extends Ads1299Channels = Ads1299Channels> {
    readonly channels: C;
    /** Exact signed24-bit ADC words, in native channel order. No rectification, offset or filter. */
    readonly counts: Int32Array;
    /** Nominal differential volts, only when an explicit reference/gain is supplied. Not measured calibration. */
    readonly nominalVolts: Float64Array | undefined;
    readonly scale: {
        readonly referenceVolts: number;
        readonly gains: readonly Ads1299Gain[];
    } | null;
    readonly status: Ads1299Status;
    /** Exact owned status+sample bytes; unrelated backing-buffer ranges are never retained. */
    readonly raw: Uint8Array;
    /** The SPI frame carries neither a sample counter nor a timestamp. */
    readonly nativeClock: null;
}
export interface Ads1299Decoder<C extends Ads1299Channels = Ads1299Channels> {
    readonly channels: C;
    readonly frameBytes: number;
    readonly scale: Ads1299Frame<C>["scale"];
    /** One already-aligned SPI conversion transaction. No stream resynchronization or daisy-chain inference. */
    decode(bytes: Uint8Array): Ads1299Frame<C>;
    /** Up to256 complete transactions from the same configured ADC. Allocates arrays per batch, not per sample. */
    decodeBatch(transactions: readonly Uint8Array[]): Ads1299DecodedBatch<C>;
}
export interface Ads1299DecodedBatch<C extends Ads1299Channels = Ads1299Channels> {
    readonly channels: C;
    readonly sampleCount: number;
    readonly layout: "sample-major";
    /** counts[sample * channels + channel] is the original signed24-bit word. */
    readonly counts: Int32Array;
    readonly nominalVolts: Float64Array | undefined;
    readonly scale: Ads1299Frame<C>["scale"];
    readonly status: {
        readonly words: Uint32Array;
        readonly leadOffPositive: Uint8Array;
        readonly leadOffNegative: Uint8Array;
        readonly gpio: Uint8Array;
    };
    /** Consecutive unchanged conversion transactions; frameBytes locates each boundary. */
    readonly raw: Uint8Array;
    readonly frameBytes: number;
    readonly nativeClock: null;
    readonly hardwareLossKnown: false;
}
export declare class Ads1299Error extends Error {
    readonly code: "input" | "format" | "capacity";
    constructor(code: "input" | "format" | "capacity");
}
/** Independent TI ADS1299 conversion-frame decoder. Configure once, then decode in a host worker or acquisition loop.
 * Counts always retain signed two's-complement precision. Optional voltage LSB = Vref/(gain*2^23), not Vref/(2^24-1).
 * Does not open SPI/GPIO, read registers, label physiology, infer timing, or repair already transformed SDK values.
 */
export declare function createAds1299Decoder<C extends Ads1299Channels>(config: Ads1299Config<C>): Ads1299Decoder<C>;
