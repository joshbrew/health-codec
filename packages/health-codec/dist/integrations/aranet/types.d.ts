import type { DeviceBluetooth, DeviceHandle } from '../../transports/bluetooth/types.js';
import type { SourceIdentity } from '../../core/index.js';
import type { AranetHistoryParameter, AranetHistoryOptions, AranetHistoryPage } from './history-types.js';
import type { AranetNotificationParameter, AranetNotificationOptions, AranetNotificationPage, AranetLogMetadata } from './notification-history.js';
import type { AranetSettings, AranetSettingReceipt, AranetIntervalReceipt } from './settings.js';
/** Explicit model contract,not a device-name guess or authenticated hardware identity. */
export type AranetModel = 'aranet4' | 'aranet2' | 'radiation' | 'radon-plus' | 'radon-one';
export type AranetErrorCode = 'input' | 'ownership' | 'aborted' | 'closed' | 'busy' | 'format' | 'deadline' | 'transport' | 'capacity' | 'snapshot' | 'unsupported';
export declare class AranetError extends Error {
    readonly code: AranetErrorCode;
    /** Original owned cleanup receipt when startup fails after acquiring native resources. */
    readonly closeResult?: {
        readonly forced: boolean;
    };
    constructor(code: AranetErrorCode);
}
/** Raw integer always survives. null denotes the wire's invalid/error flag,never an invented zero.
 * Scaled values use the reference wire resolution;no clinical validity or calibration claim. */
