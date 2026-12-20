import {
  hapticsFields,
  assertHapticsSignal,
} from "../../local/haptics-request.js";
import { ownCueSession } from "../../local/haptics-cue-session.js";
import type {
  OpenXrPcmHost,
  OpenXrPcmOptions,
  OpenXrPcmOpened,
  OpenXrPcmConnection,
  OpenXrPcmNativeClose,
  OpenXrPcmBlock,
} from "./openxr-types.js";
export class OpenXrPcmError extends Error {
  constructor(
    readonly code:
      | "input"
      | "busy"
      | "closed"
      | "aborted"
      | "deadline"
      | "native"
      | "protocol"
      | "unsupported",
    readonly raw?: unknown,
  ) {
    super("OpenXR PCM: " + code);
    this.name = "OpenXrPcmError";
  }
}
export const xrFields = (v: unknown, keys: readonly string[]) =>
  hapticsFields(v, keys, () => new OpenXrPcmError("input"));
const integer = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= min && v <= max;
const result = (v: unknown): v is number => integer(v, -2147483648, 2147483647);
const token = (v: unknown): v is string =>
  typeof v === "string" && v.length > 0 && v.length <= 256;
const typedArrayPrototype = Object.getPrototypeOf(Float32Array.prototype);
const nativeLength = Object.getOwnPropertyDescriptor(
  typedArrayPrototype,
  "length",
)!.get!;
const nativeBuffer = Object.getOwnPropertyDescriptor(
  typedArrayPrototype,
  "buffer",
)!.get!;
export function captureOpenXrPcmBlock(v: OpenXrPcmBlock): OpenXrPcmBlock {
  const b = xrFields(v, ["samples", "sampleRate", "append"]);
  const length =
    b.samples instanceof Float32Array ? nativeLength.call(b.samples) : 0;
  if (
    !(b.samples instanceof Float32Array) ||
    length < 1 ||
    length > 4000 ||
    typeof b.sampleRate !== "number" ||
    !Number.isFinite(b.sampleRate) ||
    Math.fround(b.sampleRate) <= 0 ||
    b.sampleRate > 3.4028234663852886e38 ||
    typeof b.append !== "boolean"
  )
    throw new OpenXrPcmError("input");
  if (
    typeof SharedArrayBuffer !== "undefined" &&
    nativeBuffer.call(b.samples) instanceof SharedArrayBuffer
  )
    throw new OpenXrPcmError("input");
  const samples = new Float32Array(length);
  samples.set(b.samples);
  for (const v of samples)
    if (!Number.isFinite(v) || v < -1 || v > 1)
      throw new OpenXrPcmError("input");
  return Object.freeze({
    samples,
    sampleRate: Math.fround(b.sampleRate),
    append: b.append,
  });
}
/** Attach an explicit app-owned native action. No loader discovery, session creation, action binding or output during setup.
 * The host must serialize SDK calls/lifecycle events on its OpenXR owner thread and enforce native expiry.
 * Source-only C++ owner is shipped separately; concrete host extensions remain available on .api.host. */
export async function connectOpenXrPcm<H extends OpenXrPcmHost>(
  input: OpenXrPcmOptions<H>,
  signal?: AbortSignal,
): Promise<OpenXrPcmConnection<H>> {
  const o = xrFields(input, [
      "host",
      "signal",
      "requestTimeoutMs",
      "closeTimeoutMs",
      "clock",
    ]),
    host = o.host as H;
  if (
    !host ||
    !["open", "getDeviceSampleRate", "submit", "stop", "close"].every(
      (k) =>
        typeof (host as unknown as Record<string, unknown>)[k] === "function",
    ) ||
    (o.clock !== undefined && typeof o.clock !== "function")
  )
    throw new OpenXrPcmError("input");
  const budget = (v: unknown, d: number) => {
      const n = v ?? d;
      if (!integer(n, 1, 60000)) throw new OpenXrPcmError("input");
      return n;
    },
    ms = budget(o.requestTimeoutMs, 5000),
    clock = (o.clock ?? Date.now) as () => number;
  const signals = [o.signal, signal, host.signal].filter(
    (v): v is AbortSignal => v !== undefined,
  );
  for (const s of signals)
    assertHapticsSignal(s, () => new OpenXrPcmError("input"));
  let opened!: OpenXrPcmOpened,
    lastNativeClose: OpenXrPcmNativeClose | undefined;
  const owner = await ownCueSession<OpenXrPcmOpened, OpenXrPcmNativeClose>({
    target: host,
    open: () => host.open(),
    close: async (s) => (lastNativeClose = await host.close(s)),
    requestMs: ms,
    closeMs: budget(o.closeTimeoutMs, 2000),
    signals,
    error: (code, raw) =>
      raw instanceof OpenXrPcmError ? raw : new OpenXrPcmError(code, raw),
    validOpen: (raw) => {
      try {
        const v = xrFields(raw, [
          "session",
          "extensionEnabled",
          "binding",
          "state",
        ]);
        if (
          !token(v.session) ||
          v.extensionEnabled !== true ||
          !token(v.binding) ||
          !integer(v.state, 0, 2147483647)
        )
          return false;
        opened = Object.freeze({ ...v }) as unknown as OpenXrPcmOpened;
        return true;
      } catch {
        return false;
      }
    },
    validClose: (v) => {
      try {
        const r = xrFields(v, ["released", "possibleOutput", "stopResult"]);
        return (
          r.released === true &&
          r.possibleOutput === false &&
          (r.stopResult === null || r.stopResult === 0)
        );
      } catch {
        return false;
      }
    },
  });
  const run = async <T>(
    call: (s: string) => Promise<T>,
    validate: (v: T) => boolean,
    signal?: AbortSignal,
  ) => {
    try {
      return await owner.run(async (s) => {
        const v = await call(s);
        if (!validate(v)) throw new OpenXrPcmError("protocol", v);
        return v;
      }, signal);
    } catch (e) {
      if (
        e instanceof OpenXrPcmError &&
        (e.code === "protocol" || e.code === "native")
      )
        void owner.close();
      throw e;
    }
  };
  return Object.freeze({
    api: Object.freeze({
      host,
      opened,
      get lastNativeClose() {
        return lastNativeClose;
      },
    }),
    get closed() {
      return owner.closed;
    },
    get closeResult() {
      return owner.closeResult;
    },
    close: owner.close,
    getDeviceSampleRate: (signal?: AbortSignal) =>
      run(
        (s) => host.getDeviceSampleRate(s),
        (v) =>
          !!v &&
          result(v.xrResult) &&
          typeof v.sampleRate === "number" &&
          Number.isFinite(v.sampleRate) &&
          v.sampleRate >= 0 &&
          v.sampleRate <= 3.4028234663852886e38,
        signal,
      ),
    submit: (input: OpenXrPcmBlock, signal?: AbortSignal) => {
      const block = captureOpenXrPcmBlock(input);
      return run(
        (s) => {
          const now = clock();
          if (!integer(now, 0, Number.MAX_SAFE_INTEGER - ms))
            throw new OpenXrPcmError("input");
          return host.submit(s, block, now + ms);
        },
        (v) =>
          !!v &&
          result(v.xrResult) &&
          integer(v.samplesConsumed, 0, block.samples.length),
        signal,
      );
    },
    stop: (signal?: AbortSignal) =>
      run(
        (s) => host.stop(s),
        (v) => !!v && result(v.xrResult),
        signal,
      ),
  });
}
