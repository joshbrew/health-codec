import type { EsphomeSseFrame } from "./event-types.js";
/** Stateful WHATWG-style UTF8 SSE decoder. One active push iterator;raw bytes/comments/line endings remain owned and exact. EOF discards an unterminated event. No retry/reconnect/network behavior is installed. */
export declare function createEsphomeSseDecoder(maxFrameBytes?: number): Readonly<{
    push(chunk: Uint8Array): Generator<EsphomeSseFrame>;
    finish(): readonly EsphomeSseFrame[];
}>;
