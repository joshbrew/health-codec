import type { ViatomPf10Aw1Options, ViatomPf10Aw1Connection } from "./types.js";
/** Independently reviewed E8FB selection,reusing the canonical immutable service constants. */
export declare const viatomPf10Aw1Gatt: Readonly<{
    service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
    command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
    response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
/** SDK registry IDs,not reported device identity or advertising-name aliases. */
export declare const viatomPf10Aw1Profiles: Readonly<{
    readonly "PF-10AW-1": 123;
    readonly "PF-10BWS": 126;
    readonly "SA10AW-PU": 133;
    readonly "PF10BW-VE": 134;
    readonly "PF10AW-ME": 181;
}>;
export declare function snapshotPf10Aw1(input: ViatomPf10Aw1Options): ViatomPf10Aw1Options;
/** Selected data-access session:INFO-only setup,explicit optional feeds,passive bounded live queue and finite F2/F3/F4 files.
 * No automatic clock sync,config/measurement/reset/factory writes,SDK install,heartbeat or polling timer.
 */
export declare function createViatomPf10Aw1(input: ViatomPf10Aw1Options): ViatomPf10Aw1Connection;
