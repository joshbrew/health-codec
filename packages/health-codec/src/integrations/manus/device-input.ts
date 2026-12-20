import {
  assertHapticsSignal,
  hapticsFields,
} from "../../local/haptics-request.js";
export class ManusDeviceError extends Error {
  constructor(
    readonly code:
      | "input"
      | "busy"
      | "aborted"
      | "deadline"
      | "closed"
      | "source"
      | "format"
      | "capacity"
      | "identity"
      | "version"
      | "unsupported"
      | "superseded",
  ) {
    super(`MANUS device: ${code}`);
    this.name = "ManusDeviceError";
  }
}
export const error = (code: ManusDeviceError["code"]): never => {
  throw new ManusDeviceError(code);
};
export const fields = (input: unknown, keys: readonly string[]) =>
  hapticsFields(input, keys, () => new ManusDeviceError("input"));
export const number = (v: unknown, lo: number, hi: number) =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= lo && v <= hi
    ? v
    : error("input");
/** Internal bounded call. Host cancellation must be honored;late results are observed and never delivered.
 * A failed in-flight operation ends this bridge lifetime rather than allowing a second reader to race it.
 */
export async function bounded<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  signal: AbortSignal | undefined,
  ms: number,
): Promise<T> {
  assertHapticsSignal(signal, () => new ManusDeviceError("input"));
  if (signal?.aborted) return error("aborted");
  const controller = new AbortController();
  const expires = performance.now() + ms;
  let abort = () => {},
    timer: ReturnType<typeof setTimeout> | undefined;
  const stopped = new Promise<never>((_, reject) => {
    abort = () => {
      controller.abort();
      reject(new ManusDeviceError("aborted"));
    };
    signal?.addEventListener("abort", abort, { once: true });
    timer = setTimeout(() => {
      controller.abort();
      reject(new ManusDeviceError("deadline"));
    }, ms);
    if (signal?.aborted) abort();
  });
  try {
    const result = await Promise.race([
      Promise.resolve().then(() => {
        if (performance.now() >= expires) {
          controller.abort();
          return error("deadline");
        }
        if (controller.signal.aborted) return error("aborted");
        return fn(controller.signal);
      }),
      stopped,
    ]);
    if (performance.now() >= expires) {
      controller.abort();
      return error("deadline");
    }
    return result;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
