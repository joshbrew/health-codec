import type { OpenLifuExportKind, OpenLifuExport, OpenLifuExportOptions, OpenLifuLogLine } from "./export-types.js";
/** Internal fixed parser configuration snapshot;no I/O or document allocation. */
export declare function exportOptions(kind: OpenLifuExportKind, options: OpenLifuExportOptions): Readonly<{
    maxBytes: number;
    maxValues: number;
    maxDepth: number;
    fileName: string | undefined;
}>;
/** Parse selected canonical Python to_json/to_dict exports without calling from_dict,
 * applying defaults,converting dates/units,instantiating plugins or following references.
 * Native NaN/Infinity and unsafe integer tokens are preserved explicitly;raw text is exact.
 * The caller declares kind;this is known-field shape validation,not file authenticity or a runnable/approved plan. */
export declare function parseOpenLifuExport<K extends OpenLifuExportKind>(kind: K, text: string, options?: OpenLifuExportOptions): OpenLifuExport<K>;
/** Operational text is deliberately opaque:logger formatters vary. Preserve line endings,
 * blank lines and source order;no timestamp,severity,patient identity or treatment success is inferred.
 * Lazy,one line at a time,default4MiB/10000lines,max64MiB/1000000lines;no history allocation. */
export declare function iterateOpenLifuLog(text: string, options?: {
    readonly maxBytes?: number;
    readonly maxLines?: number;
}): Generator<OpenLifuLogLine>;
