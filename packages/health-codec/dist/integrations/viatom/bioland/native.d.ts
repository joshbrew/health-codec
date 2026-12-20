import type { ViatomBiolandOptions, ViatomBiolandConnection } from "./types.js";
/** Exact SDK1.3.9 manager route. README1003 conflicts and is not selected,probed or inferred. */
export declare const viatomBiolandGatt: Readonly<{
    service: "00001000-0000-1000-8000-00805f9b34fb";
    command: "00001001-0000-1000-8000-00805f9b34fb";
    response: "00001002-0000-1000-8000-00805f9b34fb";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare function snapshotBioland(input: ViatomBiolandOptions): ViatomBiolandOptions;
/** Selected passive-first Bioland82 client. Explicit clock-bearing queries,one bounded FIFO/shared lifetime,no ambient clock or polling. */
export declare function createViatomBioland(input: ViatomBiolandOptions): ViatomBiolandConnection;
