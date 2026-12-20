import { type CallbackDeviceDefinition } from '../../api/callback.js';
import type { HealthMetric, HealthOperationContext, HealthPayload } from '../../api/types.js';
import { type NeonSessionOptions, type NeonConnection, type NeonBatch } from './session.js';
import { type NeonSensorName, type NeonNativeMethods, type NeonNativeResponse } from './models.js';
type Setup = Pick<NeonSessionOptions, 'source'>;
type RouteMap<M> = {
    readonly [K in Extract<keyof M, HealthMetric>]: {
        readonly select: (batch: NeonBatch) => NeonBatch<Extract<M[K], NeonSensorName>> | undefined;
        readonly start: (c: NeonConnection) => Promise<void>;
        readonly stop: (c: NeonConnection) => ReturnType<NeonConnection['stop']>;
    };
};
/** Selected familiar getters keep the exact native sensor shape; video/audio remain encoded RTP packets with SDP codec metadata. */
export declare function neonDevice<const M extends Partial<Record<HealthMetric, NeonSensorName>>>(mapping: M, options: Omit<NeonSessionOptions, 'signal' | 'onBatch' | 'onError' | 'source'> & Partial<Setup>): NeonDeviceDefinition<M>;
type EventResponse = NeonNativeResponse<NeonNativeMethods['sendEvent']['output']>;
export type NeonDeviceDefinition<M extends Partial<Record<HealthMetric, NeonSensorName>>> = CallbackDeviceDefinition<Partial<Setup>, NeonConnection, NeonBatch, RouteMap<M>> & {
    readonly commands: {
        readonly sendEvent: (input: NeonNativeMethods['sendEvent']['input'], context: HealthOperationContext<NeonConnection>) => Promise<HealthPayload<EventResponse, EventResponse>>;
    };
};
export {};
