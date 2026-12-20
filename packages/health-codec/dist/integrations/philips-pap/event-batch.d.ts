import type { PhilipsPrs1Chunk } from "./types.js";
import type { PhilipsTimestampedEventProfile, PhilipsEventReading, PhilipsTimestampedEventRecord, PhilipsEventBatch } from "./event-types.js";
/** One authoritative native-record -> HealthEvent projection for F0/F5/F3V6. No value expansion,synthetic codes or duplicate interval events. */
export declare function createPrs1EventBatch<P extends PhilipsTimestampedEventProfile>(profile: P, chunk: PhilipsPrs1Chunk, source: PhilipsEventReading["source"]): {
    add(record: PhilipsTimestampedEventRecord<P>): void;
    finish(sum: number, resolved: boolean, barriers: number[]): PhilipsEventBatch<P>;
};
export declare function prs1EventClockId(chunk: PhilipsPrs1Chunk, source: PhilipsEventReading["source"]): string;
/** One exact100ms conversion/end-relative onset for ASV and ventilator timed breaths. */
export declare function prs1TimedBreath(digital: number, reportRelativeSeconds: number | null): {
    value: {
        kind: "timed-breath";
        durationDigital: number;
        durationGain: 0.1;
        durationSeconds: number;
        durationMilliseconds: number;
    };
    durationSeconds: number;
    onsetSeconds: number | null;
};
