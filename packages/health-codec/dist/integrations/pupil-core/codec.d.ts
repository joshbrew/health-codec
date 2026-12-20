import { type MessagePackValue } from '../../codecs/msgpack.js';
import { type PupilCoreMessage } from './models.js';
export declare function coreInteger(n: number, min: number, max: number): number;
export declare function coreText(value: unknown, max?: number): value is string;
export declare function coreObject(v: unknown): asserts v is Record<string, unknown>;
export declare function coreFrames(input: readonly Uint8Array[], maxBytes?: number): readonly Uint8Array<ArrayBuffer>[];
export declare function coreDecodeText(bytes: Uint8Array): string;
/** Decode a complete owned IPC multipart message. Extra video/raw planes stay separate; no media decoder or UTC timestamp is invented. */
export declare function decodePupilCoreMessage(input: readonly Uint8Array[], options?: {
    readonly maxBytes?: number;
    readonly receivedTimeMs?: number;
}): PupilCoreMessage;
/** Snapshot payload and attachments before any async operation. Topic must match metadata when metadata contains it. */
export declare function encodePupilCoreMessage(topic: string, data: Readonly<Record<string, MessagePackValue>>, attachments?: readonly Uint8Array[], maxBytes?: number): readonly Uint8Array[];
