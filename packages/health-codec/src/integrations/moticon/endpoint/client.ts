import { openByteSession } from "../../../local/byte-session.js";
import { createSource } from "../../../core/index.js";
import {
  createMoticonEndpointDecoder,
  endpointFields,
  endpointLimits,
} from "./codec.js";
import {
  MoticonEndpointError as E,
  type MoticonEndpointOptions,
  type MoticonEndpointSession,
} from "./types.js";
/** Owns one authorized byte port through the existing cross-integration owner.
 * One demand envelope,no prefetch,history,proto dependency,discovery or writes. */
export async function openMoticonEndpoint(
  input: MoticonEndpointOptions,
): Promise<MoticonEndpointSession> {
  const o = endpointFields(input, [
      "profile",
      "maxMessageBytes",
      "source",
      "openPort",
      "signal",
      "timeoutMs",
      "closeTimeoutMs",
      "maxChunkBytes",
    ]),
    limits = endpointLimits({
      profile: o.profile as MoticonEndpointOptions["profile"],
      maxMessageBytes: o.maxMessageBytes as number | undefined,
    }),
    s = endpointFields(o.source, [
      "targetUserId",
      "connectionId",
      "deviceId",
      "transport",
    ]);
  for (const k of ["targetUserId", "connectionId", "deviceId", "transport"])
    if (
      typeof s[k] !== "string" ||
      !(s[k] as string).trim() ||
      (s[k] as string).length > 256 ||
      /[\x00-\x1f\x7f]/.test(s[k] as string)
    )
      throw new E("input");
  if (
    typeof o.openPort !== "function" ||
    (o.signal !== undefined && !(o.signal instanceof AbortSignal))
  )
    throw new E("input");
  const source = createSource(s as unknown as MoticonEndpointOptions["source"]),
    decoder = createMoticonEndpointDecoder(limits),
    metadata = Object.freeze({
      ...limits,
      framing: "uint16-big-endian-payload-length" as const,
      payload: "opaque-protobuf" as const,
      schema: "not-provided" as const,
    });
  try {
    const inner = await openByteSession(
      {
        ...o,
        source,
        openPort: o.openPort as MoticonEndpointOptions["openPort"],
      },
      decoder,
      (frame, meta) => ({ ...meta, frame }),
      1,
      E,
    );
    let closing:
      Promise<Awaited<ReturnType<MoticonEndpointSession["close"]>>> | undefined;
    const signal = o.signal as AbortSignal | undefined;
    const abort = () => {
      void close();
    };
    const close = () =>
      (closing ??= inner.close().finally(() => {
        decoder.close();
        signal?.removeEventListener("abort", abort);
      }));
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) void close();
    return Object.freeze({
      source,
      get closed() {
        return inner.closed;
      },
      metadata() {
        if (inner.closed) throw new E("closed");
        return metadata;
      },
      stats: decoder.stats,
      close,
      async read() {
        try {
          return await inner.read();
        } catch (e) {
          if (!(e instanceof E && e.code === "busy")) await close();
          throw e;
        }
      },
    });
  } catch (e) {
    decoder.close();
    throw e;
  }
}
