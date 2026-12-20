import type { BinaryFileSource } from "../../files/binary.js";
import type { WfdbAnnotation, WfdbAnnotationEnd, WfdbAnnotationOptions } from "./types.js";
/** Standard source label names only; a recording may declare custom labels. This table is not a diagnostic classifier. Codes outside this table remain native integers. */
export declare const wfdbAnnotationLabels: Readonly<Readonly<Record<number, {
    readonly code: number;
    readonly symbol: string;
    readonly name: string;
}>>>;
/** Demand-driven binary annotation events. Pseudo-fields, exact signed SKIP timing and AUX bytes are retained. No AHA auto-detection, label rewriting, link fetch or sample-rate conversion. */
export declare function readWfdbAnnotations(input: Uint8Array | Blob | BinaryFileSource, options?: WfdbAnnotationOptions): AsyncGenerator<WfdbAnnotation | WfdbAnnotationEnd>;
