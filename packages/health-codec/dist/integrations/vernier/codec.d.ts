import { type GoDirectCommand, type GoDirectCommands, type GoDirectPacket, type GoDirectFrame, type GoDirectReply } from "./types.js";
export declare const goDirectProtocol: {
    readonly service: "d91714ef-28b9-4f91-ba16-f0d9a604f112";
    readonly command: "f4bf14a6-c7d5-4b6d-8aa8-df1a7c83adcb";
    readonly response: "b41e6675-a329-40e0-aa01-44d2f444babe";
    readonly vendorId: 2295;
    readonly productId: 16;
};
export declare const goDirectCommands: {
    readonly getStatus: 16;
    readonly startMeasurements: 24;
    readonly stopMeasurements: 25;
    readonly initialize: 26;
    readonly setPeriod: 27;
    readonly getSensorInfo: 80;
    readonly getAvailableSensors: 81;
    readonly disconnect: 84;
    readonly getInfo: 85;
    readonly getDefaultSensors: 86;
};
export declare const goDirectInteger: (n: number, min?: number, max?: number) => number;
export declare function goDirectBytes(input: Uint8Array, max?: number): Uint8Array<ArrayBuffer>;
export declare function goDirectChannels(mask: number): number[];
export declare function goDirectMask(channels: readonly number[]): number;
/** Explicit command arguments;period is uint32 microseconds. Counter is supplied by one owning session. */
export declare function encodeGoDirectCommand<K extends GoDirectCommand>(key: K, input: GoDirectCommands[K], counter: number): Uint8Array;
/** Full framed response. Incoming checksum semantics are not asserted by the pinned references;the entire header is retained. */
export declare function decodeGoDirectPacket(input: Uint8Array): GoDirectPacket;
/** Bounded incremental frame assembly. O(total bytes),255-byte scratch,no per-fragment concatenation;does not guess resynchronization after corruption. */
export declare function createGoDirectDecoder(): {
    feed(input: Uint8Array, emit: (packet: GoDirectPacket) => void): void;
    finish(): void;
    readonly pendingBytes: number;
    pendingFrame(): Uint8Array<ArrayBuffer>;
};
/** All source-defined metadata fields,including uint64 period and native spare/enum values;trailing contract extensions fail explicitly. */
export declare function decodeGoDirectReply<K extends GoDirectCommand>(key: K, frame: GoDirectFrame): GoDirectReply<K>;
