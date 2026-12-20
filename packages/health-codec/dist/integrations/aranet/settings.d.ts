import { type AranetModel } from './types.js';
export interface AranetState<M extends AranetModel = AranetModel> {
    readonly model: M;
    readonly raw: Uint8Array;
    readonly nativeFlags: number;
    readonly nativeOptions: number;
    readonly bluetoothRange: 'normal' | 'extended';
    readonly smartHomeEnabled: boolean;
    readonly loraEnabled: boolean;
    readonly buzzer: 'unavailable' | 'off' | 'on' | 'once' | 'each';
    /** Display setting only;does not rescale current/history wire values. */
    readonly temperatureDisplayUnit: 'degC' | 'degF' | null;
    readonly calibrationState: 'inactive' | 'in-progress' | 'end-request' | 'error' | null;
    readonly calibrationProgress: number | null;
    readonly automaticCalibration: boolean | null;
    readonly warningPreset: 'ISO' | 'custom' | null;
    readonly pulseBeep: boolean | null;
    readonly radiationDisplayUnit: 'Sv' | 'rem' | null;
    readonly radonDisplayUnit: 'Bq/m3' | 'pCi/L' | null;
}
export interface AranetInterval {
    readonly seconds: number;
    readonly raw: Uint8Array;
}
export interface AranetSettings<M extends AranetModel = AranetModel> {
    readonly state: AranetState<M>;
    readonly interval: AranetInterval;
}
export interface AranetSettingReceipt<M extends AranetModel, K extends 'bluetoothRange' | 'smartHomeEnabled'> {
    readonly setting: K;
    readonly requested: K extends 'bluetoothRange' ? 'normal' | 'extended' : boolean;
    readonly command: Uint8Array;
    readonly previous: AranetState<M>;
    readonly observed: AranetState<M>;
    /** Readback equality,not a device acknowledgement or physical behavior guarantee. False is returned without retry/rollback. */
    readonly verified: boolean;
}
export interface AranetIntervalReceipt {
    readonly setting: 'measurementInterval';
    readonly requestedMinutes: 1 | 2 | 5 | 10;
    readonly command: Uint8Array;
    readonly previous: AranetInterval;
    readonly observed: AranetInterval;
    readonly verified: boolean;
}
/** Model-tagged sensor-state bytes. Unknown flags/tail stay raw;no unsupported setting writes are inferred. */
export declare function decodeAranetState<M extends AranetModel>(model: M, input: Uint8Array): AranetState<M>;
/** Only the reviewed native commands;no arbitrary register/calibration/reset/DFU command builder. */
export declare function aranetSettingCommand(setting: 'bluetoothRange', value: 'normal' | 'extended'): Uint8Array;
export declare function aranetSettingCommand(setting: 'smartHomeEnabled', value: boolean): Uint8Array;
export declare function aranetSettingCommand(setting: 'measurementInterval', value: 1 | 2 | 5 | 10): Uint8Array;
