import {
  openMoticonEndpoint,
  moticonEndpointDevice,
  MoticonEndpointError as E,
} from "health-codec/local/moticon-endpoint";
import {
  dataFields,
  snapshotTcpListener,
  openSelectedTcpListener,
} from "../../transports/network/tcp-listener.mjs";
function snapshot(input) {
  const o = dataFields(
    input,
    [
      "profile",
      "source",
      "tcp",
      "maxMessageBytes",
      "timeoutMs",
      "closeTimeoutMs",
      "maxChunkBytes",
      "signal",
    ],
    E,
  );
  const source = dataFields(
    o.source,
    ["targetUserId", "connectionId", "deviceId", "transport"],
    E,
  );
  for (const k of ["targetUserId", "connectionId", "deviceId", "transport"])
    if (
      typeof source[k] !== "string" ||
      !source[k].trim() ||
      source[k].length > 256 ||
      /[\x00-\x1f\x7f]/.test(source[k])
    )
      throw new E("input");
  if (
    o.profile !== "opengo-guide-3.4-u16be" ||
    !Number.isSafeInteger(o.maxMessageBytes ?? 65535) ||
    (o.maxMessageBytes ?? 65535) < 0 ||
    (o.maxMessageBytes ?? 65535) > 65535
  )
    throw new E("input");
  const tcp = dataFields(
    o.tcp,
    ["localAddress", "localPort", "remote", "maxBufferedBytes"],
    E,
  );
  const selected = snapshotTcpListener(
    {
      ...tcp,
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      maxChunkBytes: o.maxChunkBytes,
      signal: o.signal,
    },
    E,
  );
  return Object.freeze({ ...o, source: Object.freeze(source), tcp: selected });
}
/** Explicit native read-only ingress. Ready means listening,not phone connected.
 * First matching peer is pinned until disconnect;no scan,writes or protobuf decoding. */
export function openMoticonEndpointTcpPort(options) {
  return openSelectedTcpListener(options, E);
}
/** Starts the selected listener and owns it through the canonical core byte session. */
export async function createMoticonEndpointNode(input) {
  const o = snapshot(input);
  let port;
  const { tcp, ...core } = o;
  const session = await openMoticonEndpoint({
    ...core,
    openPort: (signal) =>
      (port = openSelectedTcpListener({ ...tcp, signal }, E)),
  });
  return Object.freeze({
    ...session,
    get closed() {
      // A FIN can close the native socket after a coalesced chunk was copied.
      // The core still owns unread complete envelopes in that chunk.
      return session.closed;
    },
    tcp: () => port,
  });
}
/** Inert host-only registration;remote start accepts only an empty setup object. */
export function moticonEndpointDeviceNode(mapping, input) {
  const o = snapshot(input);
  return moticonEndpointDevice(mapping, {
    connect: (setup, signal) => {
      dataFields(setup, [], E);
      if (o.signal?.aborted) throw new E("aborted");
      const { tcp, ...core } = o;
      return createMoticonEndpointNode({
        ...core,
        tcp: {
          localAddress: tcp.localAddress,
          localPort: tcp.localPort,
          remote: tcp.remote,
          maxBufferedBytes: tcp.maxBufferedBytes,
        },
        signal: o.signal ? AbortSignal.any([o.signal, signal]) : signal,
      });
    },
  });
}
