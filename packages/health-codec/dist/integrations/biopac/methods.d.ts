import { type BiopacMethod, type BiopacRpcRaw } from "./types.js";
type Parameter = "channel" | "channelType" | "connection" | "transport" | "hostname" | "bool" | "port" | "bytes" | "seconds" | "format" | "template" | "double";
type Result = "int" | "double" | "bool" | "string" | "connection" | "transport" | "indices" | "scaling" | "format" | "latest";
/** Exact case-sensitive methods in the public NDT reference; no discovery, extra endpoints or method guessing. */
export declare const biopacMethods: Readonly<{
    getMPUnitType: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    getEnabledChannels: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    getChannelScaling: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    getSamplingRate: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    getDownsamplingDivider: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    getDataConnectionMethod: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    changeDataConnectionMethod: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    getDataConnectionHostname: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    changeDataConnectionHostname: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    getTransportType: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    changeTransportType: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    getUDPPacketSize: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    setUDPPacketSize: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    getUDPBroadcastEnabled: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    changeUDPBroadcastEnabled: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    getSingleConnectionModePort: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    changeSingleConnectionModePort: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    getDataDeliveryEnabled: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    changeDataDeliveryEnabled: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    getMostRecentSampleValueDeliveryEnabled: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    changeMostRecentSampleValueDeliveryEnabled: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    getDataConnectionPort: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    changeDataConnectionPort: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    getDataType: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    changeDataType: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    setDataConnectionTimeoutSec: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    getMostRecentSampleValue: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    getMostRecentSampleValueArray: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    loadTemplate: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    getAcquisitionInProgress: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    toggleAcquisition: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
    setOutputChannel: Readonly<{
        parameters: readonly Parameter[];
        result: Result;
        mutates: boolean;
    }>;
}>;
/** Native arguments are snapshotted before the first await; request serialization never retains a caller's Buffer view. */
export declare function encodeBiopacCall(method: BiopacMethod, args: readonly unknown[], options?: {
    readonly maxBytes?: number;
}): string;
/** Exact expected native tags are checked, not coerced. Unknown structured members survive in both data and raw XML/tree. */
export declare function biopacResult(method: BiopacMethod, raw: BiopacRpcRaw): unknown;
export {};
