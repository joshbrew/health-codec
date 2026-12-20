import { type PullRoute } from "../../../api/pull.js";
import { type TmsiSdkSelection } from "../sdk/types.js";
import type { TmsiSagaMetadata, TmsiSagaReading, TmsiSagaSignal, TmsiSagaSourceOptions, TmsiSagaConnection } from "./types.js";
type Raw = TmsiSagaReading | {
    readonly profile: TmsiSagaMetadata;
    readonly metadata: TmsiSagaMetadata;
};
type Routes<S, C extends TmsiSagaConnection> = {
    readonly [K in "profile" | Extract<keyof S, keyof TmsiSdkSelection>]: PullRoute<C, Raw> & {
        select(r: Raw, c: C): (K extends "profile" ? TmsiSagaMetadata : TmsiSagaSignal<Extract<K, keyof TmsiSdkSelection>>) | undefined;
    };
};
/** Inert SAGA C source. Generic signal projection retains native float words and declared-unit provenance;no Python scaling is silently applied. */
export declare function tmsiSagaSourceDevice<const Selection extends TmsiSdkSelection, C extends TmsiSagaConnection>(selection: Selection, input: TmsiSagaSourceOptions<C>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, C, Raw, Routes<Selection, C>>;
export {};
