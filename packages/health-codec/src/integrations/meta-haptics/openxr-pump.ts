import type { MetaHapticsRenderer } from "./renderer.js";
import type {
  OpenXrPcmConnection,
  OpenXrPcmSubmitted,
} from "./openxr-types.js";
import { OpenXrPcmError, xrFields } from "./openxr-client.js";
export interface OpenXrPcmPumpOptions {
  readonly bufferSamples?: number;
  /** Explicit policy for native unclipped mix. Reject leaves output untouched; clip limits each sample. */
  readonly rangePolicy: "reject" | "clip";
}
/** Bounded demand helper. Call tick from your application's output/update callback, never a busy loop.
 * Partial/zero consumption retains exactly the unsent tail; no new DSP work occurs until it is accepted.
 * This pump owns renderer progression, not the connection. Do not interleave independent submissions.
 * Backend/renderer rates must match; host rate changes require an explicit fresh renderer/pump. */
export async function createOpenXrPcmPump(
  connection: OpenXrPcmConnection,
  renderer: MetaHapticsRenderer,
  options: OpenXrPcmPumpOptions,
) {
  const o = xrFields(options, ["bufferSamples", "rangePolicy"]),
    size = o.bufferSamples ?? 256;
  if (
    !Number.isSafeInteger(size) ||
    typeof size !== "number" ||
    size < 1 ||
    size > 4000 ||
    (o.rangePolicy !== "reject" && o.rangePolicy !== "clip") ||
    renderer.mode !== "pcm" ||
    renderer.positionSamples !== 0 ||
    renderer.closed
  )
    throw new OpenXrPcmError("input");
  const rate = await connection.getDeviceSampleRate();
  if (
    rate.xrResult !== 0 ||
    rate.sampleRate <= 0 ||
    rate.sampleRate !== renderer.sampleRate
  )
    throw new OpenXrPcmError("unsupported", rate);
  const buffer = new Float32Array(size);
  let begin = 0,
    end = 0,
    append = false,
    busy = false,
    closed = false,
    faulted = false;
  return Object.freeze({
    get done() {
      return renderer.done && begin === end;
    },
    get pendingSamples() {
      return end - begin;
    },
    /** Local terminal close. Explicitly stop/close the connection to cancel already accepted output. */
    close() {
      closed = true;
    },
    async tick(signal?: AbortSignal): Promise<OpenXrPcmSubmitted | null> {
      if (closed || faulted) throw new OpenXrPcmError("closed");
      if (busy) throw new OpenXrPcmError("busy");
      busy = true;
      try {
        if (begin === end) {
          if (renderer.done) return null;
          begin = 0;
          end = renderer.renderInto(buffer);
          for (let i = 0; i < end; i++) {
            if (buffer[i] < -1 || buffer[i] > 1) {
              if (o.rangePolicy === "reject") {
                faulted = true;
                throw new OpenXrPcmError("input");
              }
              buffer[i] = Math.max(-1, Math.min(1, buffer[i]));
            }
          }
        }
        const raw = await connection.submit(
          {
            samples: buffer.subarray(begin, end),
            sampleRate: renderer.sampleRate,
            append,
          },
          signal,
        );
        if (raw.xrResult !== 0) {
          faulted = true;
          return raw;
        }
        begin += raw.samplesConsumed;
        append = true;
        return raw;
      } catch (e) {
        faulted = true;
        throw e;
      } finally {
        busy = false;
      }
    },
  });
}
