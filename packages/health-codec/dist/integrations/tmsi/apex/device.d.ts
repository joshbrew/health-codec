import { type PullRoute } from "../../../api/pull.js";
import { type TmsiSdkSelection } from "../sdk/types.js";
import type { TmsiApexMetadata, TmsiApexReading, TmsiApexSignal, TmsiApexSourceOptions, TmsiApexConnection } from "./types.js";
type Raw = TmsiApexReading | {
    readonly profile: TmsiApexMetadata;
    readonly metadata: TmsiApexMetadata;
};
type Routes<S, C extends TmsiApexConnection> = {
    readonly [K in "profile" | Extract<keyof S, keyof TmsiSdkSelection>]: PullRoute<C, Raw> & {
        select(r: Raw, c: C): (K extends "profile" ? TmsiApexMetadata : TmsiApexSignal<Extract<K, string>>) | undefined;
    };
};
export declare function tmsiApexSourceDevice<const Selection extends TmsiSdkSelection, C extends TmsiApexConnection>(selection: Selection, input: TmsiApexSourceOptions<C>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, C, Raw, Routes<Selection, C>>;
export {};
