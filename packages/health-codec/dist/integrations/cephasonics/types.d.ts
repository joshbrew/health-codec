/** Selected SUPRA-observed Cephasonics CHCAP packing, not a complete CuSDK/US-Server protocol. */
export declare class CephasonicsCodecError extends Error {
    readonly code: "input" | "format" | "capacity";
    constructor(code: "input" | "format" | "capacity");
}
export interface CephasonicsChcap12Options {
    /** Number of beams in this one platform payload. No frame/platform headers are parsed. */ readonly beams: number;
    /** Samples per beam/channel. Exactly64 channels are present in the selected packing. */ readonly samples: number;
    /** Caller-owned decoded output, exactly beams×64×samples values. May be reused after consuming a frame.
     * Previous returned frames that use this array observe future writes. No implicit output cache/pool exists.
     * Input/output overlap is safe:raw bytes are snapshotted before decoding. Shared memory is rejected. */
    readonly output?: Int16Array;
    /** Default4194304,max67108864 decoded values. Checked with bigint arithmetic before allocation. */ readonly maxValues?: number;
    /** Default64MiB,max256MiB:owned raw bytes plus the full backing buffer of decoded output. */ readonly maxRetainedBytes?: number;
}
export interface CephasonicsChcap12Frame {
    /** Explicit source-derived layout, never inferred from payload length/device branding. */ readonly format: "supra-cephasonics-chcap64-packed12";
    readonly beams: number;
    readonly channels: 64;
    /** Samples per channel per beam. */ readonly samplesPerChannel: number;
    /** Beam-major,physical-channel-major,sample-fast. No receive-element/probe mapping is inferred. */
    readonly shape: readonly [number, 64, number];
    readonly order: "beam-channel-sample";
    readonly unit: "native-adc-counts";
    /** Sign-extended two's-complement12-bit counts [-2048,2047];no scaling/filtering. */ readonly samples: Int16Array;
    /** Owned exact packed payload snapshot,independent of the supplied source view. */ readonly raw: Uint8Array;
    /** Raw snapshot bytes+full decoded backing buffer. Not an exact JS engine heap measurement. */ readonly retainedBytes: number;
    /** True only when the caller supplied output;its reuse intentionally affects earlier views. */ readonly reusedOutput: boolean;
}
