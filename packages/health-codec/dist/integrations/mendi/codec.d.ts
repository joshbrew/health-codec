import type { MendiDecodeOptions, MendiMessageKind, MendiPacket } from "./types.js";
/** Decode exactly one already-framed V4 characteristic value; this function never opens a radio or sends commands.
 * @param kind Explicit characteristic/message kind. A diagnostics payload is never guessed to be optical data.
 * @param bytes Complete native protobuf value. Copied once after capacity validation; no input alias is retained.
 * @param options Packet and aggregate field limits. No reassembly, implicit timestamps or sampling rate.
 * @returns Typed proto3 values plus encoded presence, all ordered fields and original owned bytes. Scalar duplicates use the last value; nested ADC duplicates merge. Nonfinite float values remain native.
 * @throws {MendiError} Invalid input, exceeded bounds, malformed/truncated wire data, known-field wire mismatch or unsupported deprecated protobuf groups. Empty Frame values reject; other empty messages retain proto3 defaults.
 */
export declare function decodeMendiMessage<K extends MendiMessageKind>(kind: K, bytes: Uint8Array, options?: MendiDecodeOptions): MendiPacket<K>;
