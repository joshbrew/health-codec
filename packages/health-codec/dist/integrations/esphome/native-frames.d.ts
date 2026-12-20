import type { EsphomeProtobufLimits, EsphomeDecodedProtobuf } from "./native-protobuf.js";
import { esphomeNativeSchemas } from "./native-schema.js";
import type { EsphomeNativeMessageName, EsphomeNativeMessage } from "./native-messages.js";
export type EsphomeNativePacket = {
    readonly type: number;
    readonly payload: Uint8Array;
    /** Owned exact plaintext frame or authenticated/decrypted Noise data body,as indicated by format. Never asserts ciphertext authentication itself. */ readonly bytes: Uint8Array;
    readonly format: "plaintext" | "noise-data";
    readonly trailing: Uint8Array;
};
export type EsphomeNativeWireMessageName = {
    [N in EsphomeNativeMessageName]: Schemas[N] extends {
        readonly id: number;
    } ? N : never;
}[EsphomeNativeMessageName];
export type EsphomeKnownNativePacket = {
    [N in EsphomeNativeWireMessageName]: {
        readonly kind: "message";
        readonly name: N;
        readonly message: EsphomeDecodedProtobuf<N>;
        readonly packet: EsphomeNativePacket;
    };
}[EsphomeNativeWireMessageName];
export interface EsphomeUnknownNativePacket {
    readonly kind: "unknown";
    readonly type: number;
    readonly packet: EsphomeNativePacket;
}
export interface EsphomeNativeFrameOptions {
    readonly format: "plaintext" | "noise";
    /** Complete payload default65,535,max1MiB;Noise always max65,535. */ readonly maxPayloadBytes?: number;
    /** Per push default1MiB,max8MiB. */ readonly maxChunkBytes?: number;
}
export interface EsphomeNoiseFrame {
    readonly format: "noise";
    readonly bytes: Uint8Array;
    readonly payload: Uint8Array;
}
type Schemas = typeof esphomeNativeSchemas;
export declare function esphomeNativeMessageId<N extends EsphomeNativeMessageName>(name: N): Schemas[N] extends {
    readonly id: infer I;
} ? I : undefined;
export declare function esphomeNativeMessageName(id: number): EsphomeNativeWireMessageName | undefined;
/** Dispatch by pinned ID,keeping unknown future IDs opaque and owned. A codec does not authorize requests or infer their device feature availability. */
export declare function decodeEsphomeNativePacket(packet: EsphomeNativePacket, options?: EsphomeProtobufLimits): EsphomeKnownNativePacket | EsphomeUnknownNativePacket;
/** One incremental framing cursor. Noise outputs are opaque encrypted/handshake frames;this decoder performs no handshake,crypto,network I/O or protocol fallback. Consume the iterator before its input may be reused. */
export declare function createEsphomeNativeFrameDecoder<const F extends "plaintext" | "noise">(input: EsphomeNativeFrameOptions & {
    readonly format: F;
}): Readonly<{
    push(chunk: Uint8Array): Generator<F extends "noise" ? EsphomeNoiseFrame : EsphomeNativePacket>;
    /** EOF must be at a frame boundary. Partial headers/bodies are protocol failures. */ finish(): void;
    /** Discard partial bytes on intentional source cancellation. Idempotent. */ close(): void;
    stats(): Readonly<{
        closed: boolean;
        failed: boolean;
        pendingBytes: number;
        capacityBytes: number;
        expectedPayloadBytes: number | undefined;
    }>;
}>;
export declare function encodeEsphomePlaintextPacket(type: number, payload: Uint8Array): Uint8Array;
/** Envelope only;payload may be client/server hello,handshake or authenticated ciphertext. No encryption is applied by this helper. */
export declare function encodeEsphomeNoiseFrame(payload: Uint8Array): Uint8Array;
/** Encode the body that an authenticated Noise cipher must encrypt. Ciphertext plus its16-byte tag must fit the outer uint16 length,so data max65,515bytes. */
export declare function encodeEsphomeNoiseData(type: number, payload: Uint8Array): Uint8Array;
/** Call only after authenticated decryption. Native declared payload length controls dispatch;any trailing native padding is retained separately. This function cannot verify authentication. */
export declare function decodeEsphomeNoiseData(input: Uint8Array): EsphomeNativePacket;
export declare function encodeEsphomeNativeMessage<N extends EsphomeNativeMessageName>(name: N, data: EsphomeNativeMessage<N>, format: "plaintext" | "noise-data", limits?: EsphomeProtobufLimits): Uint8Array;
export {};
