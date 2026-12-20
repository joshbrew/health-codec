import { type PullRoute } from "../../../api/pull.js";
import { type DsiSdkSelection, type DsiSdkConnection, type DsiSdkSourceOptions, type DsiSdkMetadata, type DsiSdkReading, type DsiSdkSignal } from "./types.js";
type Raw = DsiSdkReading | {
    readonly profile: Readonly<DsiSdkMetadata>;
    readonly metadata: Readonly<DsiSdkMetadata>;
};
type Routes<S, C extends DsiSdkConnection> = {
    readonly [K in "profile" | Extract<keyof S, keyof DsiSdkSelection>]: PullRoute<C, Raw> & {
        read(c: C): Promise<(K extends "profile" ? Extract<Raw, {
            profile: unknown;
        }> : DsiSdkReading) | null>;
        select(r: Raw, c: C): (K extends "profile" ? Readonly<DsiSdkMetadata> : DsiSdkSignal<Extract<K, keyof DsiSdkSelection>>) | undefined;
    };
};
/** Inert common registration, one demand cursor, no extra sample queue. Native C retains its concrete tools at .api.connection(). */
export declare function dsiSdkSourceDevice<const S extends DsiSdkSelection, C extends DsiSdkConnection>(selection: S, input: DsiSdkSourceOptions<C>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, C, Raw, Routes<S, C>>;
export {};
