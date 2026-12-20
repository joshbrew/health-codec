import type { ViatomFamily } from "../types.js";
import { type ViatomOxyFileSetup, type ViatomOxyFileOptions, type ViatomOxyFileMetadata, type ViatomOxyFileConnection } from "../oxy-file.js";
declare const policy: {
    readonly profile: "oxy-s2-files-sdk139-plaintext";
    readonly model: "BBSM S2";
    readonly sdkModelId: 65;
    readonly productFamily: "oxy-s2";
    readonly wires: readonly ["oxy", "oxy2"];
    readonly recordingProfile: (wire: "oxy" | "oxy2") => "oxy-s2-classic40-stored-sdk139" | "oxy-s2-sleep-stored-sdk139";
};
export type ViatomS2FileSetup<W extends ViatomFamily = ViatomFamily> = ViatomOxyFileSetup<typeof policy.profile, typeof policy.model, W>;
export type ViatomS2FileOptions<W extends ViatomFamily = ViatomFamily> = ViatomOxyFileOptions<typeof policy.profile, typeof policy.model, W>;
export interface ViatomS2FileMetadata<W extends ViatomFamily = ViatomFamily> extends ViatomOxyFileMetadata<typeof policy.profile, "BBSM S2", 65, "oxy-s2", W extends "oxy" ? "oxy-s2-classic40-stored-sdk139" : "oxy-s2-sleep-stored-sdk139", W> {
}
export interface ViatomS2FileConnection<W extends ViatomFamily = ViatomFamily> extends ViatomOxyFileConnection<ViatomS2FileMetadata<W>, W> {
}
export declare function snapshotS2File(input: ViatomS2FileOptions): ViatomS2FileOptions;
/** Selected S2 readonly files. Classic JSON INFO14/03..05 or independently host-prepared binary E1/F1..F4.
 * Classic stored bodies use Oxy40;modern bodies use the shared sleep format. No implicit format/auth/feed selection. */
export declare function createViatomS2File<const W extends ViatomFamily>(input: ViatomS2FileOptions<W>): ViatomS2FileConnection<W>;
export {};
