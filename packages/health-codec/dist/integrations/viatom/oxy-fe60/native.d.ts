import type { ViatomOxyModel } from "../oxy-models/types.js";
import type { ViatomFe60Options, ViatomFe60Connection } from "./types.js";
/** Independently traced OxyDing/SDK transport type1 service. Selected explicitly; no fallback to14839, E8FB or NUS. */
export declare const viatomFe60Gatt: Readonly<{
    readonly service: "0000fe60-0000-1000-8000-00805f9b34fb";
    readonly command: "0000fe61-0000-1000-8000-00805f9b34fb";
    readonly response: "0000fe62-0000-1000-8000-00805f9b34fb";
    readonly maxWriteBytes: 20;
    readonly maxNotifyBytes: 65536;
}>;
export declare function snapshotViatomFe60<M extends ViatomOxyModel>(input: ViatomFe60Options<M>): ViatomFe60Options<M>;
/**
 * Open a selected classic FE60 session immediately; await `ready` before native data/files and always `close()` in finally.
 * Stable INFO pins precede demand reads/files. No automatic auth, clock or feed writes.
 * @param input Exactly one granted structural device or whole-session host openLink, exact profile/model and independently known stable INFO pins.
 * @returns Canonical classic native methods with concrete model/SDK ID/radio metadata. Raw PPG distinguishes samples from opaque short acknowledgements.
 */
export declare function createViatomFe60<const M extends ViatomOxyModel>(input: ViatomFe60Options<M>): ViatomFe60Connection<M>;
