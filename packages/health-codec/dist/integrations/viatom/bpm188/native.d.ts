import type { ViatomBpm188Options, ViatomBpm188Connection, ViatomBpm188HistoryOptions } from "./types.js";
export declare const viatomBpm188Gatt: Readonly<{
    service: "000018f0-0000-1000-8000-00805f9b34fb";
    command: "00002af1-0000-1000-8000-00805f9b34fb";
    response: "00002af0-0000-1000-8000-00805f9b34fb";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare function snapshotBpm188(input: ViatomBpm188Options): ViatomBpm188Options;
export declare function bpm188HistoryPolicy(o?: ViatomBpm188HistoryOptions): {
    signal?: AbortSignal;
    maxRecords: number;
    maxBytes: number;
    timeoutMs: number;
};
/** INFO-only setup;read-only state/history queries plus passive live events on the shared owned lifecycle.
 * History is one exclusive transaction completed only by record-shaped B3 markers for BOTH native banks0/1.
 */
export declare function createViatomBpm188(input: ViatomBpm188Options): ViatomBpm188Connection;
