/** Documented 2019 OpenSignals TCP configuration reply; not a claim of a live client or inferred stream schema. */
export interface OpenSignalsDeviceConfig {
    readonly deviceName: string;
    readonly sensorChannels: readonly string[];
    readonly deviceConnect: string;
    readonly isBLE: boolean;
    readonly digitalChannels: readonly number[];
    readonly resolution: number;
    readonly packetLoss: number;
    readonly selected: 0 | 1;
    readonly digitalDir: readonly number[];
    readonly activeChannels: readonly (0 | 1)[];
    readonly samplingFreq: number;
    readonly fwVersion: number;
    readonly deviceType: string;
    readonly labelChannels: readonly string[];
    readonly smoothChannels: readonly number[];
    readonly customChannels: readonly (readonly [number, number, string])[];
    readonly hwVersion: string | number | null;
    readonly productID: number;
    readonly [nativeField: string]: unknown;
}
export type OpenSignalsReturnCode = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type OpenSignalsReply<T> = {
    readonly returnCode: 0;
    readonly returnData: T;
} | {
    readonly returnCode: Exclude<OpenSignalsReturnCode, 0>;
    readonly returnData: string;
};
export type OpenSignalsDeviceList = Readonly<Record<string, string>>;
