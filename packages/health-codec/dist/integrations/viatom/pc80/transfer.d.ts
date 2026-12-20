import type { ViatomPc80Frame } from "./types.js";
import type { ViatomPc80RecordingTransferOptions, ViatomPc80RecordingDownload, ViatomPc80RecordingProgress } from "./native-types.js";
/** Internal one-transfer coordinator. Wire validation/identity/write ownership remain in the native client. */
export declare function pc80RecordingTransfer(input: ViatomPc80RecordingTransferOptions, ops: {
    check(): void;
    fail(e: unknown): void;
    ack(sequence: number): Promise<void>;
    bounded<T>(fn: () => T | Promise<T>): Promise<T>;
    track<T>(p: Promise<T>): Promise<T>;
}): {
    start(frame: ViatomPc80Frame): void;
    push(frame: ViatomPc80Frame, receivedTimeMs: number): void;
    progress(): ViatomPc80RecordingProgress;
    read(signal?: AbortSignal): Promise<ViatomPc80RecordingDownload>;
    close(error: unknown): void;
};
