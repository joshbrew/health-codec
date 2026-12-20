import { UnisensError, type UnisensSource, type UnisensOptions, type UnisensRecording, type UnisensInput } from "./types.js";
export declare const unisensFailure: (e: unknown) => UnisensError;
/** Explicit browser inputs;Uint8Array files snapshot on first access,Blob inputs remain lazy immutable ranges. No file picker/network call. */
export declare function unisensFiles(header: UnisensInput, files: Readonly<Record<string, UnisensInput>>): UnisensSource;
/** Immediate owned recording with cancellable readiness. Custom file sources must honor exact owned ranges;no resources are opened on module import. */
export declare function createUnisens(source: UnisensSource | ((signal: AbortSignal) => UnisensSource | Promise<UnisensSource>), input?: UnisensOptions): UnisensRecording;
export declare function openUnisens(source: UnisensSource, options?: UnisensOptions): Promise<UnisensRecording>;
