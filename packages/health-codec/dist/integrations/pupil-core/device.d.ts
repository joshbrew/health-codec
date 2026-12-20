import { type CallbackDeviceDefinition } from '../../api/callback.js';
import type { HealthMetric, HealthOperationContext, HealthPayload } from '../../api/types.js';
import { type PupilCoreClientOptions, type PupilCoreClient } from './client.js';
import { type PupilCoreKind, type PupilCoreMessage, type PupilCoreReply } from './models.js';
export type PupilCoreStream = Exclude<PupilCoreKind, 'unknown'>;
export interface PupilCoreConnection {
    readonly client: PupilCoreClient;
    readonly closed: boolean;
    start(kind: PupilCoreStream): Promise<void>;
    stop(): Promise<{
        readonly forced: boolean;
        readonly recordingMayContinue: true;
    }>;
    close(): Promise<void>;
}
type Routes<M> = {
    readonly [K in Extract<keyof M, HealthMetric>]: {
        readonly select: (message: PupilCoreMessage) => PupilCoreMessage<Extract<M[K], PupilCoreKind>> | undefined;
        readonly start: (connection: PupilCoreConnection) => Promise<void>;
        readonly stop: (connection: PupilCoreConnection) => ReturnType<PupilCoreConnection['stop']>;
    };
};
export interface PupilCoreDeviceOptions extends Omit<PupilCoreClientOptions, 'signal'> {
    readonly onIgnored?: (message: PupilCoreMessage) => void;
}
type AnnotationInput = Parameters<PupilCoreClient['annotate']>[0];
export type PupilCoreDeviceDefinition<M extends Partial<Record<HealthMetric, PupilCoreStream>>> = CallbackDeviceDefinition<Record<string, never>, PupilCoreConnection, PupilCoreMessage, Routes<M>> & {
    readonly commands: {
        readonly sendEvent: (input: AnnotationInput, context: HealthOperationContext<PupilCoreConnection>) => Promise<HealthPayload<PupilCoreReply<string>, PupilCoreReply<string>>>;
    };
};
/** Familiar getters keep concrete native types. One active stream per handle; separate handles allow simultaneous gaze/pupil/video acquisition. */
export declare function pupilCoreDevice<const M extends Partial<Record<HealthMetric, PupilCoreStream>>>(mapping: M, input: PupilCoreDeviceOptions): PupilCoreDeviceDefinition<M>;
export {};
