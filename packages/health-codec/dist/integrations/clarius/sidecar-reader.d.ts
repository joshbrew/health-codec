import type { ClariusSidecarOptions, ClariusSidecarKind, ClariusSidecarInput, ClariusSidecarDeviceOptions, ClariusSidecarRecording } from "./sidecar-types.js";
export declare const sidecarKeys: string[];
export declare function sidecarOptions<K extends ClariusSidecarKind>(kind: K, input: ClariusSidecarOptions<K>): Readonly<{
    maxDocumentBytes: number;
    maxValues: number;
    maxDepth: number;
    maxLineBytes: number;
    magnetometerUnit: "unresolved" | "gauss" | "earth-field-normalized";
    maxFileBytes: number;
    chunkBytes: number;
    maxRecords: number;
    timeoutMs: number;
    closeTimeoutMs: number;
    signal: AbortSignal | undefined;
    onRecord: ClariusSidecarOptions<K>["onRecord"];
}>;
/** Shared owned file lifecycle;one range chunk plus one bounded physical line/document,no record history. */
export declare function connectClariusSidecar<Input, K extends ClariusSidecarKind, P extends ClariusSidecarInput>(kind: K, input: Input, configuration: ClariusSidecarDeviceOptions<Input, K, P>, signal: AbortSignal): Promise<ClariusSidecarRecording<K, P>>;
/** Lazy native sidecar reader. Direct custom sources remain host-owned;common openers may return an owned close callback. */
export declare function openClariusSidecar<K extends ClariusSidecarKind, P extends ClariusSidecarInput>(kind: K, input: P, options?: ClariusSidecarOptions<K>): Promise<ClariusSidecarRecording<K, P>>;
