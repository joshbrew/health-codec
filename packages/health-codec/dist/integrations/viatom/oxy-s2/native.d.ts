import type { ViatomS2Options, ViatomS2Connection } from "./types.js";
/** Independently traced doah.doae E8FB policy;classic14839/other editions are not auto-selected. */
export declare const viatomS2Gatt: Readonly<{
    service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
    command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
    response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare const viatomS2Policy: Readonly<{
    readonly profile: "oxy-s2-sdk139-plaintext";
    readonly model: "BBSM S2";
    readonly sdkModelId: 65;
    readonly family: "oxy-s2";
    readonly gatt: Readonly<{
        service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
        command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
        response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
        maxWriteBytes: 20;
        maxNotifyBytes: 65536;
    }>;
}>;
/** Selected E1 identity,explicit four-feed mask and bounded passive data over one canonical automatic engine. */
export declare function createViatomS2(input: ViatomS2Options): ViatomS2Connection;
