import { type ViatomInfo } from "./types.js";
/** Optional OxyII stable INFO snapshot. Native calendar, negotiated packet length and reserved/extension bytes are volatile, not identity pins. */
export declare function snapshotViatomBinaryIdentity(input: Uint8Array | undefined, family: string): Uint8Array | undefined;
/** One canonical stable binary check for setup, prepared readback and INFO refresh. Source model IDs are never inferred. */
export declare function pinViatomBinaryInfo(info: ViatomInfo, payload: Uint8Array | undefined): void;
