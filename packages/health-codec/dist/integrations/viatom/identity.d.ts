import { type ViatomInfo, type ViatomClassicIdentity } from "./types.js";
/** Stable classic INFO pins. Volatile battery/time/FileList values are deliberately not authorization fields. */
export declare function snapshotViatomIdentity(value: ViatomClassicIdentity | undefined, family: string): ViatomClassicIdentity | undefined;
/** Canonical identity check for setup,INFO refresh,file-list refresh and prepared readback. No volatile JSON equality. */
export declare function pinViatomInfo(info: ViatomInfo, serial: string | number | undefined, pins: ViatomClassicIdentity | undefined): void;
