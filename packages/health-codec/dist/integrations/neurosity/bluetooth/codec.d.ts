import { type SourceIdentity } from '../../../core/index.js';
import type { SignalBlock } from '../../../processing/processor.js';
export interface NeurosityBluetoothSamples {
    /** Native big-endian uint64 Unix-millisecond words. No lossy Number conversion. */
    readonly timestampsMs: BigUint64Array;
    /** Native uint16 marker words; their meaning is firmware-specific, not inferred label text. */
    readonly markers: Uint16Array;
    readonly channels: readonly {
        readonly name: string;
        readonly values: Float64Array;
    }[];
    /** Explicit format metadata supplied by the selected device; it is not encoded in this packet. */
    readonly sampleRateHz: number;
    readonly sampleCount: number;
}
/** Independent decoder of the documented SDK binary layout: uint64 BE timestamp, uint16 BE marker, N float64 BE channels.
 * Complete payloads only; no remainder dropping, fallback channel count/rate, hidden re-filtering or SDK epoch/marker loss.
 * There is no wire checksum or format identifier. Correct characteristic, framing and model selection remain the transport's responsibility.
 */
export declare function decodeNeurosityBluetooth(input: ArrayBuffer | ArrayBufferView, options: {
    channelNames: readonly string[];
    sampleRateHz: number;
    maxSamples?: number;
}): NeurosityBluetoothSamples;
/** Copy into an owned worker-ready dense block only after checking every native timestamp against the declared rate.
 * Integer-ms timestamp quantization allows 1.01ms tolerance by default. Larger gaps/out-of-order data are rejected, not resampled.
 * Exact native timestamps/markers remain in the original decoded object. Values beyond Number's safe range cannot enter DSP.
 */
export declare function neurosityBluetoothToSignalBlock(samples: NeurosityBluetoothSamples, options: {
    source: SourceIdentity;
    sequence: number;
    unit: string;
    clockId?: string;
    timingToleranceMs?: number;
}): SignalBlock;
