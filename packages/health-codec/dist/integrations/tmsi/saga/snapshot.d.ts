import type { TmsiSagaDescriptor, TmsiSagaMetadata, TmsiSagaChunk, TmsiSagaReading } from "./types.js";
import type { TmsiSagaStructures } from "./abi-types.js";
import { type TmsiSdkLimits } from "../sdk/types.js";
/** Strict snapshot of the exact named SAGA packed declaration. */
export declare function snapshotTmsiSagaStructure<K extends keyof TmsiSagaStructures>(input: unknown, name: K): TmsiSagaStructures[K];
export declare function validateTmsiSagaDescriptor(input: TmsiSagaDescriptor): TmsiSagaDescriptor;
export declare function sagaMetadata(input: TmsiSagaMetadata, expected?: TmsiSagaMetadata["source"]): TmsiSagaMetadata;
/** Validate/copy a raw C frame without allocating deinterleaved rows. */
export declare function snapshotTmsiSagaNativeChunk(input: TmsiSagaChunk, metadata: TmsiSagaMetadata, limits?: TmsiSdkLimits, previousSequence?: number): TmsiSagaChunk;
export declare function snapshotTmsiSagaChunk(input: TmsiSagaChunk, metadata: TmsiSagaMetadata, limits?: TmsiSdkLimits, previousSequence?: number): TmsiSagaReading;
export declare function sagaText(bytes: Uint8Array): string | null;
