import { type IntellivueDecodeOptions, type IntellivueDataExportFrame } from "./types.js";
/** Internal provenance/header fence. Re-decode serialized frames through the public codec before tracking. */
export declare function assertDecodedIntellivueFrame(input: unknown, limits?: {
    contextId: number;
    maxPacketBytes: number;
    maxItems: number;
}): asserts input is IntellivueDataExportFrame;
/** Exactly one already-deframed data-export APDU. Pure passive parser:does not open
 * sockets,associate,poll,acknowledge,assemble linked transactions or modify monitors.
 * Raw bytes are copied once;all child bytes share that owned allocation. */
export declare function decodeIntellivueDataExport(input: Uint8Array, options: IntellivueDecodeOptions): IntellivueDataExportFrame;
