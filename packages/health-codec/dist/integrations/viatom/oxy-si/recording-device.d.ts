import { type ViatomFamily } from "../types.js";
import { type ViatomFileAcquisitionInput } from "../file-acquisition.js";
import { type ViatomOxyClassicRecordPolicy, type ViatomOxyClassicMapping } from "../oxy-classic-device.js";
import { type ViatomSiModel } from "./types.js";
import { type ViatomSiFileSetup, type ViatomSiFileMetadata } from "./file-client.js";
export type ViatomSiRecordingDeviceOptions<M extends ViatomSiModel = ViatomSiModel> = ViatomOxyClassicRecordPolicy<"oxy-si-classic40-stored-sdk139"> & ViatomFileAcquisitionInput<ViatomSiFileSetup<NoInfer<M>>, ViatomFamily> & {
    readonly model: M;
};
/** Si file-only classic Oxy40 finite getters. Explicit selected model plus JSON INFO14 file identity;no box-INFO/A5 fallback. */
export declare function viatomSiRecordingDevice<const M extends ViatomOxyClassicMapping, const N extends ViatomSiModel>(mapping: M & Record<Exclude<keyof M, keyof ViatomOxyClassicMapping>, never>, input: ViatomSiRecordingDeviceOptions<N>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, import("../oxy-classic-device.js").ViatomOxyClassicStoredConnection<"oxy-si-classic40-stored-sdk139", N, Readonly<{
    readonly "Si PO6": 120;
    readonly "Si PO2": 130;
    readonly "Si PO4": 174;
}>[N], ViatomSiFileMetadata<N>>, import("../oxy-classic-device.js").ViatomOxyClassicStoredReading<"oxy-si-classic40-stored-sdk139", N, Readonly<{
    readonly "Si PO6": 120;
    readonly "Si PO2": 130;
    readonly "Si PO4": 174;
}>[N]>, { readonly [K in (M & Record<Exclude<keyof M, keyof ViatomOxyClassicMapping>, never> extends infer T ? { [K in keyof T]-?: undefined extends T[K] ? never : K; } : never)[keyof M | Exclude<keyof M, keyof ViatomOxyClassicMapping>]]: import("../../../api/pull.js").PullRoute<import("../oxy-classic-device.js").ViatomOxyClassicStoredConnection<"oxy-si-classic40-stored-sdk139", N, Readonly<{
    readonly "Si PO6": 120;
    readonly "Si PO2": 130;
    readonly "Si PO4": 174;
}>[N], ViatomSiFileMetadata<N>>, import("../oxy-classic-device.js").ViatomOxyClassicStoredReading<"oxy-si-classic40-stored-sdk139", N, Readonly<{
    readonly "Si PO6": 120;
    readonly "Si PO2": 130;
    readonly "Si PO4": 174;
}>[N]>> & {
    select(r: import("../oxy-classic-device.js").ViatomOxyClassicStoredReading<"oxy-si-classic40-stored-sdk139", N, Readonly<{
        readonly "Si PO6": 120;
        readonly "Si PO2": 130;
        readonly "Si PO4": 174;
    }>[N]>): (K extends "profile" ? import("../oxy-classic-device.js").ViatomOxyClassicStoredMetadata<"oxy-si-classic40-stored-sdk139", N, Readonly<{
        readonly "Si PO6": 120;
        readonly "Si PO2": 130;
        readonly "Si PO4": 174;
    }>[N]> : K extends "activity" ? import("../types.js").ViatomRecordBlock : {
        readonly values: K extends "heartRate" ? Uint16Array<ArrayBufferLike> : Uint8Array<ArrayBufferLike>;
        readonly invalid: Uint8Array;
        readonly unit: "%" | "bpm";
        readonly sampleIndices: Uint32Array;
        readonly clockBasis: "sample-index";
    }) | undefined;
}; }>;
