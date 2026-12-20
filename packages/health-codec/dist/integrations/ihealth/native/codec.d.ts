import type { IHealthSdkModel, IHealthSdkNativeEvent, IHealthSdkPacketKind, IHealthSdkValueMap, IHealthSdkPlatform } from './types.js';
export declare function copyIHealthSdkEvent(input: unknown, maxBytes: number): {
    native: IHealthSdkNativeEvent;
    bytes: number;
};
/** Compile field/action dispatch once per session;hot packet paths do not rebuild profile tables or action arrays. */
export declare function createIHealthSdkDecoder<M extends IHealthSdkModel>(model: M, profile: Readonly<Record<string, unknown>>, maxRecords: number, platform: IHealthSdkPlatform): (native: IHealthSdkNativeEvent) => {
    kind: IHealthSdkPacketKind;
    values: IHealthSdkValueMap[M];
    records?: {
        values: IHealthSdkValueMap[M];
        native: IHealthSdkNativeEvent;
    }[] | undefined;
};
