import type { ViatomPc68Options, ViatomPc68Connection, ViatomPc68TransferOptions } from "./types.js";
export declare const viatomPc68Gatt: Readonly<{
    service: "0000ffb0-0000-1000-8000-00805f9b34fb";
    command: "0000ffb2-0000-1000-8000-00805f9b34fb";
    response: "0000ffb2-0000-1000-8000-00805f9b34fb";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare function snapshotPc68(input: ViatomPc68Options): ViatomPc68Options;
export declare function pc68TransferPolicy(o?: ViatomPc68TransferOptions): {
    signal?: AbortSignal;
    maxBytes: number;
    maxWireBytes: number;
    maxFrames: number;
    timeoutMs: number;
};
/** Pinned selected live/query/history route over shared command/GATT ownership. No SDK auto clock sync or delete/config write. */
export declare function createViatomPc68(input: ViatomPc68Options): ViatomPc68Connection;
