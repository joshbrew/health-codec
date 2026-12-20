import { createOwnedInputSession } from "../../api/owned-input.js";
import { IntersonRfError as E, type IntersonRfFormat } from "./types.js";
import { decodeIntersonRf } from "./rf.js";
import { intersonNativeSnapshot } from "./source-value.js";
import type {
  IntersonRfSource,
  IntersonRfSourceOptions,
  IntersonRfConnection,
  IntersonRfReading,
  IntersonSourceNative,
  IntersonRfProfile,
} from "./source-types.js";
export function intersonFields(input: unknown, allowed: readonly string[]) {
  if (
    !input ||
    typeof input !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(input))
  )
    throw new E("input");
  const out: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key)!;
    if (
      typeof key !== "string" ||
      !allowed.includes(key) ||
      !d.enumerable ||
      !("value" in d) ||
      d.value === undefined
    )
      throw new E("input");
    out[key] = d.value;
  }
  return out;
}
export const intersonSourceKeys = [
  "format",
  "open",
  "maxRetainedBytes",
  "timeoutMs",
  "closeTimeoutMs",
  "maxNativeBytes",
  "maxNativeNodes",
  "maxNativeDepth",
];
export const intersonBound = (n: unknown, d: number, max: number, min = 1) => {
  const value = n === undefined ? d : n;
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < min ||
    value > max
  )
    throw new E("input");
  return value;
};
export function intersonSourceOptions<
  Input,
  F extends IntersonRfFormat,
  S extends IntersonRfSource<F>,
>(input: IntersonRfSourceOptions<Input, F, S>) {
  const o = intersonFields(input, intersonSourceKeys);
  if (
    typeof o.open !== "function" ||
    (o.format !== "seemore-sdk1-rf" && o.format !== "simpli-array-sdk2-rf")
  )
    throw new E("input");
  return Object.freeze({
    format: o.format as F,
    open: o.open as IntersonRfSourceOptions<Input, F, S>["open"],
    maxRetainedBytes: intersonBound(o.maxRetainedBytes, 2097152, 4194304, 0),
    timeoutMs: intersonBound(o.timeoutMs, 15000, 300000),
    closeTimeoutMs: intersonBound(o.closeTimeoutMs, 2000, 30000),
    maxNativeBytes: intersonBound(o.maxNativeBytes, 65536, 16777216, 0),
    maxNativeNodes: intersonBound(o.maxNativeNodes, 1024, 16384),
    maxNativeDepth: intersonBound(o.maxNativeDepth, 8, 16, 0),
  });
}
/** Open exactly one explicit supplied source with canonical owned deadlines/late-open cleanup.
 * The source itself owns any native queue/thread;this wrapper adds no history,prefetch,background drain or controls. */
export async function openIntersonRfSource<
  Input,
  const F extends IntersonRfFormat,
  S extends IntersonRfSource<F>,
