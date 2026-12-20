import { ViatomError } from "../types.js";
import type { ViatomBs1Reading, ViatomBs1Options, ViatomBs1Connection } from "./types.js";
export declare const viatomBs1Gatt: Readonly<{
    service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
    command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
    response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
/** Full native failure retained for explicit queries; generic/server errors remain sanitized. */
export declare class ViatomBs1QueryError extends ViatomError {
    readonly response: ViatomBs1Reading;
    constructor(response: ViatomBs1Reading);
}
export declare function snapshotBs1(input: ViatomBs1Options): ViatomBs1Options;
/** Selected plaintext BS1 source; subscribing causes no writes. Explicit one-shot reads and bounded unsolicited FIFO. */
export declare function createViatomBs1(input: ViatomBs1Options): ViatomBs1Connection;
