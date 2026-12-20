import { type PullRoute } from "../../../api/pull.js";
import type { SourceIdentity } from "../../../core/index.js";
import { type ViatomFileAcquisitionInput, type ViatomNativeFileAcquisition } from "../file-acquisition.js";
import { type ViatomPf10Aw1RecordingOptions, type ViatomPf10Aw1Recording, type ViatomPf10Aw1RecordingProfile, type ViatomPf10Aw1RecordingBlock } from "./recording.js";
import type { ViatomPf10Aw1DeviceOptions, ViatomPf10Aw1Metadata } from "./types.js";
type Native = Omit<ViatomPf10Aw1DeviceOptions, "source">;
export type ViatomPf10Aw1RecordingDeviceOptions = ViatomPf10Aw1RecordingOptions & ViatomFileAcquisitionInput<Native, "pf10aw1"> & {
    readonly batchRecords?: number;
};
export type ViatomPf10Aw1RecordingAcquisition = ViatomNativeFileAcquisition<ViatomPf10Aw1Metadata, "pf10aw1">;
export interface ViatomPf10Aw1RecordingConnection extends ViatomPf10Aw1Recording {
    acquisition(): ViatomPf10Aw1RecordingAcquisition | null;
}
export interface ViatomPf10Aw1StoredSignal {
    readonly values: Uint8Array;
    readonly unit: "%" | "bpm";
    readonly startIndex: number;
    readonly clockBasis: "record-index";
    readonly cadence: "not-established";
    readonly validity: "not-specified";
}
type Mapping = {
    readonly oxygenSaturation?: true;
    readonly heartRate?: true;
    readonly profile?: true;
};
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading = {
    readonly source: SourceIdentity;
} & ({
    readonly kind: "profile";
    readonly metadata: ViatomPf10Aw1RecordingProfile;
    readonly done: true;
} | {
    readonly kind: "recording";
    readonly metadata: ViatomPf10Aw1RecordingProfile;
    readonly block: ViatomPf10Aw1RecordingBlock;
    readonly done: boolean;
});
type Routes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomPf10Aw1RecordingConnection, Reading> & {
        select(r: Reading): K extends "profile" ? ViatomPf10Aw1RecordingProfile | undefined : ViatomPf10Aw1StoredSignal | undefined;
    };
};
/** Provided bytes or one owned native known-name F2/F3/F4 acquisition,then the same finite typed pair reader.
 * Native END and clean link close precede exposing data. HR/SpO2 share one finite correlated cursor.
 */
export declare function viatomPf10Aw1RecordingDevice<const M extends Mapping>(mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>, input: ViatomPf10Aw1RecordingDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomPf10Aw1RecordingConnection, Reading, Routes<M>>;
export {};
