import { type CallbackDeviceDefinition } from '../../api/callback.js';
import type { HealthMetric, HealthOperationContext, HealthSetupAction } from '../../api/types.js';
import { type CortexDeviceOptions, type CortexConnection, type CortexCloseReport, type CortexStopReport } from './client.js';
import { type CortexStream } from './models.js';
import type { CortexBatch } from './streams.js';
type Setup = Partial<Pick<CortexDeviceOptions, 'source' | 'headsetId' | 'expectedUser' | 'expectedApplicationId' | 'credentials' | 'initialToken'>>;
type RouteValue = CortexStream | readonly CortexStream[];
type Kind<T> = T extends CortexStream ? T : T extends readonly CortexStream[] ? T[number] : never;
export type CortexDeviceConnection = Omit<CortexConnection, 'close'> & {
    close(): Promise<void>;
    readonly lastCloseReport: CortexCloseReport | undefined;
};
type MetricRoutes<Mapping extends Partial<Record<HealthMetric, RouteValue>>> = {
    [K in Extract<keyof Mapping, HealthMetric>]: {
        select: (r: CortexBatch) => CortexBatch<Kind<Mapping[K]>> | undefined;
        start: (c: CortexDeviceConnection) => Promise<void>;
        stop: (c: CortexDeviceConnection) => Promise<CortexStopReport | undefined>;
    };
};
export type CortexDeviceDefinition<Mapping extends Partial<Record<HealthMetric, RouteValue>>> = Omit<CallbackDeviceDefinition<Setup, CortexDeviceConnection, CortexBatch, MetricRoutes<Mapping>>, 'setup'> & {
    setup(input: Setup, context: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: CortexDeviceConnection;
    } | {
        readonly status: 'action-required';
        readonly action: HealthSetupAction;
    }>;
};
/** Typed familiar getters with exact stream-specific batches. Host pins user/headset/credentials; Launcher approval remains an explicit setup action.
 * The selected .api.connection() keeps scoped native methods plus the full typed RPC client. No recording/training/export occurs automatically.
 */
export declare function emotivDevice<const Mapping extends Partial<Record<HealthMetric, RouteValue>>>(mapping: Mapping, options?: Omit<CortexDeviceOptions, 'onBatch' | 'onWarning' | 'onError' | 'signal' | 'source' | 'headsetId' | 'expectedUser' | 'credentials'> & Setup): CortexDeviceDefinition<Mapping>;
export {};
