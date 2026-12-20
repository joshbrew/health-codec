export type SensorContact = 'detected' | 'not-detected' | 'not-supported';
export interface HeartRateMeasurement {
    /** Beats per minute, as reported by the sensor. */
    hr: number;
    /** Host receipt time in Unix milliseconds, NOT a device/beat acquisition timestamp. */
    timestamp: number;
    /** Milliseconds, in the order supplied by the sensor; empty when absent. */
    rrIntervalsMs: Float64Array;
    sensorContact: SensorContact;
    /** Accumulated kilojoules; absent when this packet does not contain energy data. */
    energyExpendedKj?: number;
}
/**
 * Bluetooth Heart Rate Measurement (0x2A37). O(packet length), no history or raw
 * buffer retention. Usable in browsers, workers, Node and native bridges.
 */
export declare function decodeHeartRateMeasurement(data: DataView, timestamp?: number): HeartRateMeasurement;
