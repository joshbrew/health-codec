import type { ViatomFamily } from "../types.js";
import {
  createOxyFile,
  snapshotOxyFile,
  type ViatomOxyFileSetup,
  type ViatomOxyFileOptions,
  type ViatomOxyFileMetadata,
  type ViatomOxyFileConnection,
} from "../oxy-file.js";
const policy = {
  profile: "oxy-s2-files-sdk139-plaintext",
  model: "BBSM S2",
  sdkModelId: 65,
  productFamily: "oxy-s2",
  wires: ["oxy", "oxy2"],
  recordingProfile: (wire: "oxy" | "oxy2") =>
    wire === "oxy"
      ? ("oxy-s2-classic40-stored-sdk139" as const)
      : ("oxy-s2-sleep-stored-sdk139" as const),
} as const;
export type ViatomS2FileSetup<W extends ViatomFamily = ViatomFamily> =
  ViatomOxyFileSetup<typeof policy.profile, typeof policy.model, W>;
export type ViatomS2FileOptions<W extends ViatomFamily = ViatomFamily> =
  ViatomOxyFileOptions<typeof policy.profile, typeof policy.model, W>;
export interface ViatomS2FileMetadata<
  W extends ViatomFamily = ViatomFamily,
> extends ViatomOxyFileMetadata<
  typeof policy.profile,
  "BBSM S2",
  65,
  "oxy-s2",
  W extends "oxy"
    ? "oxy-s2-classic40-stored-sdk139"
    : "oxy-s2-sleep-stored-sdk139",
  W
> {}
export interface ViatomS2FileConnection<
  W extends ViatomFamily = ViatomFamily,
> extends ViatomOxyFileConnection<ViatomS2FileMetadata<W>, W> {}
export function snapshotS2File(
  input: ViatomS2FileOptions,
): ViatomS2FileOptions {
  return snapshotOxyFile(input, policy);
}
/** Selected S2 readonly files. Classic JSON INFO14/03..05 or independently host-prepared binary E1/F1..F4.
 * Classic stored bodies use Oxy40;modern bodies use the shared sleep format. No implicit format/auth/feed selection. */
export function createViatomS2File<const W extends ViatomFamily>(
  input: ViatomS2FileOptions<W>,
): ViatomS2FileConnection<W> {
  return createOxyFile<
    typeof policy.profile,
    "BBSM S2",
    65,
    "oxy-s2",
    ReturnType<typeof policy.recordingProfile>,
    W
  >(input, policy) as unknown as ViatomS2FileConnection<W>;
}
