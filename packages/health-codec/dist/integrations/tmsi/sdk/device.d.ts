import { type PullRoute } from "../../../api/pull.js";
import { type TmsiSdkSelection, type TmsiSdkConnection, type TmsiSdkSourceOptions, type TmsiSdkMetadata, type TmsiSdkReading, type TmsiSdkSignal } from "./types.js";
type Metric<S> = "profile" | Extract<keyof S, keyof TmsiSdkSelection>;
type Raw = TmsiSdkReading | {
    readonly profile: Readonly<TmsiSdkMetadata>;
    readonly metadata: Readonly<TmsiSdkMetadata>;
};
type Data<K> = K extends "profile" ? Readonly<TmsiSdkMetadata> : TmsiSdkSignal<Extract<K, keyof TmsiSdkSelection>>;
export type TmsiSdkRoutes<S, C extends TmsiSdkConnection> = {
    readonly [K in Metric<S>]: PullRoute<C, Raw> & {
        select(raw: Raw, connection: C): Data<K> | undefined;
    };
};
/** Inert typed SDK-source definition. Native tools retain concrete C at .api.connection().
 * One cursor;owned raw SampleData plus full deinterleaved rows;no additional queue/backend/polling service.
 */
export declare function tmsiSdkSourceDevice<const S extends TmsiSdkSelection, C extends TmsiSdkConnection>(selection: S, input: TmsiSdkSourceOptions<C>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, C, Raw, TmsiSdkRoutes<S, C>>;
export {};
