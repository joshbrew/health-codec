import type { BinaryFileSource } from "../../files/binary.js";
import type { WfdbAnnotationReaderOptions, WfdbAnnotationReader } from "./types.js";
/** One canonical event reader for supported external annotation encodings. data.events is shared health-codec data;raw retains every native record and exact bytes. No aliases,duplicate internal versions,sorting or implicit clock/code mapping. */
export declare function openWfdbAnnotations(input: Uint8Array | Blob | BinaryFileSource, options: WfdbAnnotationReaderOptions): WfdbAnnotationReader;