>(
  input: Input,
  configuration: IntersonRfSourceOptions<Input, F, S>,
  signal: AbortSignal = new AbortController().signal,
): Promise<IntersonRfConnection<F, S>> {
  const o = intersonSourceOptions(configuration);
  let framesRead = 0,
    emptyPulls = 0,
    ended = false;
  const profile = Object.freeze({
    format: o.format,
    kind: "rf",
    lines: o.format === "seemore-sdk1-rf" ? 241 : 127,
    samplesPerLine: 2048,
    byteOrder: "little-endian",
    unit: "native-digital-counts",
    route: "supplied-source",
  }) as IntersonRfProfile<F>;
  const owner = createOwnedInputSession(
    input,
    {
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      open: async (setup, life) => {
        const source = await o.open(setup, life);
        return {
          input: source,
          ...(source && typeof source.close === "function"
            ? { close: () => source.close() }
            : {}),
        };
      },
      initialize: async (source) => {
        if (
          !source ||
          typeof source.read !== "function" ||
          typeof source.close !== "function" ||
          source.format !== o.format
        )
          throw new E("invalid-output");
        return source;
      },
    },
    signal,
    {
      create: (code) => new E(code),
      sanitize: (error) => (error instanceof E ? error : new E("source-error")),
    },
  );
  let closing: Promise<{ readonly forced: boolean }> | undefined,
    lastCloseResult: { readonly forced: boolean } | undefined;
  const close = () =>
    (closing ??= owner.close().then((r) => (lastCloseResult = r)));
  try {
    await owner.ready;
  } catch (error) {
    const receipt = await close();
    const failure = new E(error instanceof E ? error.code : "source-error");
    Object.defineProperty(failure, "closeResult", { value: receipt });
    Object.defineProperty(failure, "cleanupConfirmed", {
      get: () => owner.cleanupConfirmed,
    });
    throw failure;
  }
  const end = (): IntersonRfReading<F, IntersonSourceNative<S>> =>
    Object.freeze({
      kind: "end",
      profile,
      frame: null,
      native: undefined,
      nativeRetainedBytes: 0,
      done: true,
    });
  return Object.freeze({
    profile,
    get closed() {
      return owner.closed;
    },
    api: Object.freeze({
      source: () => owner.state(),
      get lastCloseResult() {
        return lastCloseResult;
      },
      get cleanupConfirmed() {
        return owner.cleanupConfirmed;
      },
    }),
    close,
    async read() {
      let result: IntersonRfReading<F, IntersonSourceNative<S>> | null;
      try {
        result = await owner.run(async (source, life) => {
          if (ended) return end();
          if (source.format !== o.format) throw new E("invalid-output");
          const packet = await source.read(life);
          if (life.aborted) throw new E("aborted");
          if (packet === null) return null;
          // Metadata may explicitly be undefined;all other optional undefined fields are rejected.
          if (
            !packet ||
            typeof packet !== "object" ||
            ![Object.prototype, null].includes(Object.getPrototypeOf(packet))
          )
            throw new E("invalid-output");
          const data: Record<string, unknown> = Object.create(null);
          for (const key of Reflect.ownKeys(packet)) {
            const d = Object.getOwnPropertyDescriptor(packet, key)!;
            if (
              typeof key !== "string" ||
              !["kind", "data", "native", "done"].includes(key) ||
              !d.enumerable ||
              !("value" in d)
            )
              throw new E("invalid-output");
            data[key] = d.value;
          }
          if (data.kind === "end") {
            if (Reflect.ownKeys(data).length !== 1)
              throw new E("invalid-output");
            return end();
          }
          if (
            (data.kind !== "rf" && data.kind !== "event") ||
            (Object.hasOwn(data, "done") && typeof data.done !== "boolean") ||
            (data.kind === "event" &&
              (Reflect.ownKeys(data).length !== 2 ||
                !Object.hasOwn(data, "native")))
          )
            throw new E("invalid-output");
          const frame =
              data.kind === "rf"
                ? decodeIntersonRf(data.data as Uint8Array, {
                    format: o.format,
                    maxRetainedBytes: o.maxRetainedBytes,
                  })
                : null,
            native = intersonNativeSnapshot(
              data.native as IntersonSourceNative<S>,
              {
                bytes: o.maxNativeBytes,
                nodes: o.maxNativeNodes,
                depth: o.maxNativeDepth,
              },
            );
          if (life.aborted) throw new E("aborted");
          return Object.freeze({
            kind: data.kind,
            profile,
            frame,
            native: native.value,
            nativeRetainedBytes: native.bytes,
            done: data.done === true,
          });
        });
      } catch (error) {
        if (owner.closed) await close();
        throw error;
      }
      if (owner.closed) throw new E("closed");
      if (result === null) emptyPulls++;
      else {
        if (result.frame) framesRead++;
        if (result.done) ended = true;
      }
      return result;
    },
    stats: () =>
      Object.freeze({
        framesRead,
        emptyPulls,
        ended,
        cachedFrames: 0 as const,
        closed: owner.closed,
      }),
  });
}
