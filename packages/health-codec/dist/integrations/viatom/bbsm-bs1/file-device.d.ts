import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { type SourceIdentity } from "../../../core/index.js";
import type { ViatomBs1DeviceOptions, ViatomBs1Metadata } from "./types.js";
import type { ViatomBs1FileName, ViatomBs1FileOptions, ViatomBs1FileContent, ViatomBs1FileDownload } from "./record-types.js";
export type ViatomBs1FileDeviceOptions = {
    readonly maxBytes?: number;
} & ({
    readonly bytes: Uint8Array;
    readonly fileName: string;
    readonly source: SourceIdentity;
    readonly native?: never;
} | {
    readonly bytes?: never;
    readonly fileName?: never;
    readonly source?: never;
    readonly native: ViatomBs1DeviceOptions & {
        readonly fileName: ViatomBs1FileName;
        readonly download?: Omit<ViatomBs1FileOptions, "signal" | "maxBytes">;
    };
});
export interface ViatomBs1FileAcquisition {
    readonly metadata: ViatomBs1Metadata;
    readonly download: ViatomBs1FileDownload;
    readonly close: {
        readonly forced: boolean;
        readonly linkClosed: boolean;
        readonly nativeAcquisitionStopped: false;
    };
}
export interface ViatomBs1FileConnection {
    readonly closed: boolean;
    readonly data: ViatomBs1FileContent;
    readonly acquisition: ViatomBs1FileAcquisition | null;
    close(): Promise<void>;
}
export interface ViatomBs1FileProfile {
    readonly model: "BBSM BS1";
    readonly sdkModelId: 185;
    readonly fileName: string;
    readonly byteLength: number;
    readonly layout: "sdk139-uninterpreted-content";
    readonly clockBasis: "not-established";
    readonly integrity: "not-established";
}
export interface ViatomBs1FileMapping {
    /** Exactly one finite raw-file event; no stored sensor schema or clock is invented. */ readonly events?: true;
    /** Filename/byte count/source layout and explicit clock/integrity limits. */ readonly profile?: true;
}
interface Reading {
    readonly source: SourceIdentity;
    readonly data: ViatomBs1FileContent;
    readonly acquisition: ViatomBs1FileAcquisition | null;
    readonly done: true;
}
type Keys<S> = {
    [K in keyof S]-?: undefined extends S[K] ? never : K;
}[keyof S];
type Routes<S> = {
    readonly [K in Keys<S>]: PullRoute<ViatomBs1FileConnection, Reading> & {
        select(r: Reading): K extends "events" ? HealthEventBatch<ViatomBs1FileContent> : ViatomBs1FileProfile;
    };
};
/** Saved bytes or one native download. Acknowledged END and clean native close are required before exposure; getters reuse one authoritative file buffer. */
export declare function viatomBs1FileDevice<const S extends ViatomBs1FileMapping>(mapping: S & Record<Exclude<keyof S, keyof ViatomBs1FileMapping>, never>, input: ViatomBs1FileDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomBs1FileConnection, Reading, Routes<S>>;
export {};
