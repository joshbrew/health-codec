import {
  createOxyFile,
  snapshotOxyFile,
  type ViatomOxyFileSetup,
  type ViatomOxyFileOptions,
  type ViatomOxyFileMetadata,
  type ViatomOxyFileConnection,
} from "../oxy-file.js";
const policy = {
  profile: "oxy-s3-files-sdk139-plaintext",
  model: "BBSM S3",
  sdkModelId: 199,
  productFamily: "oxy-s3",
  wires: ["oxy", "oxy2"],
  recordingProfile: () => "oxy-s3-stored-sdk139" as const,
} as const;
export type ViatomS3FileSetup = ViatomOxyFileSetup<
  typeof policy.profile,
  typeof policy.model
>;
export type ViatomS3FileOptions = ViatomOxyFileOptions<
  typeof policy.profile,
  typeof policy.model
>;
export interface ViatomS3FileMetadata extends ViatomOxyFileMetadata<
  typeof policy.profile,
  typeof policy.model,
  199,
  "oxy-s3",
  "oxy-s3-stored-sdk139"
> {}
export interface ViatomS3FileConnection extends ViatomOxyFileConnection<ViatomS3FileMetadata> {}
export function snapshotS3File(
  input: ViatomS3FileOptions,
): ViatomS3FileOptions {
  return snapshotOxyFile(input, policy);
}
/** Selected readonly S3 files. Classic INFO14/03..05 or declared host-prepared E1/F1..F4. Await ready;close in finally. No implicit parser/auth/feed/clock writes. */
export function createViatomS3File(
  input: ViatomS3FileOptions,
): ViatomS3FileConnection {
  return createOxyFile(input, policy);
}
