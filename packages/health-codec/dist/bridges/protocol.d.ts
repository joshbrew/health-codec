import type { BridgeBatch, BridgeMessage, BridgeRead } from './types.js';
export declare const MAX_BRIDGE_FRAME_BYTES = 2097152;
/** Match two decoded read frames before sharing the source timestamp array. */
export declare function pairBridgeBatches(raw: BridgeBatch, reply: BridgeMessage): BridgeRead;
export declare function validateBridgeBatch(batch: BridgeBatch): void;
/** A paired continuation can omit the timestamps already carried by the first frame. */
export declare function encodeBridgeMessage(message: BridgeMessage, pairedInput?: BridgeBatch): ArrayBuffer;
/** Supply the first batch of the same pending request when decoding a paired continuation. */
export declare function decodeBridgeMessage(input: ArrayBuffer, pairedInput?: BridgeBatch): BridgeMessage;
/** Pipe framing retains at most one partial frame; binary payload views share the completed frame. */
export declare class BridgeFrameDecoder {
    private header;
    private used;
    private frame;
    feed(chunk: Uint8Array, received: (frame: ArrayBuffer) => void): void;
    finish(): void;
}
