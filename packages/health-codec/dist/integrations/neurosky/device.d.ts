import { type PullDeviceDefinition } from '../../api/pull.js';
import type { HealthMetric, HealthOperationContext, HealthSetupAction } from '../../api/types.js';
import { type ThinkGearSerialOptions, type ThinkGearSerialConnection } from './serial.js';
import { type ThinkGearConnectorOptions, type ThinkGearConnectorConnection } from './connector.js';
import { type ThinkGearSerialBatch, type ThinkGearConnectorBatch } from './models.js';
export type NeuroSkyProtocol = 'serial' | 'connector';
export type NeuroSkyConnection<P extends NeuroSkyProtocol> = P extends 'serial' ? ThinkGearSerialConnection : ThinkGearConnectorConnection;
export type NeuroSkyReading<P extends NeuroSkyProtocol> = P extends 'serial' ? ThinkGearSerialBatch : ThinkGearConnectorBatch;
export type NeuroSkyRoute<P extends NeuroSkyProtocol> = 'raw' | 'telemetry' | 'power' | 'all' | (P extends 'serial' ? 'heartRate' | 'rrInterval' : never);
type Options<P extends NeuroSkyProtocol> = P extends 'serial' ? ThinkGearSerialOptions : ThinkGearConnectorOptions;
type Setup<P extends NeuroSkyProtocol> = Partial<Pick<Options<P>, 'source' | 'openPort'>> & (P extends 'connector' ? {
    readonly authorization?: ThinkGearConnectorOptions['authorization'];
} : {});
type Routes<P extends NeuroSkyProtocol, M> = {
    readonly [K in Extract<keyof M, HealthMetric>]: {
        read: (c: NeuroSkyConnection<P>) => Promise<NeuroSkyReading<P>>;
        select: (b: NeuroSkyReading<P>) => NeuroSkyReading<P> | undefined;
    };
};
export type NeuroSkyDeviceDefinition<P extends NeuroSkyProtocol, M> = Omit<PullDeviceDefinition<Setup<P>, NeuroSkyConnection<P>, NeuroSkyReading<P>, Routes<P, M>>, 'setup'> & {
    setup(input: Setup<P>, context: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: NeuroSkyConnection<P>;
    } | {
        readonly status: 'action-required';
        readonly action: HealthSetupAction;
    }>;
};
/** Familiar mapped getters retain the exact serial/connector batch type. They select a batch containing the requested family; raw keeps all native fields in that interval.
 * Passive serial/TGSP output continues at its source. One pull consumer; disconnect closes only the owned link,not the global headset/recording.
 */
export declare function neuroskyDevice<const P extends NeuroSkyProtocol, const Mapping extends Partial<Record<HealthMetric, NeuroSkyRoute<P>>>>(protocol: P, mapping: Mapping, options?: Partial<Omit<Options<P>, 'signal'>>): NeuroSkyDeviceDefinition<P, Mapping>;
export {};
