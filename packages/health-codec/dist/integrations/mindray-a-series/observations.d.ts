import type { MindrayAseriesObservationOptions, MindrayAseriesObservationReport, MindrayAseriesWaveform, MindrayAseriesWaveformValue } from "./observations-types.js";
/** Parse one explicitly selected03.03.00 Ethernet ORU/R01 body. Pure/no ACK/no I/O.
 * Uses the common lossless HL7/PCD lexical decoders,not the generic PCD waveform convention.
 * R40 alerts and optimized serial bodies are deliberately rejected;no fabricated MSH fields or rewriting. */
export declare function parseMindrayAseriesObservations(input: Uint8Array | import("../../clinical/hl7-v2.js").Hl7Message, options: MindrayAseriesObservationOptions): MindrayAseriesObservationReport;
/** Explicit exact amplitude projection: count*resolution,with the optional sentinel compared before scaling.
 * No Float32/64 rounding,NaN substitution,unit conversion or timestamp interpolation.
 * Missing resolution is unsupported;missing invalid sentinel means no invalid samples are inferred. */
export declare function mindrayAseriesWaveformValues(wave: MindrayAseriesWaveform): readonly MindrayAseriesWaveformValue[];
