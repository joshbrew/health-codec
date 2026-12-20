import {
  openByteSession,
  runByteSessionIo,
} from "../../../local/byte-session.js";
import {
  NeuroelectricsTcpError as E,
  type NeuroelectricsTcpLayout,
  type NeuroelectricsTcpOptions,
  type NeuroelectricsTcpSession,
  type NeuroelectricsTcpPort,
} from "./types.js";
import {
  createNeuroelectricsTcpDecoder,
  encodeNeuroelectricsTcpMarker,
  tcpFields,
} from "./codec.js";
const ownedSessions = new WeakSet<object>();
/** Internal provenance fence: injected transports go through the canonical decoder/owner. */
export const isOwnedNeuroelectricsTcpSession = (v: object): boolean =>
  ownedSessions.has(v);
/** Owns one already-authorized byte source. No default endpoint, discovery, NIC command or implicit write. */
export async function openNeuroelectricsTcp<const W extends boolean = false>(
  layout: NeuroelectricsTcpLayout,
  input: NeuroelectricsTcpOptions<W>,
): Promise<NeuroelectricsTcpSession<W>> {
  tcpFields(input, [
    "source",
    "openPort",
    "signal",
    "timeoutMs",
    "closeTimeoutMs",
    "maxChunkBytes",
    "batchSamples",
    "markerWrites",
  ]);
  const o = { ...input },
    decoder = createNeuroelectricsTcpDecoder(layout, {
      batchSamples: o.batchSamples,
    });
  if (
    typeof o.openPort !== "function" ||
    (o.markerWrites !== undefined && typeof o.markerWrites !== "boolean")
  )
    throw new E("input");
  const identity = tcpFields(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport",
  ]);
  for (const key of [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport",
  ] as const) {
    const value = identity[key];
    if (
      typeof value !== "string" ||
      !value.trim() ||
      value.length > 256 ||
      /[\x00-\x1f\x7f]/.test(value)
    )
      throw new E("input");
  }
  o.source = Object.freeze({
    targetUserId: identity.targetUserId as string,
    connectionId: identity.connectionId as string,
    deviceId: identity.deviceId as string,
    transport: identity.transport as string,
  });
  let port: NeuroelectricsTcpPort<W> | undefined,
    writing = false;
  try {
    const inner = await openByteSession(
      { ...o, openPort: async (signal) => (port = await o.openPort(signal)) },
      decoder,
      (packet, meta) => ({
        ...meta,
        packet,
        clockId: `neuroelectrics-tcp:${JSON.stringify([meta.source.targetUserId, meta.source.connectionId, meta.source.deviceId])}`,
        clock: "connection-local-count-no-source-timestamp" as const,
        sourceLoss: "not-observable" as const,
      }),
      4,
      E,
    );
    if (
      o.markerWrites === true &&
      typeof (port as NeuroelectricsTcpPort<true>).write !== "function"
    ) {
      await inner.close();
      throw new E("ownership");
    }
    let closing: ReturnType<typeof inner.close> | undefined;
    const aborted = () => {
      void close();
    };
    const close = () => {
      o.signal?.removeEventListener("abort", aborted);
      return (closing ??= inner.close().then((r) => {
        decoder.close();
        return r;
      }));
    };
    o.signal?.addEventListener("abort", aborted, { once: true });
    if (o.signal?.aborted) {
      await close();
      throw new E("aborted");
    }
    const session = {
      ...inner,
      layout: decoder.layout,
      ready: Promise.resolve(),
      close,
      read: async () => {
        try {
          return await inner.read();
        } catch (e) {
          if (!(e instanceof E && e.code === "busy")) await close();
          throw e;
        }
      },
      ...(o.markerWrites === true
        ? {
            writeMarker: async (code: number) => {
              const bytes = encodeNeuroelectricsTcpMarker(code);
              if (writing) throw new E("busy");
              writing = true;
              try {
                await runByteSessionIo(inner, () =>
                  (port as NeuroelectricsTcpPort<true>).write(bytes.slice()),
                );
                return {
                  code,
                  bytes,
                  transportWritten: true as const,
                  nicAcknowledged: false as const,
                };
              } catch (e) {
                await close();
                throw e;
              } finally {
                writing = false;
              }
            },
          }
        : {}),
    };
    Object.defineProperty(session, "closed", {
      get: () => inner.closed,
      enumerable: true,
    });
    ownedSessions.add(session);
    return Object.freeze(session) as NeuroelectricsTcpSession<W>;
  } catch (e) {
    decoder.close();
    throw e;
  }
}
