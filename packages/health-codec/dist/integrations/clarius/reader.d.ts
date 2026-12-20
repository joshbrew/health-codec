import type { ClariusRawKind, ClariusRawInput, ClariusRawOptions, ClariusRawDeviceOptions, ClariusRawRecording } from "./types.js";
/** Internal selected owned-file workflow. The common adapter and direct reader share the same parser/owner. */
export declare function connectClariusRaw<Input, K extends ClariusRawKind, P extends ClariusRawInput>(input: Input, configuration: ClariusRawDeviceOptions<Input, K, P>, signal: AbortSignal): Promise<ClariusRawRecording<K, P>>;
/** Parse one already-decompressed native .raw recording. Custom range sources remain host-owned;
 * use clariusRawDevice's opener/close receipt to own an external file handle. Uint8Array snapshots once;
 * Blob/custom sources read only20-byte header then one frame per demand. No SDK or archive decompressor. */
export declare function openClariusRaw<P extends ClariusRawInput, K extends ClariusRawKind = "native">(input: P, options?: ClariusRawOptions<K>): Promise<ClariusRawRecording<K, P>>;
