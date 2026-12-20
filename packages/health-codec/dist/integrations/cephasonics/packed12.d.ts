import { type CephasonicsChcap12Options, type CephasonicsChcap12Frame } from "./types.js";
/** Independent CPU decoder for the pinned SUPRA Cephasonics64-channel CHCAP payload.
 * Each beam/sample is96bytes:16little-endian groups of four signed12-bit values.
 * Physical channel blocks0..15,32..47,16..31,48..63 are restored into sample-fast channel rows.
 * One platform/payload only:does not infer ScanData ABI,frame IDs,timestamps,calibration or platform assembly.
 * Borrowed input is copied once before decoding. Supplying output avoids decoded-array allocation;
 * select/run this function in your acquisition worker for large frames. No runtime/backend is imported. */
export declare function decodeCephasonicsChcap12(data: Uint8Array, input: CephasonicsChcap12Options): CephasonicsChcap12Frame;
