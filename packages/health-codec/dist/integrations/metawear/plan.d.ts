import { type MetaWearAcquisition, type MetaWearContext, type MetaWearModule } from "./types.js";
export interface MetaWearPlan {
    readonly configure: readonly Uint8Array[];
    readonly start: readonly Uint8Array[];
    readonly stop: readonly Uint8Array[];
    readonly verify: readonly {
        module: number;
        register: number;
        payload: Uint8Array;
    }[];
    readonly context: MetaWearContext;
}
/** Validate a copied acquisition tree before any device is opened. Unknown options fail explicitly. */
export declare function snapshotMetaWearAcquisition(input?: MetaWearAcquisition): MetaWearAcquisition;
/** Non-destructive,selected-module plan only. Does not reset board resources,clear logs,allocate timers or install disconnect macros. */
export declare function createMetaWearPlan(acquisition: MetaWearAcquisition, modules: readonly MetaWearModule[]): MetaWearPlan;
