import type { CallbackDeviceDefinition, LocalReadRequest } from 'health-codec/api/callback';
import type { HealthOperationContext, HealthPayload, HealthSetupResult, healthGetters } from 'health-codec/api';
import type { WeartModel } from 'health-codec/local/weart';
import type { WeartOutput, WeartOutputReceipt, WeartStopReceipt, WeartGlobalCommand, WeartGlobalReceipt } from './weart-controls.js';
import type { WeartDeviceClose, WeartDeviceOptions, WeartDeviceConnection, WeartSample, WeartMetric, WeartMetricData, WeartReadRequest, WeartDeviceProfile, WeartDeviceSnapshot, WeartNativeRecord, WeartModelDevice } from './weart-session.js';
export interface WeartDeviceSetup { /** false returns setup instructions without worker/socket I/O. */ readonly middlewareReady?: boolean; }
export interface WeartCommonDeviceOptions<M extends WeartModel> extends WeartDeviceOptions<M> {
  /** Shared callback bridge limit,defaults4 including a consumer-held reading;1..64. */ readonly maxBufferedReadings?: number;
  /** Shared callback bridge retention estimate cap,defaults8MiB;1..64MiB. Native source/queue/cache budgets remain independent. */ readonly maxBufferedBytes?: number;
}
type Routes<M extends WeartModel> = { readonly [K in WeartMetric<M>]: { readonly select: (s: WeartSample<M>, c: WeartDeviceConnection<M>) => WeartMetricData<M>[K] | undefined } };
type Base<M extends WeartModel> = CallbackDeviceDefinition<WeartDeviceSetup, WeartDeviceConnection<M>, WeartSample<M>, Routes<M>>;
type Readers<M extends WeartModel> = { readonly [K in WeartMetric<M> as K extends keyof typeof healthGetters ? (typeof healthGetters)[K] : never]: (request: WeartReadRequest | undefined, c: HealthOperationContext<WeartDeviceConnection<M>>) => Promise<HealthPayload<WeartMetricData<M>[K], WeartNativeRecord<M>>> };
export type WeartDeviceDefinition<M extends WeartModel> = Omit<Base<M>, keyof Readers<M> | 'setup' | 'api' | 'streams'> & Readers<M> & {
  readonly streams: { readonly [K in WeartMetric<M>]: (request: LocalReadRequest | undefined, c: HealthOperationContext<WeartDeviceConnection<M>>) => AsyncGenerator<HealthPayload<WeartMetricData<M>[K], WeartNativeRecord<M>>> };
  readonly setup: (input: WeartDeviceSetup | undefined, c: HealthOperationContext) => Promise<HealthSetupResult<WeartDeviceConnection<M>>>;
  readonly api: Base<M>['api'] & WeartDeviceConnection<M>['api'] & { readonly lastCloseResult: WeartDeviceClose | undefined };
  readonly commands: {
    readonly output: (request: WeartOutput<M>, c: HealthOperationContext<WeartDeviceConnection<M>>) => Promise<WeartOutputReceipt<M>>;
    readonly stop: (request: Record<string, never> | undefined, c: HealthOperationContext<WeartDeviceConnection<M>>) => Promise<WeartStopReceipt>;
    readonly sendControl: (request: WeartGlobalCommand, c: HealthOperationContext<WeartDeviceConnection<M>>) => Promise<WeartGlobalReceipt>;
  };
  readonly getProfile: (request: LocalReadRequest | undefined, c: HealthOperationContext<WeartDeviceConnection<M>>) => Promise<HealthPayload<WeartDeviceProfile<M>, WeartDeviceSnapshot<M>['raw']>>;
  readonly getDevices: (request: WeartReadRequest | undefined, c: HealthOperationContext<WeartDeviceConnection<M>>) => Promise<HealthPayload<readonly WeartModelDevice<M>[], WeartNativeRecord<M>>>;
};
/** Host pins exact model/MAC/hand/expected inventory and grants endpoint raw access.
 * Familiar setup,getters and credit-based streams share one native worker/canonical .api.
 * Getters use a bounded latest cache;common streams preserve each matching future reading with held credit.
 * Host-limited output/global commands require explicit controls permission;no automatic start/calibration/feed/output.
 * No other device/backend or SDK installation.
 */
export function weartDevice<const M extends WeartModel>(options: WeartCommonDeviceOptions<M>): WeartDeviceDefinition<M>;
