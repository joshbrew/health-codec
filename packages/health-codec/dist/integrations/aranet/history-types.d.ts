import type { AranetModel, AranetQuantity } from './types.js';
import type { SourceIdentity } from '../../core/index.js';
/** Only parameters with established model/decoding contracts;no guessed pulse or dose channel. */
export type AranetHistoryParameter<M extends AranetModel = AranetModel> = M extends 'aranet4' ? 'temperature' | 'humidity' | 'pressure' | 'co2' : M extends 'aranet2' ? 'temperature' | 'humidity2' : M extends 'radiation' ? 'doseRate' | 'doseTotal' : M extends 'radon-plus' ? 'temperature' | 'humidity2' | 'pressure' | 'radon' : 'pressure' | 'radon';
export interface AranetHistoryBigQuantity {
    readonly raw: bigint;
    readonly value: bigint | null;
    readonly valid: boolean;
    readonly unit: 'nSv';
}
export type AranetHistoryValue<P extends AranetHistoryParameter> = P extends 'doseTotal' ? AranetHistoryBigQuantity : AranetQuantity<P extends 'temperature' ? 'degC' : P extends 'humidity' | 'humidity2' ? '%' : P extends 'pressure' ? 'hPa' : P extends 'co2' ? 'ppm' : P extends 'doseRate' ? 'nSv/h' : 'Bq/m3'>;
export interface AranetHistoryHeader {
    readonly parameterCode: number;
    readonly intervalSeconds: number;
    readonly totalReadings: number;
    readonly ageSeconds: number;
    /** One-based ring/log index from the wire;not a Unix timestamp or monotonic sample sequence across downloads. */
    readonly startIndex: number;
    readonly count: number;
}
export interface AranetHistoryFrame<P extends AranetHistoryParameter = AranetHistoryParameter> {
    readonly protocol: 'v2';
    readonly parameter: P;
    readonly header: AranetHistoryHeader;
    readonly values: readonly AranetHistoryValue<P>[];
    /** Whole original value,including unknown trailing/padding bytes. Dose-rate stride padding is retained here. */
    readonly raw: Uint8Array;
    readonly trailingBytes: Uint8Array;
}
export interface AranetHistoryPage<P extends AranetHistoryParameter = AranetHistoryParameter> {
    readonly source: Readonly<SourceIdentity>;
    readonly receivedTimeMs: number;
    readonly parameter: P;
    /** Selected requested slice. frame retains the full native packet,including records beyond endIndex. */
    readonly values: readonly AranetHistoryValue<P>[];
    readonly startIndex: number;
    readonly count: number;
    readonly done: boolean;
    readonly frame: AranetHistoryFrame<P>;
}
export interface AranetHistoryOptions {
    readonly startIndex?: number;
    readonly endIndex?: number;
    /** Default4096,maximum65535. Full history is not implicitly allocated or silently truncated. */
    readonly maxRecords?: number;
    /** All native page reads count,including empty/stale responses. Default256,maximum10000. */
    readonly maxPages?: number;
    readonly maxBytes?: number;
    /** Consecutive empty/stale packets,default20,maximum100;waiting occurs only during active demand. */
    readonly maxEmptyPages?: number;
    readonly idlePollMs?: number;
    /** Elapsed transfer budget checked on demand,default15000ms,maximum120000. No deadline timer runs while yielded. */
    readonly timeoutMs?: number;
    readonly signal?: AbortSignal;
}
