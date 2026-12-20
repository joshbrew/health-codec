import type { BinaryFileSource } from "../../files/binary.js";
import type { WfdbAhaAnnotation, WfdbAhaFormat, WfdbAnnotationEnd, WfdbAnnotationOptions } from "./types.js";
/** Explicit16-byte AHA decoding. Distribution milliseconds and WFDB sample intervals remain distinct;no format guessing or clock conversion. The original WFDB mapping is informational;all bytes remain available. */
export declare function readWfdbAhaAnnotations(input: Uint8Array | Blob | BinaryFileSource, options: WfdbAnnotationOptions & {
    readonly format: WfdbAhaFormat;
}): AsyncGenerator<WfdbAhaAnnotation | WfdbAnnotationEnd>;
