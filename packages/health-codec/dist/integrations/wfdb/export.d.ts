import type { BinaryFileSource } from "../../files/binary.js";
import type { WfdbAnnotationWrite, WfdbAhaAnnotationWrite, WfdbAhaFormat, WfdbAnnotationFormat, WfdbAnnotationExportOptions, WfdbAnnotationSource } from "./types.js";
/** Canonical compact WFDB bytes from structured native annotations. Preserves event order,times,fields and AUX bytes;raw modifier spelling is intentionally regenerated. No sorting,rate conversion,metadata insertion or code remapping. An EOF is emitted only on successful source exhaustion. */
export declare function encodeWfdbAnnotations(input: WfdbAnnotationSource<WfdbAnnotationWrite>, options?: WfdbAnnotationExportOptions): AsyncGenerator<Uint8Array>;
/** Canonical16-byte AHA output. Explicit clocks,code bytes and reserved fields;no lossy compact-to-AHA conversion. EOF pads to the next1024-byte boundary,including a full block when already aligned,matching the original WFDB writer. */
export declare function encodeWfdbAhaAnnotations(input: WfdbAnnotationSource<WfdbAhaAnnotationWrite>, options: WfdbAnnotationExportOptions & {
    readonly format: WfdbAhaFormat;
}): AsyncGenerator<Uint8Array>;
/** Byte-exact copy of a validated original annotation source,including unknown codes,modifier ordering,unused bits,AUX padding and EOF padding. Select the source's format explicitly. Never uses edited semantic fields. Completion requires the decoder's checked EOF. */
export declare function copyWfdbAnnotations(input: Uint8Array | Blob | BinaryFileSource, options: WfdbAnnotationExportOptions & {
    readonly format: WfdbAnnotationFormat;
}): AsyncGenerator<Uint8Array>;
