import type { ViatomS3Options, ViatomS3Connection } from "./types.js";
/** Independently audited model199 E8FB A5 selection;no discovery or fallback. */
export declare const viatomS3Gatt: Readonly<{
    service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
    command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
    response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare const viatomS3Policy: Readonly<{
    readonly profile: "oxy-s3-sdk139-plaintext";
    readonly model: "BBSM S3";
    readonly sdkModelId: 199;
    readonly family: "oxy-s3";
    readonly gatt: Readonly<{
        service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
        command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
        response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
        maxWriteBytes: 20;
        maxNotifyBytes: 65536;
    }>;
}>;
/** Own selected S3 policy over the canonical automatic-feed engine. */
export declare function createViatomS3(input: ViatomS3Options): ViatomS3Connection;
