import type { ManusSdkTypes, ManusStructName, ManusFingerPowers } from "./types.js";
export declare class ManusDataError extends Error {
    readonly code: "input" | "format" | "capacity";
    constructor(code: "input" | "format" | "capacity");
}
/** Bounds for one named-field DTO. This is not an SDK socket/ABI decoder or a background acquisition job. */
export interface ManusDecodeOptions {
    /** Default4MiB,max16MiB. Input bytes/text and logical retained payload are bounded independently. */ readonly maxBytes?: number;
    /** Default100000,max1000000;includes unknown metadata and inactive native padding. */ readonly maxValues?: number;
    /** Default32,max64. */ readonly maxDepth?: number;
}
export interface ManusStructRecord<K extends ManusStructName> {
    readonly type: K;
    /** Native names and units. Counted arrays are active prefixes;uint64 fields are bigint. */ readonly data: ManusSdkTypes[K];
    /** Owned copy of the input tree,including unknown fields and unused native array slots.
     * Byte input also retains owned bytes and exact UTF-8 text. Mutable typed arrays are copied,not frozen.
     */
    readonly raw: {
        readonly value: unknown;
        readonly text?: string;
        readonly bytes?: Uint8Array;
    };
}
/** Decode a caller-provided SDK named-field snapshot or its lossless JSON representation.
 * No discovery,SDK initialization,network,license acquisition or haptic write occurs.
 * Do not reinterpret binary SDK memory as JSON or fabricate Unix timestamps from native time.
 */
export declare function decodeManusStruct<K extends ManusStructName>(type: K, input: unknown, options?: ManusDecodeOptions): ManusStructRecord<K>;
/** Internal bounded own-data snapshot shared by the SDK and native-envelope readers. */
export declare function snapshotManusInput(input: unknown, options?: ManusDecodeOptions): Readonly<{
    value: unknown;
    logicalBytes: number;
    text?: string | undefined;
    bytes?: Uint8Array<ArrayBufferLike> | undefined;
}>;
/** Internal projection of a bounded,owned snapshot;does not copy the input a second time. */
export declare function projectManusStruct<K extends ManusStructName>(type: K, raw: unknown): ManusSdkTypes[K];
/** Pure five-finger power validation in SDK order:thumb,index,middle,ring,pinky.
 * Range0..1,zero stops that finger. Does not send commands,hold a lease or set a native duration.
 */
export declare function manusFingerPowers(input: unknown): ManusFingerPowers;
