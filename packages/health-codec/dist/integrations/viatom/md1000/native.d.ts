import type { ViatomMd1000Options, ViatomMd1000Connection } from "./types.js";
/** SDK12 doab.doem manager:5501 is one duplex write/notify characteristic. No fallback to the separate SDK50 GATT route. */
export declare const viatomMd1000Gatt: Readonly<{
    service: "00005500-d102-11e1-9b23-00025b00a5a5";
    command: "00005501-d102-11e1-9b23-00025b00a5a5";
    response: "00005501-d102-11e1-9b23-00025b00a5a5";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare const md1000SessionProfile: Readonly<{
    readonly profile: "md1000af4-sdk139";
    readonly model: "MD1000AF4";
    readonly sdkModelId: 12;
    readonly deviceId: "viatom:md1000af4";
    readonly gatt: Readonly<{
        service: "00005500-d102-11e1-9b23-00025b00a5a5";
        command: "00005501-d102-11e1-9b23-00025b00a5a5";
        response: "00005501-d102-11e1-9b23-00025b00a5a5";
        maxWriteBytes: 20;
        maxNotifyBytes: 65536;
    }>;
}>;
/** Passive by default;startup:'realtime' deliberately sends the source enable after SDK delay. One shared bounded engine for SDK12 and50;device policy remains separate. */
export declare function createViatomMd1000(input: ViatomMd1000Options): ViatomMd1000Connection;
