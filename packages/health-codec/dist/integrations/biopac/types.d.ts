import type { HealthPayload } from "../../api/types.js";
export type BiopacChannelType = "analog" | "digital" | "calc";
export interface BiopacChannel {
    readonly type: BiopacChannelType;
    /** Zero-based native channel, not an inferred sensor identity. */ readonly index: number;
}
export interface BiopacDataType {
    readonly type: "short" | "float" | "double";
    readonly endian: "little" | "big";
    readonly [nativeField: string]: unknown;
}
export interface BiopacScaling {
    /** Native short conversion: sample*scale+offset. Not applied to RPC doubles. */ readonly scale: number;
    readonly offset: number;
    readonly [nativeField: string]: unknown;
}
export interface BiopacLatestValue {
    readonly channel: BiopacChannel;
    readonly value: number;
    readonly [nativeField: string]: unknown;
}
/** Ordered typed source tree, including scalar spellings. Full original XML is retained alongside it. */
export type BiopacXmlValue = {
    readonly type: "int" | "double";
    readonly value: number;
    readonly lexical: string;
} | {
    readonly type: "boolean";
    readonly value: boolean;
    readonly lexical: string;
} | {
    readonly type: "string" | "dateTime.iso8601";
    readonly value: string;
} | {
    readonly type: "base64";
    readonly value: Uint8Array;
    readonly lexical: string;
} | {
    readonly type: "array";
    readonly value: readonly BiopacXmlValue[];
} | {
    readonly type: "struct";
    readonly members: readonly {
        readonly name: string;
        readonly value: BiopacXmlValue;
    }[];
};
export interface BiopacRpcRaw {
    readonly method: string;
    readonly xml: string;
    readonly value: BiopacXmlValue;
    readonly kind: "success" | "fault";
}
export type BiopacReply<Data> = HealthPayload<Data, BiopacRpcRaw>;
export interface BiopacRequestOptions {
    readonly signal?: AbortSignal;
}
export declare class BiopacError extends Error {
    readonly code: "input" | "format" | "capacity" | "fault" | "transport" | "http" | "busy" | "closed" | "aborted" | "deadline" | "ownership";
    readonly detail?: {
        readonly raw?: BiopacRpcRaw;
        readonly faultCode?: number;
        readonly faultString?: string;
        readonly httpStatus?: number;
        readonly outcome?: "unknown";
    } | undefined;
    constructor(code: "input" | "format" | "capacity" | "fault" | "transport" | "http" | "busy" | "closed" | "aborted" | "deadline" | "ownership", detail?: {
        readonly raw?: BiopacRpcRaw;
        readonly faultCode?: number;
        readonly faultString?: string;
        readonly httpStatus?: number;
        readonly outcome?: "unknown";
    } | undefined);
}
/** NDT reference §§ 6.2.2–6.2.5;32 native methods. No source hardware/version/graph identity is inferred from these calls. */
export interface BiopacMethods {
    /** Native model code;2009 reference lists 0/100/150/35/45. Unknown newer numeric codes are retained. */
    getMPUnitType: {
        args: [];
        result: number;
    };
    /** Enabled zero-based native indices for analog/digital/calc. They do not identify sensor meaning. */
    getEnabledChannels: {
        args: [type: BiopacChannelType];
        result: readonly number[];
    };
    /** Double scale/offset for native short samples. Does not scale RPC doubles; unsupported channels fault. */
    getChannelScaling: {
        args: [channel: BiopacChannel];
        result: BiopacScaling;
    };
    /** Native base Hz. Individual channel Hz is base/divider; not a source timestamp. */
    getSamplingRate: {
        args: [];
        result: number;
    };
    /** Native integer divider. Per-channel Hz is getSamplingRate()/divider; no source clock is returned. */
    getDownsamplingDivider: {
        args: [channel: BiopacChannel];
        result: number;
    };
    /** Native single interleaved connection or multiple per-channel connections. */
    getDataConnectionMethod: {
        args: [];
        result: "single" | "multiple";
    };
    /** Subsequent acquisitions;0 success/nonzero native code, or XML-RPC fault. No retry. */
    changeDataConnectionMethod: {
        args: [method: "single" | "multiple"];
        result: number;
    };
    /** Destination hostname for binary delivery. Empty means the most recent control client. */
    getDataConnectionHostname: {
        args: [];
        result: string;
    };
    /** Empty destination means most recently connected client. Does not start acquisition. */
    changeDataConnectionHostname: {
        args: [hostname: string];
        result: number;
    };
    /** Selected binary-delivery transport; does not create a receiver. */
    getTransportType: {
        args: [];
        result: "tcp" | "udp";
    };
    /** Explicit native tcp/udp delivery setting; integer acknowledgement, not a receiver startup. */
    changeTransportType: {
        args: [transport: "tcp" | "udp"];
        result: number;
    };
    /** Configured fixed datagram bytes, including the eight-byte UDP header. */
    getUDPPacketSize: {
        args: [];
        result: number;
    };
    /** Explicit fixed UDP datagram bytes. Local bounds 8..65507 do not establish vendor/model support. */
    setUDPPacketSize: {
        args: [bytes: number];
        result: number;
    };
    /** Native boolean broadcast setting, not inferred from destination address. */
    getUDPBroadcastEnabled: {
        args: [];
        result: boolean;
    };
    /** Explicit native broadcast setting. No discovery/broadcast is performed by this client. */
    changeUDPBroadcastEnabled: {
        args: [enabled: boolean];
        result: number;
    };
    /** Configured single-stream destination port; does not bind a local listener. */
    getSingleConnectionModePort: {
        args: [];
        result: number;
    };
    /** Explicit single-stream destination port 1..65535; no listener is started. */
    changeSingleConnectionModePort: {
        args: [port: number];
        result: number;
    };
    /** Whether binary data delivery is enabled for the selected channel. */
    getDataDeliveryEnabled: {
        args: [channel: BiopacChannel];
        result: boolean;
    };
    /** Explicit binary channel delivery setting; applies at the next acquisition. */
    changeDataDeliveryEnabled: {
        args: [channel: BiopacChannel, enabled: boolean];
        result: number;
    };
    /** Whether latest-value tracking is enabled for the selected channel. */
    getMostRecentSampleValueDeliveryEnabled: {
        args: [channel: BiopacChannel];
        result: boolean;
    };
    /** Explicit latest-value tracking setting; applies at the next acquisition. No acquisition is started. */
    changeMostRecentSampleValueDeliveryEnabled: {
        args: [channel: BiopacChannel, enabled: boolean];
        result: number;
    };
    /** Configured per-channel destination port for multiple-connection mode. */
    getDataConnectionPort: {
        args: [channel: BiopacChannel];
        result: number;
    };
    /** Explicit per-channel destination port 1..65535; no local socket is bound. */
    changeDataConnectionPort: {
        args: [channel: BiopacChannel, port: number];
        result: number;
    };
    /** Native binary short/float/double and little/big endian format. RPC values always remain doubles. */
    getDataType: {
        args: [channel: BiopacChannel];
        result: BiopacDataType;
    };
    /** Unsupported type/channel combinations produce native faults; no conversion or fallback. */
    changeDataType: {
        args: [channel: BiopacChannel, format: BiopacDataType];
        result: number;
    };
    /** Explicit trailing-data keepalive seconds. Native default 0 can drop trailing data; no reconnect is attempted. */
    setDataConnectionTimeoutSec: {
        args: [seconds: number];
        result: number;
    };
    /** Most recent double only. Channel tracking and acquisition must already be enabled; no sample index/time/age is returned. */
    getMostRecentSampleValue: {
        args: [channel: BiopacChannel];
        result: number;
    };
    /** One request for every tracked native channel. No atomic acquisition timestamp is provided. */
    getMostRecentSampleValueArray: {
        args: [];
        result: readonly BiopacLatestValue[];
    };
    /** Explicit native graph-template load. May block for source UI; changes hardware configuration. No automatic retries. */
    loadTemplate: {
        args: [template: Uint8Array];
        result: number;
    };
    /** True when any AcqKnowledge graph acquires; not proof of a selected graph/participant. */
    getAcquisitionInProgress: {
        args: [];
        result: boolean;
    };
    /** Explicit toggle of frontmost graph; may start configured outputs/stimulation. No automatic calls, retries or toggle-on-close. */
    toggleAcquisition: {
        args: [];
        result: number;
    };
    /** Explicit physical output. Model/graph constraints and reported outcome belong to AcqKnowledge; not retried. */
    setOutputChannel: {
        args: [channel: BiopacChannel, value: number];
        result: number;
    };
}
export type BiopacMethod = keyof BiopacMethods;
export type BiopacReadMethod = Extract<BiopacMethod, `get${string}`>;
export type BiopacClient<Writes extends boolean = false> = {
    readonly closed: boolean;
    /** Most recent bounded native error/fault details; never logged or substituted for an acknowledgement. */ readonly lastFailure: BiopacError | undefined;
    close(): Promise<{
        readonly forced: boolean;
    }>;
    stats(): Readonly<{
        requests: number;
        delivered: number;
        faults: number;
        pending: boolean;
    }>;
} & BiopacCalls<BiopacReadMethod> & ([Writes] extends [true] ? BiopacCalls<Exclude<BiopacMethod, BiopacReadMethod>> : {});
type BiopacCallMap = {
    readonly [K in keyof BiopacMethods]: (...args: [...BiopacMethods[K]["args"], options?: BiopacRequestOptions]) => Promise<BiopacReply<BiopacMethods[K]["result"]>>;
};
type BiopacCalls<Keys extends BiopacMethod> = Pick<BiopacCallMap, Keys>;
export interface BiopacClientOptions<Writes extends boolean = false> {
    /** Explicit trusted HTTP(S) /RPC2 endpoint. No credentials, query, fragment, redirects, discovery or remote request override. */ readonly url: string;
    readonly fetch?: typeof globalThis.fetch;
    /** Default false. Only explicit true exposes mutating native methods; never invoked automatically. */ readonly allowMutations?: Writes;
    /** Whole call including rate pacing/body/XML; default 5000, max300000ms. */ readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Most-recent data calls only; default 250ms. No timer exists until a caller requests data. */ readonly dataIntervalMs?: number;
    /** Each request/response; default 1MiB, max4MiB. */ readonly maxBytes?: number;
    readonly maxNodes?: number;
    readonly maxDepth?: number;
}
export {};
