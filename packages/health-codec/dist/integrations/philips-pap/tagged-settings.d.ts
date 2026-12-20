/** One bounded TLV cursor for PRS1 settings/alarm records. Caller supplies profile-specific minimums;unknown zero-length entries remain lossless. */
export declare function nativePrs1Settings(raw: Uint8Array, budget: {
    remaining: number;
}, minimum: (code: number) => number): Generator<{
    code: number;
    length: number;
    offset: number;
    used: number;
    raw: Uint8Array<ArrayBufferLike>;
    data: Uint8Array<ArrayBufferLike>;
}, void, unknown>;
/** Retain every occurrence;never expose a last-wins configuration. */
export declare function prs1SettingsIndex(entries: readonly {
    readonly code: number;
}[]): {
    byCode: Readonly<Record<number, number[]>>;
    duplicateCodes: readonly number[];
};