export interface AranetQuantity<U extends string> {
    readonly raw: number;
    readonly value: number | null;
    readonly unit: U;
    readonly valid: boolean;
}
export interface AranetRadonAverage {
    /** Native averaging window/time field in seconds,not a Unix timestamp. */
    readonly timeSeconds: number;
    readonly raw: number;
    readonly valueBqM3: number | null;
    /** Native low24 bits when high-byte progress marker is set;not a fabricated percentage. */
    readonly progress: number | null;
}
interface CurrentBase<M extends AranetModel> {
    readonly model: M;
    readonly raw: Uint8Array;
    readonly batteryPercent: number;
    /** Native interval/age in seconds. Basic Aranet4 packets do not contain these fields. */
    readonly intervalSeconds?: number;
    readonly ageSeconds?: number;
}
export interface Aranet4Current extends CurrentBase<'aranet4'> {
    readonly co2: AranetQuantity<'ppm'>;
    readonly temperature: AranetQuantity<'degC'>;
    readonly pressure: AranetQuantity<'hPa'>;
    readonly humidity: AranetQuantity<'%'>;
    readonly statusCode: number;
}
export interface Aranet2Current extends CurrentBase<'aranet2'> {
    readonly temperature: AranetQuantity<'degC'>;
    readonly humidity: AranetQuantity<'%'>;
    readonly statusBits: number;
    readonly temperatureStatus: number;
    readonly humidityStatus: number;
}
export interface AranetRadiationCurrent extends CurrentBase<'radiation'> {
    /** Native unsigned32 nSv/hour;not the history dose-rate encoding. */
    readonly doseRateNSvPerHour: number;
    /** Exact unsigned64 fields;never coerced through Number or JSON. */
    readonly doseTotalNSv: bigint;
    readonly accumulationSeconds: bigint;
    readonly statusBits: number;
}
export interface AranetRadonCurrent<M extends 'radon-plus' | 'radon-one'> extends CurrentBase<M> {
    readonly radon: AranetQuantity<'Bq/m3'>;
    readonly pressure: AranetQuantity<'hPa'>;
    readonly statusCode: number;
    readonly averages: {
        readonly hours24: AranetRadonAverage;
        readonly days7: AranetRadonAverage;
        readonly days30: AranetRadonAverage;
    };
}
export interface AranetRadonPlusCurrent extends AranetRadonCurrent<'radon-plus'> {
    readonly temperature: AranetQuantity<'degC'>;
    readonly humidity: AranetQuantity<'%'>;
}
/** One has no temperature/humidity contract. Zero Plus values remain real zeros. */
export type AranetCurrent<M extends AranetModel = AranetModel> = M extends 'aranet4' ? Aranet4Current : M extends 'aranet2' ? Aranet2Current : M extends 'radiation' ? AranetRadiationCurrent : M extends 'radon-plus' ? AranetRadonPlusCurrent : AranetRadonCurrent<'radon-one'>;
export interface AranetReading<M extends AranetModel = AranetModel> {
    readonly source: Readonly<SourceIdentity>;
    readonly receivedTimeMs: number;
    readonly sequence: number;
    readonly current: AranetCurrent<M>;
}
export interface AranetProfile<M extends AranetModel = AranetModel> {
    readonly model: M;
    readonly service: string;
    readonly currentCharacteristic: string;
    readonly identity: 'host-selected-model';
    readonly historyProtocol: 'v2';
    readonly notificationHistoryEnabled: boolean;
    readonly rawWaveforms: false;
}
export interface AranetSetup {
    readonly device?: DeviceHandle;
    readonly bluetooth?: DeviceBluetooth;
    /** Host confirmation of enabling Smart Home Integration in Aranet Home. Not remote setting detection. */
    readonly smartHomeEnabled?: boolean;
}
export interface AranetOptions<M extends AranetModel = AranetModel> extends AranetSetup {
    readonly model: M;
    readonly targetUserId: string;
    readonly connectionId: string;
    /** Aranet4 firmware before1.2.0 uses legacy. Never probed/fallen back automatically. */
    readonly service?: 'current' | 'legacy';
    readonly aranet4Format?: 'extended' | 'basic';
    /** Explicit opt-in discovers native v1 notification characteristic for Aranet4/2 only. No implicit fallback. */
    readonly notificationHistory?: [M] extends ['aranet4' | 'aranet2'] ? boolean : never;
    readonly signal?: AbortSignal;
    readonly clock?: () => number;
    readonly operationTimeoutMs?: number;
    /** Consumer-driven minimum spacing between native current reads,default1000ms. Zero is explicit unthrottled mode. */
    readonly minReadIntervalMs?: number;
}
export interface AranetConnectionBase<M extends AranetModel = AranetModel> {
    readonly closed: boolean;
    readonly ready: Promise<void>;
    readonly profile: AranetProfile<M>;
    readonly source: Readonly<SourceIdentity>;
    /** One owned GATT transaction;includes CO2/humidity/radiation/radon beyond the common metric vocabulary. No background poller. */
    current(): Promise<AranetReading<M>>;
    /** Explicit standard Device Information read;no speculative private registers. Original bytes retained. */
    information(field: 'model' | 'serial' | 'firmware' | 'hardware' | 'manufacturer'): Promise<{
        readonly field: string;
        readonly value: string;
        readonly raw: Uint8Array;
    }>;
    /** Explicit read-based v2 history. A lease spans yielded pages;return releases it without prefetch.
     * Exact model parameters and original pages/relative clocks remain typed;abort/error closes the owned session.
     * Legacy notification-v1 and device settings are not silently selected. */
    history<P extends AranetHistoryParameter<M>>(parameter: P, options?: AranetHistoryOptions): AsyncGenerator<AranetHistoryPage<P>>;
    /** Separate native GATT log count/interval/age snapshots,with exact original bytes. */
    logMetadata(): Promise<AranetLogMetadata>;
    /** State flags/display preferences and native interval;no setting changes occur on read. */
    settings(): Promise<AranetSettings<M>>;
    setBluetoothRange(value: 'normal' | 'extended'): Promise<AranetSettingReceipt<M, 'bluetoothRange'>>;
    setSmartHomeIntegration(enabled: boolean): Promise<AranetSettingReceipt<M, 'smartHomeEnabled'>>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export type AranetConnection<M extends AranetModel = AranetModel> = AranetConnectionBase<M> & ([M] extends ['aranet4' | 'aranet2'] ? {
    /** Native v1 notifications,not a v2 alias. Requires notificationHistory:true at creation;one bounded burst per demand. */
    notificationHistory<P extends Extract<AranetHistoryParameter<M>, AranetNotificationParameter>>(parameter: P, options?: AranetNotificationOptions): AsyncGenerator<AranetNotificationPage<P>>;
    /** Reviewed interval controls on Aranet4/2 only;fixed-cadence radon/radiation do not inherit them. */
    setMeasurementInterval(minutes: 1 | 2 | 5 | 10): Promise<AranetIntervalReceipt>;
} : {});
export {};
