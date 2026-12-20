export type DeviceBytes = Uint8Array | DataView;
export interface DevicePacket {
    kind: 'samples' | 'status' | 'log' | 'unknown';
    stream: string;
    /** Native counts unless the unit explicitly says otherwise. No synthesized wall-clock sample times. */
    samples?: Record<string, Float64Array>;
    units?: Record<string, string>;
    counter?: number;
    deviceTime?: {
        value: number;
        unit: 'firmware-native' | 'ms';
    };
    nominalSampleRateHz?: number;
    metadata: Record<string, unknown>;
    /** Owned copy; preserves undocumented bytes, status fields and original calibration inputs. */
    raw: Uint8Array;
    text?: string;
}
export interface DeviceDecoder {
    decode(input: DeviceBytes): DevicePacket[];
    reset(): void;
}
export interface DecoderSettings {
    /** Legacy HEG/Statechanger BLE delivers one complete text record per notification.
     * Choose line explicitly for firmware that fragments CRLF/LF records across notifications. */
    textFraming?: 'notification' | 'line';
    singleEnded?: boolean;
    max3010xLayout?: 'red-ir' | 'legacy-alternating-pairs';
    adcBits?: 18 | 19 | 24;
    cognixionSigned?: boolean;
    /** Custom firmware decimal fields are ambiguous without their declared widths. */
    environmentDecimals?: {
        temperature: number;
        pressure: number;
        humidity: number;
        pressureIntegerFactor: number;
    };
    /** Current Ganglion firmware sends absolute MSBs; older firmware uses reference + deltas. Required. */
    ganglionMode?: 'msb-absolute' | 'legacy-delta';
    ganglionAux?: 'accelerometer' | 'user';
}
export declare function bytes(input: DeviceBytes): Uint8Array;
export declare function view(input: DeviceBytes): DataView;
export declare function exact(input: DeviceBytes, size: number): DataView;
export declare function int24(v: DataView, at: number): number;
export declare function uint24(v: DataView, at: number): number;
export declare function packet(input: DeviceBytes, stream: string, samples?: Record<string, Float64Array>, metadata?: Record<string, unknown>): DevicePacket;
export declare function arrays(keys: readonly string[], length: number): Record<string, Float64Array>;
export declare function stateless(decode: (input: DeviceBytes) => DevicePacket[]): DeviceDecoder;
