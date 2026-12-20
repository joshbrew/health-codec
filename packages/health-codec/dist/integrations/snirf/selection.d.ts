import type { SnirfRecording } from "./types.js";
export interface SnirfSelection {
    /** Exact subject group path. Required for a multi-subject file;no ID/name/first-subject fallback. */
    readonly subject?: string;
    readonly expected: {
        /** Exact native SubjectID,not an authorization token or inferred participant mapping. */
        readonly subjectId: string;
        /** Optional exact native string tags. No guessed manufacturer/model keys,normalization or numeric coercion. SubjectID has its one canonical subjectId pin. */
        readonly metaDataTags?: Readonly<Record<string, string>>;
    };
}
/** Bounded immutable host selection;at most32string tags/8192combined UTF16 code units. No recording I/O. */
export declare function validateSnirfSelection(input: SnirfSelection): Readonly<SnirfSelection>;
/** Take ownership of one recording and expose only the selected subject's native surface.
 * Checks exact native identity/tags before any waveform read;failure closes the owned recording.
 * Manifest/dataset paths and readData/readAux/readStim are scoped to that subject. Root formatVersion stays readable.
 * Raw samples,time/probe/measurement/aux/event/extension values retain the canonical SNIRF shapes;no waveform copy or reinterpretation.
 */
export declare function scopeSnirfRecording(recording: SnirfRecording, input: SnirfSelection): Promise<SnirfRecording>;
