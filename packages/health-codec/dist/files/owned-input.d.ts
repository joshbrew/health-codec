import { type BinaryFileSource } from "./binary.js";
import { type OwnedInputOptions } from "../api/owned-input.js";
/** File-specific input/error policy over the canonical structural owner;paths are never interpreted. */
export interface OwnedFileInput<Payload = Uint8Array | Blob | BinaryFileSource> {
    readonly input: Payload;
    readonly close?: () => unknown | Promise<unknown>;
}
export declare function createOwnedFileSession<Input, State, Payload = OwnedFileInput["input"]>(input: Input, configuration: OwnedInputOptions<Input, State, Payload>, signal: AbortSignal): Readonly<{
    ready: Promise<void>;
    readonly cleanupConfirmed: boolean;
    readonly closed: boolean;
    state: () => NonNullable<State>;
    run: <T>(operation: (state: State, signal: AbortSignal) => Promise<T>) => Promise<T>;
    close: () => Promise<{
        readonly forced: boolean;
    }>;
}>;
