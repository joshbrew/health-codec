import type { Json } from '../../../cloud/types.js';
export interface WithingsRawChannels {
    readonly formatVersion: 2;
    readonly deviceId: string;
    readonly sensorName: string;
    readonly firmwareVersion: number;
    readonly sensorType: 1 | 2;
    /** Vendor nominal rate only. Integer-second timestamps do not establish uniform sample timing. */
    readonly nominalSampleRateHz: 24.824;
    readonly ids: readonly string[];
    readonly timestampSeconds: Float64Array;
    readonly channels: Readonly<Record<string, {
        readonly values: Float64Array;
        readonly unit: 'count' | 'g' | 'uA';
    }>>;
    readonly auxiliary: Readonly<Record<string, Json>>;
}
/** Decode only the documented format-2 JSON packet. Ingestion retains all other formats untouched. */
export declare function decodeWithingsRawPacket(packet: Json, options?: {
    readonly units?: 'native' | 'physical';
}): WithingsRawChannels;
