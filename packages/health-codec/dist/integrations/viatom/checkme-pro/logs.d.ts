import type { ViatomCheckmeProLogKind, ViatomCheckmeProSelection, ViatomCheckmeProLogOptions, ViatomCheckmeProLog, ViatomCheckmeProLogHeader } from "./types.js";
/** Internal validation/snapshot shared by file policy and common setup. No account-ID coercion/default user. */
export declare function snapshotProSelection<K extends ViatomCheckmeProLogKind>(selection: ViatomCheckmeProSelection<K>): ViatomCheckmeProSelection<K> & {
    readonly kind: K;
};
/** Native Pro list filename only. Scoped kinds require an explicit u8 device user ID;unscoped kinds reject it. Does not download/verify ownership. */
export declare function viatomCheckmeProLogName<K extends ViatomCheckmeProLogKind>(selection: ViatomCheckmeProSelection<K>): string;
/** Internal canonical no-copy preflight for complete list bytes;not radio frames or ECG/sleep recording bodies. */
export declare function inspectProLog<const K extends ViatomCheckmeProLogKind>(input: Uint8Array, options: ViatomCheckmeProLogOptions<K>): ViatomCheckmeProLogHeader<K>;
/** Independently implemented selected Pro list reader. Snapshot once after no-copy preflight,decode only requested bounded blocks.
 * Preserves raw/reserved fields and civil calendars without invented epoch/validity masks. Not a live or ECG/sleep-point recording decoder.
 */
export declare function openViatomCheckmeProLog<const K extends ViatomCheckmeProLogKind>(input: Uint8Array, options: ViatomCheckmeProLogOptions<K>): ViatomCheckmeProLog<K>;
