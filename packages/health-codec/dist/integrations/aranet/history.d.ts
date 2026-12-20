import { type AranetModel } from './types.js';
import type { AranetHistoryParameter, AranetHistoryFrame, AranetHistoryOptions, AranetHistoryPage } from './history-types.js';
import type { SourceIdentity } from '../../core/index.js';
declare const definitions: {
    readonly temperature: {
        readonly code: 1;
        readonly width: 2;
    };
    readonly humidity: {
        readonly code: 2;
        readonly width: 1;
    };
    readonly pressure: {
        readonly code: 3;
        readonly width: 2;
    };
    readonly co2: {
        readonly code: 4;
        readonly width: 2;
    };
    readonly humidity2: {
        readonly code: 5;
        readonly width: 2;
    };
    readonly doseRate: {
        readonly code: 8;
        readonly width: 3;
    };
    readonly doseTotal: {
        readonly code: 9;
        readonly width: 8;
    };
    readonly radon: {
        readonly code: 10;
        readonly width: 4;
    };
};
export declare const aranetHistoryParameters: Readonly<typeof definitions>;
export declare function aranetHistoryParameter<M extends AranetModel>(model: M, parameter: AranetHistoryParameter<M>): void;
/** v2 read-based transfer command:0x61,parameter,u16LE one-based start. No setting/calibration write. */
export declare function aranetHistoryCommand(parameter: AranetHistoryParameter, startIndex?: number): Uint8Array;
/** Strict bounded v2 header/count/stride decoder. Trailing bytes remain raw;only declared values are interpreted.
 * Dose-rate history words use10nSv/h units plus a padding byte;current GATT/advertisement rate formats differ.
 */
export declare function decodeAranetHistory<P extends AranetHistoryParameter>(parameter: P, input: Uint8Array): AranetHistoryFrame<P>;
export interface AranetHistorySession {
    readonly model: AranetModel;
    readonly source: Readonly<SourceIdentity>;
    readonly signal: AbortSignal;
    acquire(): void;
    release(): void;
    check(): void;
    clock(): number;
    write(command: Uint8Array): Promise<void>;
    read(): Promise<Uint8Array>;
    close(): unknown;
}
/** Holds one transaction lease across yields;one native page per consumer demand,no prefetch/history accumulation.
 * Protocol-relative index/age/interval are preserved;no fabricated atomic snapshot or UTC timestamps.
 */
export declare function streamAranetHistory<P extends AranetHistoryParameter>(session: AranetHistorySession, parameter: P, input?: AranetHistoryOptions): AsyncGenerator<AranetHistoryPage<P>>;
export {};
