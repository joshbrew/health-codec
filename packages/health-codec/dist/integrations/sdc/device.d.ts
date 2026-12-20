import { healthGetters } from "../../api/index.js";
import type { HealthMetric, HealthOperationContext, HealthPayload } from "../../api/types.js";
import { type SdcTypeMap, type SdcStateType } from "./model.js";
import { type SdcConnection, type SdcDecoded, type SdcReadRequest, type SdcTakeRequest, type SdcReport } from "./types.js";
export interface SdcMetricSelection<T extends SdcStateType = SdcStateType> {
    /** Exact descriptor handles. No nomenclature/unit/patient identity inference. */ readonly handles: readonly string[];
    /** Expected concrete native state type. Unexpected types fail,never cast silently. */ readonly type: T;
}
export type SdcMetrics = Partial<Readonly<Record<Exclude<HealthMetric, "devices" | "events">, SdcMetricSelection>>>;
type State<M, K extends keyof M> = M[K] extends SdcMetricSelection<infer T> ? SdcTypeMap[T] : never;
export declare function sdcSelectStates<T extends SdcStateType>(decoded: SdcDecoded<"GetMdStateResponse">, selection: SdcMetricSelection<T>): readonly SdcTypeMap[T][];
export type SdcDefinition<Input, M extends SdcMetrics, C extends SdcConnection = SdcConnection> = {
    readonly id: "sdc";
    readonly transport: "native";
    readonly api: {
        readonly connection: () => C | undefined;
    };
    setup(input: Input, context: HealthOperationContext): Promise<{
        status: "ready";
        session: C;
    }>;
    disconnect(context: HealthOperationContext<C>): Promise<void>;
    getDevices(request: SdcReadRequest | undefined, context: HealthOperationContext<C>): Promise<HealthPayload<SdcDecoded<"GetMdibResponse">, SdcDecoded<"GetMdibResponse">>>;
    getEvents(request: SdcTakeRequest | undefined, context: HealthOperationContext<C>): Promise<HealthPayload<readonly SdcReport[], readonly SdcReport[]>>;
    readonly streams: {
        readonly events: (request: SdcTakeRequest | undefined, context: HealthOperationContext<C>) => AsyncIterable<HealthPayload<readonly SdcReport[], readonly SdcReport[]>>;
    };
} & {
    readonly [K in keyof M & HealthMetric as (typeof healthGetters)[K]]: (request: SdcReadRequest | undefined, context: HealthOperationContext<C>) => Promise<HealthPayload<readonly State<M, K>[], SdcDecoded<"GetMdStateResponse">>>;
};
/** Familiar getters use native GetMdState for explicitly mapped handles;events carries waveform/descriptor/context reports. No hidden polling or resampling. */
export declare function sdcDevice<Input, const M extends SdcMetrics = {}, C extends SdcConnection = SdcConnection>(options: {
    readonly metrics?: M;
    readonly connect: (input: Input, signal: AbortSignal) => Promise<C>;
}): SdcDefinition<Input, M, C>;
export {};
