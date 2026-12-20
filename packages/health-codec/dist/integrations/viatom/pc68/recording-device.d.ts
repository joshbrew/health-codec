import { type PullRoute } from "../../../api/pull.js";
import { type SourceIdentity } from "../../../core/index.js";
import { type ViatomPc68Recording, type ViatomPc68RecordingProfile, type ViatomPc68RecordingBlock } from "./recording.js";
import type { ViatomPc68DeviceOptions, ViatomPc68FileDownload, ViatomPc68Metadata, ViatomPc68Close, ViatomPc68TransferOptions } from "./types.js";
export type ViatomPc68RecordingDeviceOptions = {
    readonly batchRecords?: number;
    readonly maxBytes?: number;
} & ({
    readonly bytes: Uint8Array;
    readonly source: SourceIdentity;
    readonly native?: never;
    readonly requestedIndex?: number;
} | {
    readonly bytes?: never;
    readonly source?: never;
    readonly native: ViatomPc68DeviceOptions & {
        readonly fileIndex: number;
        readonly download?: Omit<ViatomPc68TransferOptions, "signal">;
    };
});
export interface ViatomPc68RecordingAcquisition {
    readonly metadata: ViatomPc68Metadata;
    readonly download: ViatomPc68FileDownload;
    readonly close: ViatomPc68Close;
}
export interface ViatomPc68RecordingConnection extends ViatomPc68Recording {
    acquisition(): ViatomPc68RecordingAcquisition | null;
}
export interface ViatomPc68StoredSignal {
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
    readonly kind: "profile";
    readonly metadata: ViatomPc68RecordingProfile;
    readonly done: true;
} | {
    readonly kind: "recording";
    readonly metadata: ViatomPc68RecordingProfile;
    readonly block: ViatomPc68RecordingBlock;
    readonly done: boolean;
};
type Data<K> = K extends "profile" ? ViatomPc68RecordingProfile : ViatomPc68StoredSignal;
type Routes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomPc68RecordingConnection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Compact finite pipeline:owned native transfer,exact declared bytes,clean link close,then selected stored SpO2/pulse getters.
 * Manual byte files use the same canonical pair reader. The stored cursor is shared;no inferred cadence or UTC.
 */
export declare function viatomPc68RecordingDevice<const M extends Mapping>(mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>, input: ViatomPc68RecordingDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomPc68RecordingConnection, Reading, Routes<M>>;
export {};
