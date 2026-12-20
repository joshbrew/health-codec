import type { TmsiApexStructures } from "./abi-types.js";
import type { TmsiApexMetadata, TmsiApexDescriptor, TmsiApexChunk, TmsiApexReading } from "./types.js";
import { type TmsiSdkLimits } from "../sdk/types.js";
export declare function snapshotTmsiApexStructure<K extends keyof TmsiApexStructures>(value: unknown, name: K): TmsiApexStructures[K];
export declare function validateTmsiApexDescriptor(input: TmsiApexDescriptor): TmsiApexDescriptor;
export declare function apexMetadata(input: TmsiApexMetadata, expected?: TmsiApexMetadata["source"]): TmsiApexMetadata;
export declare function snapshotTmsiApexNativeChunk(input: TmsiApexChunk, metadata: TmsiApexMetadata, limits?: TmsiSdkLimits, previous?: number): TmsiApexChunk;
export declare function snapshotTmsiApexChunk(input: TmsiApexChunk, metadata: TmsiApexMetadata, limits?: TmsiSdkLimits, previous?: number): TmsiApexReading;
