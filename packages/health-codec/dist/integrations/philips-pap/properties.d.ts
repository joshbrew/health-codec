import { type SourceIdentity } from "../../core/index.js";
import { type OwnedFileInput } from "../../files/owned-input.js";
export interface PhilipsPropertiesOptions {
    /** Default1MiB,hard16MiB,checked before copying or loading. Plaintext strict UTF8 only;PROP.BIN is not supported. */
    readonly maxBytes?: number;
    /** Default16384,hard131072 physical lines,including the uninterpreted suffix after a malformed line. */
    readonly maxLines?: number;
    /** Default64KiB,hard1MiB UTF8 bytes per physical line. */
    readonly maxLineBytes?: number;
}
export type PhilipsPropertiesLine = {
    readonly lineNumber: number;
    readonly text: string;
    readonly ending: "lf" | "crlf" | "cr" | "none";
} & ({
    readonly kind: "entry";
    readonly key: string;
    readonly canonicalKey: string;
    readonly value: string;
} | {
    readonly kind: "malformed" | "unparsed";
});
export type PhilipsPropertiesEntry = Extract<PhilipsPropertiesLine, {
    kind: "entry";
}>;
/** Duplicate declarations remain visible even when identical. Conflicting values have no preferred identity value. */
export interface PhilipsReportedProperty {
    readonly state: "absent" | "single" | "repeated-identical" | "conflicting";
    readonly value: string | null;
    readonly values: readonly string[];
    readonly entryIndices: readonly number[];
}
export interface PhilipsReportedByte extends PhilipsReportedProperty {
    /** Explicit decimal unsigned8 or source-documented Family xPAP=0/Ventilator=3. Null for absent/conflicting/invalid values. */
    readonly number: number | null;
}
export interface PhilipsProperties {
    readonly kind: "philips-prs1-properties";
    readonly format: "plaintext-utf8";
    readonly identity: "reported-file-fields-not-authenticated";
    readonly raw: Uint8Array;
    /** Exact UTF8 including optional BOM and original line endings. Nothing is trimmed or rewritten. */
    readonly sourceText: string;
    readonly lines: readonly PhilipsPropertiesLine[];
    /** Only the syntactically accepted prefix. Like the reference loader,stop at the first line without exactly one '='. */
    readonly entries: readonly PhilipsPropertiesEntry[];
    /** Null-prototype canonical-key dictionary,explicit last-declaration-wins,including unknown keys. Raw entries remain authoritative. */
    readonly fields: Readonly<Record<string, string>>;
    readonly duplicateKeys: readonly string[];
    readonly stoppedAtLine: number | null;
    readonly syntaxComplete: boolean;
    readonly recognized: boolean;
    readonly reported: {
        readonly serialNumber: PhilipsReportedProperty;
        readonly modelNumber: PhilipsReportedProperty;
        readonly productType: PhilipsReportedProperty;
        readonly dataFormat: PhilipsReportedProperty;
        readonly dataFormatVersion: PhilipsReportedProperty;
        readonly family: PhilipsReportedByte;
        readonly familyVersion: PhilipsReportedByte;
        readonly softwareVersion: PhilipsReportedProperty;
    };
}
/** Read selected plaintext properties;no BIN decryption,model lookup,identity assignment,stale backup fallback or calendar conversion. */
export declare function readPhilipsProperties(input: Uint8Array | string, options?: PhilipsPropertiesOptions): PhilipsProperties;
export interface PhilipsPropertiesReadOptions extends PhilipsPropertiesOptions {
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
}
export interface PhilipsPropertiesDeviceOptions<Input = undefined> extends PhilipsPropertiesOptions {
    readonly source: SourceIdentity;
    readonly open: (input: Input, signal: AbortSignal) => OwnedFileInput | Promise<OwnedFileInput>;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
}
export interface PhilipsPropertiesReading {
    readonly source: Readonly<SourceIdentity>;
    readonly data: PhilipsProperties;
    readonly close: {
        readonly forced: boolean;
    };
    /** Complete syntax plus acknowledged cleanup;not authenticated identity or vendor integrity. */
    readonly complete: boolean;
}
/** Bounded one-shot read with the canonical file owner's deadline,abort,late-open cleanup and close acknowledgement. */
export declare function loadPhilipsProperties<Input>(input: Input, inputOptions: PhilipsPropertiesDeviceOptions<Input>, signal: AbortSignal): Promise<PhilipsPropertiesReading>;
export interface PhilipsPropertiesConnection {
    readonly closed: boolean;
    readonly reading: PhilipsPropertiesReading;
    metadata(): PhilipsProperties;
    close(): Promise<void>;
}
/** Familiar finite getProfile/stream('profile'),native .api.connection().metadata(). Incomplete syntax/cleanup rejects readiness. */
export declare function philipsPropertiesDevice<Input = undefined>(inputOptions: PhilipsPropertiesDeviceOptions<Input>): import("../../api/pull.js").PullDeviceDefinition<Input, PhilipsPropertiesConnection, PhilipsPropertiesReading, {
    profile: {
        read: (c: PhilipsPropertiesConnection) => Promise<PhilipsPropertiesReading>;
        select: (r: PhilipsPropertiesReading) => PhilipsProperties;
    };
}>;
