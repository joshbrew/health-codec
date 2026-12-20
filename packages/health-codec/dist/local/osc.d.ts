/** Independent bounded OSC framing. Source integrations own address semantics;no scheduling,dispatch,networking or clock conversion. */
export declare class OscError extends Error {
    readonly code: "input" | "format" | "capacity";
    constructor(code: "input" | "format" | "capacity");
}
export interface OscDecodeOptions {
    readonly maxDatagramBytes?: number;
    /** All containers and messages,including empty/root bundles. Default256,max4096. */
    readonly maxPacketsPerDatagram?: number;
    readonly maxBundleDepth?: number;
}
export interface OscMessage {
    readonly address: string;
    readonly typeTags: string;
    /** Views in a single owned datagram snapshot. Treat as read-only when sharing. */
    readonly raw: Uint8Array;
    readonly argumentPayload: Uint8Array;
    readonly offset: number;
    /** Native outer-to-inner UInt64 words,including immediate1n. No NTP era/UTC/scheduling inference. */
    readonly bundleTimeTags: readonly bigint[];
}
export interface OscDatagram {
    readonly kind: "bundle" | "message";
    readonly raw: Uint8Array;
    readonly messages: readonly OscMessage[];
    readonly packetCount: number;
}
export declare function oscBound(n: number, min: number, max: number): number;
/** Parse bare messages/nested bundles once. Unknown argument tags remain opaque. Only printable ASCII address/tag strings are accepted. */
export declare function decodeOscDatagram(input: Uint8Array, options?: OscDecodeOptions): OscDatagram;
/** Explicit numeric argument decoder for i/f/h/d tags. The tag determines exact integer width;int64 stays bigint. Other tags fail,never guessed/coerced. */
export declare function oscNumbers(message: OscMessage, maxArguments?: number): readonly (number | bigint)[];
/** Fast pure-float profile decoder:one numeric array and finite mask,no intermediate argument-object array. */
export declare function oscFloat32(message: OscMessage, maxSamples?: number): {
    readonly samples: Float32Array;
    readonly finite: Uint8Array;
};
