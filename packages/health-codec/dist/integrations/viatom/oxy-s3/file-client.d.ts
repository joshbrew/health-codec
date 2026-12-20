import { type ViatomOxyFileSetup, type ViatomOxyFileOptions, type ViatomOxyFileMetadata, type ViatomOxyFileConnection } from "../oxy-file.js";
declare const policy: {
    readonly profile: "oxy-s3-files-sdk139-plaintext";
    readonly model: "BBSM S3";
    readonly sdkModelId: 199;
    readonly productFamily: "oxy-s3";
    readonly wires: readonly ["oxy", "oxy2"];
    readonly recordingProfile: () => "oxy-s3-stored-sdk139";
};
export type ViatomS3FileSetup = ViatomOxyFileSetup<typeof policy.profile, typeof policy.model>;
export type ViatomS3FileOptions = ViatomOxyFileOptions<typeof policy.profile, typeof policy.model>;
export interface ViatomS3FileMetadata extends ViatomOxyFileMetadata<typeof policy.profile, typeof policy.model, 199, "oxy-s3", "oxy-s3-stored-sdk139"> {
}
export interface ViatomS3FileConnection extends ViatomOxyFileConnection<ViatomS3FileMetadata> {
}
export declare function snapshotS3File(input: ViatomS3FileOptions): ViatomS3FileOptions;
/** Selected readonly S3 files. Classic INFO14/03..05 or declared host-prepared E1/F1..F4. Await ready;close in finally. No implicit parser/auth/feed/clock writes. */
export declare function createViatomS3File(input: ViatomS3FileOptions): ViatomS3FileConnection;
export {};
