import { type SignalBlock } from '../../processing/block.js';
import type { DeviceReading } from './client.js';
export interface DeviceSignalTiming {
    /** Explicit per-signal sequence, configured actual rate, and caller-verified start time/clock domain. */
    sequence: number;
    sampleRateHz: number;
    startTimeMs: number;
    clockId: string;
    channels: readonly {
        key: string;
        unit?: string;
        scale?: number;
        offset?: number;
    }[];
}
/** Selected uniformly sampled group only. Receipt time and a nominal rate are not clock synchronization. */
export declare function deviceReadingToSignalBlock(reading: DeviceReading, timing: DeviceSignalTiming): SignalBlock;
