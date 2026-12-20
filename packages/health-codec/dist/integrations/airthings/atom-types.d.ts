import type { SourceIdentity } from '../../core/index.js';
import type { AirthingsSessionOptions } from './session.js';
export type AirthingsAtomModel = 'wave-enhance-eu' | 'wave-enhance-us' | 'corentium-home2';
/** Bounded definite CBOR values. Unknown fields remain native Map entries,never object prototypes. */
export type AirthingsAtomValue = number | bigint | string | boolean | null | Uint8Array | AirthingsAtomValue[] | Map<AirthingsAtomValue, AirthingsAtomValue>;
export type AirthingsAtomPath = '29999/0/31012' | '17/0/31100';
export interface AirthingsAtomWire {
    readonly message: Uint8Array;
    readonly fragments: readonly Uint8Array[];
}
/** Absence,device null,invalid numeric range and zero are distinct. No manufactured reading for absent fields. */
export type AirthingsAtomQuantity<U extends string> = {
    readonly present: false;
    readonly value: undefined;
    readonly unit: U;
} | {
    readonly present: true;
    readonly raw: number | null;
    readonly value: number | null;
    readonly unit: U;
    readonly valid: boolean;
    readonly reason?: 'device-null' | 'range';
};
interface AtomBase<M extends AirthingsAtomModel> {
    readonly model: M;
    readonly temperature: AirthingsAtomQuantity<'degC'>;
    readonly humidity: AirthingsAtomQuantity<'%'>;
    readonly batteryVoltage: AirthingsAtomQuantity<'V'>;
    /** Native TIM has no established epoch/unit contract here. It is never a host/acquisition timestamp. */
    readonly nativeTime: AirthingsAtomValue | undefined;
    readonly raw: {
        readonly values: ReadonlyMap<AirthingsAtomValue, AirthingsAtomValue>;
        readonly wire: AirthingsAtomWire;
    };
}
export interface AirthingsEnhanceCurrent<M extends 'wave-enhance-eu' | 'wave-enhance-us' = 'wave-enhance-eu' | 'wave-enhance-us'> extends AtomBase<M> {
    readonly co2: AirthingsAtomQuantity<'ppm'>;
    readonly voc: AirthingsAtomQuantity<'ppb'>;
    readonly pressure: AirthingsAtomQuantity<'hPa'>;
    readonly illuminance: AirthingsAtomQuantity<'lux'>;
    /** Native NOI scalar. No dBA,frequency weighting or audio waveform contract inferred. */
    readonly noise: AirthingsAtomQuantity<'native'>;
}
export interface AirthingsCorentiumCurrent extends AtomBase<'corentium-home2'> {
    readonly radon1Day: AirthingsAtomQuantity<'Bq/m3'>;
    readonly radon7Days: AirthingsAtomQuantity<'Bq/m3'>;
    readonly radon30Days: AirthingsAtomQuantity<'Bq/m3'>;
    readonly radon1Year: AirthingsAtomQuantity<'Bq/m3'>;
}
export type AirthingsAtomCurrent<M extends AirthingsAtomModel = AirthingsAtomModel> = M extends 'corentium-home2' ? AirthingsCorentiumCurrent : AirthingsEnhanceCurrent<Extract<M, 'wave-enhance-eu' | 'wave-enhance-us'>>;
export interface AirthingsAtomReading<M extends AirthingsAtomModel = AirthingsAtomModel> {
    readonly source: Readonly<SourceIdentity>;
    readonly receivedTimeMs: number;
    readonly sequence: number;
    readonly current: AirthingsAtomCurrent<M>;
}
export interface AirthingsAtomConnectivity {
    readonly rawCode: number;
    readonly mode: 'not-configured' | 'smartlink' | 'bluetooth' | 'unknown';
    readonly wire: AirthingsAtomWire;
}
export interface AirthingsAtomOptions<M extends AirthingsAtomModel = AirthingsAtomModel> extends AirthingsSessionOptions {
    readonly model: M;
    /** Required host-observed service containing Atom command/notify. Manufacturer enumerates services;no universal service placement is assumed. */
    readonly service: string;
    readonly bluetoothReady?: boolean;
}
export interface AirthingsAtomProfile<M extends AirthingsAtomModel = AirthingsAtomModel> {
    readonly model: M;
    readonly modelCode: string;
    readonly service: string;
    readonly command: string;
    readonly notify: string;
    readonly referenceMinimumFirmware: string;
    readonly identity: 'native-model-code-not-authenticated';
    readonly historyImplemented: false;
    readonly cloudImplemented: false;
}
export interface AirthingsAtomConnection<M extends AirthingsAtomModel = AirthingsAtomModel> {
    readonly closed: boolean;
    readonly ready: Promise<void>;
    readonly source: Readonly<SourceIdentity>;
    readonly profile: AirthingsAtomProfile<M>;
    /** Demand-only latest values. Missing fields stay explicit;connectivity is a separate optional request. */
    current(): Promise<AirthingsAtomReading<M>>;
    /** Read-only native connectivity mode;does not switch SmartLink/Bluetooth or configure the device. */
    connectivity(): Promise<AirthingsAtomConnectivity>;
    information(field: 'model' | 'serial' | 'firmware' | 'hardware' | 'manufacturer'): Promise<{
        readonly field: string;
        readonly value: string;
        readonly raw: Uint8Array;
    }>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export {};
