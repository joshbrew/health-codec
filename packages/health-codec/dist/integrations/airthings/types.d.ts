import type { DeviceBluetooth, DeviceHandle } from '../../transports/bluetooth/types.js';
import type { SourceIdentity } from '../../core/index.js';
/** Selected Wave layouts;Atom/View/Hub/Renew are not inferred from Bluetooth availability. */
export type AirthingsWaveModel = 'wave-gen1' | 'wave-mini' | 'wave-plus' | 'wave-radon';
export type AirthingsPackedModel = Exclude<AirthingsWaveModel, 'wave-gen1'>;
export { AirthingsError } from './error.js';
export type { AirthingsCode } from './error.js';
/** Original unsigned wire bits survive even when interpreted as signed/offset temperature.
 * valid means the selected wire/range/dependency checks passed,not calibration or medical validity. */
export interface AirthingsQuantity<U extends string> {
    readonly raw: number;
    readonly value: number | null;
    readonly unit: U;
    readonly valid: boolean;
    readonly reason?: 'not-available' | 'range' | 'missing-humidity';
}
interface WaveBase<M extends AirthingsWaveModel> {
    readonly model: M;
    readonly temperature: AirthingsQuantity<'degC'>;
    readonly humidity: AirthingsQuantity<'%'>;
}
export interface AirthingsWavePlusCurrent extends WaveBase<'wave-plus'> {
    readonly raw: Uint8Array;
    readonly sensorVersion: 1;
    readonly illuminancePercent: AirthingsQuantity<'%'>;
    readonly radonShortTerm: AirthingsQuantity<'Bq/m3'>;
    readonly radonLongTerm: AirthingsQuantity<'Bq/m3'>;
    readonly pressure: AirthingsQuantity<'hPa'>;
    readonly co2: AirthingsQuantity<'ppm'>;
    readonly voc: AirthingsQuantity<'ppb'>;
}
export interface AirthingsWaveRadonCurrent extends WaveBase<'wave-radon'> {
    readonly raw: Uint8Array;
    readonly sensorVersion: 1;
    readonly illuminancePercent: AirthingsQuantity<'%'>;
    readonly radonShortTerm: AirthingsQuantity<'Bq/m3'>;
    readonly radonLongTerm: AirthingsQuantity<'Bq/m3'>;
}
export interface AirthingsWaveMiniCurrent extends WaveBase<'wave-mini'> {
    readonly raw: Uint8Array;
    readonly illuminancePercent: AirthingsQuantity<'%'>;
    readonly pressure: AirthingsQuantity<'hPa'>;
    readonly voc: AirthingsQuantity<'ppb'>;
}
export type AirthingsGen1Field = 'temperature' | 'humidity' | 'radonShortTerm' | 'radonLongTerm' | 'calendar' | 'lightMotion';
/** Device calendar fields have no UTC offset/timezone contract. Zero/unknown fields remain integers. */
export interface AirthingsCalendar {
    readonly year: number;
    readonly month: number;
    readonly day: number;
    readonly hour: number;
    readonly minute: number;
    readonly second: number;
}
export interface AirthingsGen1LightMotion {
    readonly illuminancePercent: AirthingsQuantity<'%'>;
    /** Native unsigned byte;no published unit,axes,scale or sampling-rate contract is invented. */
    readonly accelerometerCode: number;
}
export type AirthingsGen1Value<F extends AirthingsGen1Field> = F extends 'calendar' ? AirthingsCalendar : F extends 'lightMotion' ? AirthingsGen1LightMotion : AirthingsQuantity<F extends 'temperature' ? 'degC' : F extends 'humidity' ? '%' : 'Bq/m3'>;
export interface AirthingsGen1Result<F extends AirthingsGen1Field = AirthingsGen1Field> {
    readonly field: F;
    readonly raw: Uint8Array;
    readonly value: AirthingsGen1Value<F>;
}
export interface AirthingsGen1Services {
    readonly temperature: string;
    readonly humidity: string;
    readonly radonShortTerm: string;
    readonly radonLongTerm: string;
    readonly calendar?: string;
    readonly lightMotion?: string;
}
export interface AirthingsGen1Observation {
    readonly receivedTimeMs: number;
    readonly raw: Uint8Array;
}
export interface AirthingsGen1Current extends WaveBase<'wave-gen1'> {
    readonly radonShortTerm: AirthingsQuantity<'Bq/m3'>;
    readonly radonLongTerm: AirthingsQuantity<'Bq/m3'>;
    readonly calendar?: AirthingsCalendar;
    readonly lightMotion?: AirthingsGen1LightMotion;
    /** Separate GATT observations,not an atomic packed snapshot. */
    readonly raw: Readonly<Record<Exclude<AirthingsGen1Field, 'calendar' | 'lightMotion'>, AirthingsGen1Observation> & Partial<Record<'calendar' | 'lightMotion', AirthingsGen1Observation>>>;
}
export type AirthingsCurrent<M extends AirthingsWaveModel = AirthingsWaveModel> = M extends 'wave-plus' ? AirthingsWavePlusCurrent : M extends 'wave-radon' ? AirthingsWaveRadonCurrent : M extends 'wave-mini' ? AirthingsWaveMiniCurrent : AirthingsGen1Current;
export interface AirthingsReading<M extends AirthingsWaveModel = AirthingsWaveModel> {
    readonly source: Readonly<SourceIdentity>;
    readonly receivedTimeMs: number;
    readonly sequence: number;
    readonly current: AirthingsCurrent<M>;
}
export interface AirthingsProfile<M extends AirthingsWaveModel = AirthingsWaveModel> {
    readonly model: M;
    readonly modelCode: string;
    readonly service: string;
    readonly characteristic: string;
    readonly gen1Services?: Readonly<AirthingsGen1Services>;
    readonly identity: 'native-model-code-not-authenticated';
    readonly historyImplemented: false;
    readonly atomImplemented: false;
    readonly cloudImplemented: false;
}
export interface AirthingsSetup {
    readonly device?: DeviceHandle;
    readonly bluetooth?: DeviceBluetooth;
    /** Optional host availability hint. False gives guidance before chooser;omission uses the normal explicit setup workflow. */
    readonly bluetoothReady?: boolean;
}
export interface AirthingsBaseOptions<M extends AirthingsWaveModel> extends AirthingsSetup {
    readonly model: M;
    readonly targetUserId: string;
    readonly connectionId: string;
    readonly signal?: AbortSignal;
    readonly clock?: () => number;
    readonly operationTimeoutMs?: number;
    readonly minReadIntervalMs?: number;
    /** Optional native serial fence,10 digits with the selected Wave model prefix. Never used as a cloud user ID. */
    readonly expectedSerial?: string;
}
export type AirthingsOptions<M extends AirthingsWaveModel = AirthingsWaveModel> = AirthingsBaseOptions<M> & ([M] extends ['wave-gen1'] ? {
    readonly gen1Services: AirthingsGen1Services;
    readonly diagnostics?: never;
} : {
    readonly gen1Services?: never;
    readonly diagnostics?: boolean;
});
export interface AirthingsConnectionBase<M extends AirthingsWaveModel = AirthingsWaveModel> {
    readonly closed: boolean;
    readonly ready: Promise<void>;
    readonly profile: AirthingsProfile<M>;
    readonly source: Readonly<SourceIdentity>;
    /** Consumer-driven current read;full sensor/raw fields survive beyond common ambient getters. */
    current(): Promise<AirthingsReading<M>>;
    information(field: 'model' | 'serial' | 'firmware' | 'hardware' | 'manufacturer'): Promise<{
        readonly field: string;
        readonly value: string;
        readonly raw: Uint8Array;
    }>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export type AirthingsConnection<M extends AirthingsWaveModel = AirthingsWaveModel> = AirthingsConnectionBase<M> & ([M] extends [AirthingsPackedModel] ? {
    /** Explicit opt-in diagnostics:true required at setup. Returns native voltage/chip fields;no inferred battery percent. */
    diagnostics(): Promise<import('./diagnostics.js').AirthingsWaveDiagnostics>;
} : {}) & ([M] extends ['wave-plus' | 'wave-radon'] ? {
    /** Read-only SUB version;unsupported shapes retain raw and report unreported. Requires diagnostics:true. */
    subChipVersion(): Promise<import('./diagnostics.js').AirthingsSubVersion>;
} : {});
