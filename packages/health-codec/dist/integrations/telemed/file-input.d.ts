import { type BinaryFileSource } from "../../files/binary.js";
/** Shared TELEMED owned range contract;zero-byte native frames do not touch the source. */
export declare function telemedRange(source: BinaryFileSource, size: number, offset: number, count: number, signal: AbortSignal): Promise<Uint8Array<ArrayBufferLike>>;
export declare const telemedLittleEndian: boolean;
