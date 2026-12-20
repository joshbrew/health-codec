import type { DecoderSettings, DeviceDecoder } from './types.js';
export interface DeviceBleStream {
    service: string;
    characteristic: string;
    delivery: 'packet' | 'line' | 'freeeeg16';
}
export interface DeviceProfile {
    readonly id: string;
    readonly ble?: {
        readonly namePrefix?: string;
        readonly streams: Readonly<Record<string, DeviceBleStream>>;
        readonly write?: {
            service: string;
            characteristic: string;
            chunkBytes?: number;
        };
    };
    readonly serial?: {
        readonly baudRate: number;
        readonly framing: 'line' | 'cyton' | 'freeeeg16' | 'freeeeg32' | 'freeeeg128' | 'nrf5x' | 'peanut-code3';
    };
    readonly reads?: Readonly<Record<string, {
        service: string;
        characteristic: string;
    }>>;
    readonly commands?: {
        readonly start?: Uint8Array;
        readonly startBle?: Uint8Array;
        readonly stop?: Uint8Array;
    };
    createDecoder(stream: string, settings?: DecoderSettings): DeviceDecoder;
}
