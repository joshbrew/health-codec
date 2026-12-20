import { type SourceIdentity } from "../../core/index.js";
import { type LosslessJsonValue } from "../../files/json.js";
import { type OwnedFileInput } from "../../files/owned-input.js";
export type ResmedIdentificationKind = "json" | "tgt";
export type ResmedIdentificationText = {
    readonly state: "absent";
    readonly value: null;
} | {
    readonly state: "invalid-type";
    readonly value: null;
    readonly rawValue: LosslessJsonValue;
} | {
    readonly state: "present";
    readonly value: string;
    readonly rawValue: string;
};
export interface ResmedIdentificationReported {
    /** Reported by file, not an authenticated physical serial or host/device ownership pin. */ readonly serialNumber: ResmedIdentificationText;
    /** Original string, including leading zeros; numeric JSON fields are not converted to identifiers. */ readonly productCode: ResmedIdentificationText;
    /** Original spelling; no underscores/parentheses/S9 prefix or machine-family inference. */ readonly productName: ResmedIdentificationText;
}
export interface ResmedIdentificationProduct {
    /** Expected string; other native JSON types are retained and reported invalid-type. */ readonly SerialNumber?: LosslessJsonValue;
    readonly ProductCode?: LosslessJsonValue;
    readonly ProductName?: LosslessJsonValue;
    readonly [key: string]: LosslessJsonValue | undefined;
}
interface IdentificationBase {
    readonly kind: "resmed-identification";
    readonly raw: Uint8Array;
    /** Entire strict UTF8 source, preserving BOM, whitespace, line endings and numeric/escaped spellings. */ readonly sourceText: string;
    readonly recognized: boolean;
    readonly reported: ResmedIdentificationReported;
    readonly identity: "reported-file-fields-not-authenticated";
}
export interface ResmedJsonIdentification extends IdentificationBase {
    readonly format: "json";
    readonly document: LosslessJsonValue;
    /** Exact FlowGenerator.IdentificationProfiles.Product object or null; unknown fields retained. */ readonly product: ResmedIdentificationProduct | null;
}
export type ResmedIdentificationLine = {
    readonly lineNumber: number;
    readonly text: string;
    readonly ending: "lf" | "crlf" | "cr" | "none";
} & ({
    readonly kind: "entry";
    readonly key: string;
    readonly value: string;
} | {
    readonly kind: "blank" | "unrecognized";
});
export interface ResmedTgtIdentification extends IdentificationBase {
    readonly format: "tgt";
    readonly lines: readonly ResmedIdentificationLine[];
    /** Original ordered declarations, including duplicates; original text stays in lines/raw. */ readonly entries: readonly Extract<ResmedIdentificationLine, {
        kind: "entry";
    }>[];
    /** Null-prototype, exact case-sensitive keys, last declaration wins, including unknown keys. */ readonly fields: Readonly<Record<string, string>>;
    readonly duplicateKeys: readonly string[];
}
export type ResmedIdentification = ResmedJsonIdentification | ResmedTgtIdentification;
export type ResmedIdentificationFor<K extends ResmedIdentificationKind> = K extends "json" ? ResmedJsonIdentification : ResmedTgtIdentification;
export interface ResmedIdentificationOptions {
    /** Default1MiB,hard16MiB; checked before loading a native file. */ readonly maxBytes?: number;
    /** JSON values+keys,default16384,hard131072. Unsafe lexical integers retained as bigint. */ readonly maxValues?: number;
    /** Default32,hard128, including unrecognized JSON fields. */ readonly maxDepth?: number;
    /** TGT default16384,hard131072 source lines. */ readonly maxLines?: number;
    /** TGT default64KiB,hard1MiB UTF8 bytes per line. */ readonly maxLineBytes?: number;
}
/** Independent explicit JSON/TGT identification reader; no model guessing, label repair, account lookup or patient assignment. */
export declare function readResmedIdentification<const K extends ResmedIdentificationKind>(kind: K, input: Uint8Array | string, options?: ResmedIdentificationOptions): ResmedIdentificationFor<K>;
export interface ResmedIdentificationReadOptions extends ResmedIdentificationOptions {
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly signal?: AbortSignal;
}
export interface ResmedIdentificationDeviceOptions<Input = undefined> extends ResmedIdentificationOptions {
    readonly source: SourceIdentity;
    readonly open: (input: Input, signal: AbortSignal) => OwnedFileInput | Promise<OwnedFileInput>;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
}
export interface ResmedIdentificationReading<D extends ResmedIdentification = ResmedIdentification> {
    readonly source: SourceIdentity;
    readonly data: D;
    readonly close: {
        readonly forced: boolean;
    };
    readonly complete: boolean;
}
/** Internal one-shot native loader over the same owner used by EDF. Parsing does not change the host's user/device assignment. */
export declare function loadResmedIdentification<const K extends ResmedIdentificationKind, Input>(kind: K, input: Input, inputOptions: ResmedIdentificationDeviceOptions<Input>, signal: AbortSignal): Promise<ResmedIdentificationReading<ResmedIdentificationFor<K>>>;
export interface ResmedIdentificationConnection<D extends ResmedIdentification = ResmedIdentification> {
    readonly closed: boolean;
    readonly reading: ResmedIdentificationReading<D>;
    metadata(): D;
    close(): Promise<void>;
}
/** Finite getProfile() and one shared native .api; one bounded load/acknowledged close before readiness, no automatic fallback or polling. */
export declare function resmedIdentificationDevice<const K extends ResmedIdentificationKind, Input = undefined>(kind: K, inputOptions: ResmedIdentificationDeviceOptions<Input>): import("../../api/pull.js").PullDeviceDefinition<Input, ResmedIdentificationConnection<ResmedIdentificationFor<K>>, ResmedIdentificationReading<ResmedIdentificationFor<K>>, {
    profile: {
        read: (c: ResmedIdentificationConnection<ResmedIdentificationFor<K>>) => Promise<ResmedIdentificationReading<ResmedIdentificationFor<K>>>;
        select: (r: ResmedIdentificationReading<ResmedIdentificationFor<K>>) => ResmedIdentificationFor<K>;
    };
}>;
export {};
