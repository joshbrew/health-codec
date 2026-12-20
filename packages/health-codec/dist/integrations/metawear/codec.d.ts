import { type MetaWearContext, type MetaWearPacket } from "./types.js";
export declare const metaWearProtocol: Readonly<{
    service: "326a9000-85cb-9195-d9dd-464cfbbae75a";
    command: "326a9001-85cb-9195-d9dd-464cfbbae75a";
    response: "326a9006-85cb-9195-d9dd-464cfbbae75a";
    maxWriteBytes: 20;
    maxNotifyBytes: 20;
}>;
export declare const metaWearDiscovery: readonly number[];
export declare const metaWearFusionOutputs: readonly ["correctedAccelerometer", "correctedGyroscope", "correctedMagnetometer", "quaternion", "euler", "gravity", "linearAcceleration"];
export declare function metaWearInteger(n: number, min?: number, max?: number): number;
/** Native single ATT command;register includes its read/silent flags. No splitting/coalescing. */
export declare function encodeMetaWearRegister(module: number, register: number, data?: Uint8Array): Uint8Array;
/** Pure worker-safe decoder. Copies at most20 wire bytes once;IEEE float words and unknown payloads survive in raw. No timestamps or lost-sample estimates invented. */
export declare function decodeMetaWearPacket(input: Uint8Array, context?: MetaWearContext): MetaWearPacket;
