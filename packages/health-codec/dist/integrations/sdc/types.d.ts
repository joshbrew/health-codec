import type { XmlNode, XmlReadOptions } from "../../files/xml.js";
import type { SdcMessageMap, SdcMessageName, SdcTypeMap } from "./model.js";
export * from "./model.js";
export declare class SdcError extends Error {
    readonly code: "input" | "schema" | "bounds" | "unsupported" | "aborted" | "closed" | "busy" | "timeout" | "backend" | "backend-missing" | "backend-version" | "overflow" | "disconnected" | "io";
    constructor(code: "input" | "schema" | "bounds" | "unsupported" | "aborted" | "closed" | "busy" | "timeout" | "backend" | "backend-missing" | "backend-version" | "overflow" | "disconnected" | "io");
}
export interface SdcDecodeOptions {
    /** Entire document ceiling; default 8 MiB, max 16 MiB. */ readonly maxBytes?: number;
    /** Default 100000, max 500000. */ readonly maxNodes?: number;
    /** List ceiling, including waveform decimal samples; default 65536,max 262144. */ readonly maxListItems?: number;
    readonly maxDepth?: XmlReadOptions["maxDepth"];
    readonly signal?: AbortSignal;
    /** Default rejects ext:MustUnderstand=true. Enable only to archive opaque data; this does not implement the extension's semantics. */ readonly preserveRequiredExtensions?: boolean;
}
/** Unsigned native values remain lexical strings; helper sdcUnsigned converts explicitly. SequenceId uses simple string comparison. */
export interface SdcVersionGroup {
    readonly sequenceId: string;
    readonly instanceId: bigint | null;
    readonly mdibVersion: bigint;
}
export type SdcDecoded<N extends SdcMessageName = SdcMessageName> = N extends SdcMessageName ? {
    readonly name: N;
    readonly message: SdcMessageMap[N];
    /** Exact owned UTF-8 SOAP/message bytes supplied to the decoder,not reserialized XML. */ readonly raw: Uint8Array;
    readonly version: SdcVersionGroup | null;
    /** Explicitly opaque mandatory extensions,only present when preservation was requested. */ readonly requiredExtensions: readonly XmlNode[];
} : never;
export interface SdcElement<T extends keyof SdcTypeMap> {
    readonly value: SdcTypeMap[T];
    readonly raw: Uint8Array;
    readonly requiredExtensions: readonly XmlNode[];
}
export type SdcContinuity = "baseline" | "forward" | "same-version" | "stale" | "needs-snapshot";
export interface SdcObservation {
    readonly status: SdcContinuity;
    readonly previous: SdcVersionGroup | null;
    readonly current: SdcVersionGroup | null;
    readonly baselineRequired: boolean;
}
export interface SdcReadRequest {
    readonly signal?: AbortSignal;
}
export interface SdcTakeRequest extends SdcReadRequest {
    /** 0 drains available;positive waits up to 30000 ms. */ readonly waitMs?: number;
    /** Default16,max64. */ readonly maxReports?: number;
}
export interface SdcReport {
    readonly decoded: SdcDecoded;
    readonly continuity: SdcObservation;
}
export interface SdcConnection {
    readonly closed: boolean;
    /** A new GetMdib snapshot establishes a fresh baseline. It does not consume pending reports or infer their acquisition order. */ snapshot(request?: SdcReadRequest): Promise<SdcDecoded<"GetMdibResponse">>;
    /** Native GetMdState; requested descriptor handles,not patient identity. Contexts use the separate context service. */ getMdState(handles?: readonly string[], request?: SdcReadRequest): Promise<SdcDecoded<"GetMdStateResponse">>;
    getMdDescription(handles?: readonly string[], request?: SdcReadRequest): Promise<SdcDecoded<"GetMdDescriptionResponse">>;
    /** Explicit read-only contexts query; may contain identifying information. */ getContextStates(handles?: readonly string[], request?: SdcReadRequest): Promise<SdcDecoded<"GetContextStatesResponse">>;
    /** Bounded notification queue; equal MDIB versions can contain different report kinds and are all retained. Overflow ends the connection. */ take(request?: SdcTakeRequest): Promise<readonly SdcReport[]>;
    close(): Promise<void>;
}
