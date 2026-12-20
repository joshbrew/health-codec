import type { LocalCallbacks, LocalConnection } from "../../api/callback.js";
import type { Ads1299Config, Ads1299Channels, Ads1299DecodedBatch } from "./decoder.js";
export type Ads1299Metric = "eeg" | "emg" | "ecg" | "eog";
export interface Ads1299CaptureTiming {
    /** Host-provided capture-clock identity; not an ADC frame field or verified UTC synchronization. */
    readonly clockId: string;
    readonly basis: "host-unix" | "host-monotonic" | "device" | "sample-counter";
    readonly unit: "seconds" | "milliseconds" | "nanoseconds" | "ticks" | "samples";
    /** One original value per transaction. BigInt64 retains nanosecond/tick precision. */
    readonly timestamps: Float64Array | BigInt64Array;
}
/** One canonical producer shape: complete transactions from one configured ADC, plus optional original capture timing. */
export interface Ads1299Capture {
    readonly transactions: readonly Uint8Array[];
    readonly timing?: Ads1299CaptureTiming;
}
export interface Ads1299CapturedBatch<C extends Ads1299Channels = Ads1299Channels> extends Ads1299DecodedBatch<C> {
    /** Separate from nativeClock:null: this timing is supplied by the host capture bridge. */
    readonly capture: Ads1299CaptureTiming | null;
}
export interface Ads1299SourceConnection extends LocalConnection {
    /** Optional host-owned acquisition controls. The factory does not synthesize SPI/GPIO commands. */
    start?(): unknown | Promise<unknown>;
    stop?(): unknown | Promise<unknown>;
}
export interface Ads1299DeviceOptions<C extends Ads1299Channels, Input, Connection extends Ads1299SourceConnection> extends Ads1299Config<C> {
    readonly id?: string;
    /** Host bridge transport, default spi. Does not assert browser-native SPI availability. */
    readonly transport?: string;
    /** Setup owns the raw source. Each push contains a bounded array of complete transactions and optional original capture times.
     * Await push() where the host can honor credit. Errors/overflow close the owned source instead of overwriting samples.
     */
    readonly connect: (input: Input, callbacks: LocalCallbacks<Ads1299Capture>, signal: AbortSignal) => Promise<Connection>;
    readonly maxBufferedReadings?: number;
    readonly maxBufferedBytes?: number;
    /** Maximum whole frames per push, default64, range1..256. Larger input arrays fail before decoding. */
    readonly maxBatchFrames?: number;
}
/** Common single-modality workflow over a host-owned raw ADC transaction source. Physiology follows actual sensor/electrode configuration.
 * Native host methods remain typed on .api.connection(). The ADC does not itself establish EEG/EMG/ECG/EOG, identity or timing.
 */
export declare function ads1299Device<const Metric extends Ads1299Metric, C extends Ads1299Channels, Input, Connection extends Ads1299SourceConnection>(metric: Metric, options: Ads1299DeviceOptions<C, Input, Connection>): import("../../api/callback.js").CallbackDeviceDefinition<Input, Connection, Ads1299CapturedBatch<C>, { [K in Metric]: {
    select: (batch: Ads1299CapturedBatch<C>) => Ads1299CapturedBatch<C>;
    start: (c: Connection) => unknown;
    stop: (c: Connection) => unknown;
}; }>;
