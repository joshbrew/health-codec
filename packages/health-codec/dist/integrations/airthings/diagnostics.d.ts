import type { AirthingsPackedModel } from './types.js';
export interface AirthingsWaveDiagnostics {
    readonly model: AirthingsPackedModel;
    readonly raw: Uint8Array;
    readonly statusByte: number;
    readonly batteryMillivolts: number;
    readonly batteryVolts: number;
    /** Device-native chip fields only;missing/unreported versions stay null,no inferred chip build/version. */
    readonly versions: {
        readonly msp?: string | null;
        readonly ble?: string | null;
        readonly sub?: string | null;
    };
}
export interface AirthingsSubVersion {
    readonly raw: Uint8Array;
    readonly statusByte: number | null;
    readonly version: string | null;
    readonly outcome: 'reported' | 'unreported' | 'device-error';
}
/** Native6D self-check response. Byte1 is retained without inventing a status/acknowledgement meaning. */
export declare function decodeAirthingsDiagnostics(model: AirthingsPackedModel, input: Uint8Array): AirthingsWaveDiagnostics;
/** Native72 SUB1 response. Unknown/unsupported shapes retain raw and return unreported,not fabricated versions. */
export declare function decodeAirthingsSubVersion(input: Uint8Array): AirthingsSubVersion;
/** Bounded byte-concatenated Wave notification response;strict target length,no repeated concatenation. */
export declare function airthingsWaveAssembler(expectedBytes: number, firstCommand?: number): (bytes: Uint8Array) => Uint8Array | null;
