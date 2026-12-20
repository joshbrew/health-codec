import {
  decodeMentalabPacket,
  mwBytes,
  mwFrameLength,
  mwObject,
  mwInteger,
} from "./codec.js";
import { mwSource, mwWireConfig } from "./client.js";
import {
  MentalabWireError,
  type MentalabRecordingOptions,
  type MentalabWireConnection,
  type MentalabWireInfo,
  type MentalabWireDiagnostics,
} from "./types.js";
/** One owned finite binary recording cursor. Header/trailer index is checked once;each packet is decoded only on demand. No file path,filesystem or runtime dependency. */
export function openMentalabRecording(
  input: MentalabRecordingOptions,
): MentalabWireConnection {
  const v = mwObject(input);
  if (
    Object.keys(v).some(
      (k) =>
        ![
          "source",
          "bytes",
          "signal",
          "maxRecordingBytes",
          "maxPackets",
          "profile",
          "timestampBytes",
          "maxPayloadBytes",
        ].includes(k),
    )
  )
    throw new MentalabWireError("input");
  const config = mwWireConfig(v),
    source = mwSource(v.source),
    inputBytes = mwBytes(v.bytes),
    limit = mwInteger(v.maxRecordingBytes ?? 8388608, 1, 67108864),
    maxPackets = mwInteger(v.maxPackets ?? 65536, 1, 65536);
  if (!inputBytes.length || inputBytes.length > limit)
    throw new MentalabWireError("capacity");
  const signal = v.signal as AbortSignal | undefined;
  if (signal !== undefined && !(signal instanceof AbortSignal))
    throw new MentalabWireError("input");
  if (signal?.aborted) throw new MentalabWireError("aborted");
  let bytes: Uint8Array | null = inputBytes.slice(),
    offset = 0,
    index = 0,
    receivedBytes = 0,
    failed = false,
    closed = false,
    busy = false,
    latestInfo: MentalabWireInfo | null = null;
  const boundaries: number[] = [];
  for (let at = 0; at < bytes.length;) {
    if (boundaries.length >= maxPackets)
      throw new MentalabWireError("capacity");
    const n = mwFrameLength(bytes, at, config);
    at += n;
    boundaries.push(at);
  }
  const stats = (): MentalabWireDiagnostics => ({
    receivedBytes,
    acceptedPackets: index,
    pendingBytes: 0,
    failed,
  });
  const close = async () => {
    closed = true;
    bytes = null;
    signal?.removeEventListener("abort", abort);
    return {
      forced: false,
      portClosed: true,
      partialBytes: 0,
      nativeAcquisitionStopped: false as const,
    };
  };
  const abort = () => {
    void close();
  };
  signal?.addEventListener("abort", abort, { once: true });
  return Object.freeze({
    source,
    get closed() {
      return closed;
    },
    stats,
    close,
    metadata: () => ({
      profile: config.profile,
      timestampBytes: config.timestampBytes,
      acquisition: "recording" as const,
      latestInfo: latestInfo ? structuredClone(latestInfo) : null,
    }),
    async read() {
      if (closed)
        throw new MentalabWireError(signal?.aborted ? "aborted" : "closed");
      if (busy) throw new MentalabWireError("busy");
      busy = true;
      try {
        if (index === boundaries.length)
          return {
            source,
            packet: null,
            done: true,
            receivedTimeMs: null,
            receivedPacketIndex: index,
            diagnostics: stats(),
          };
        const end = boundaries[index],
          packet = decodeMentalabPacket(bytes!.subarray(offset, end), config);
        offset = end;
        receivedBytes = end;
        if (packet.kind === "info") latestInfo = structuredClone(packet.data);
        const receivedPacketIndex = index++;
        return {
          source,
          packet,
          done: index === boundaries.length,
          receivedTimeMs: null,
          receivedPacketIndex,
          diagnostics: stats(),
        };
      } catch (e) {
        failed = true;
        await close();
        throw e;
      } finally {
        busy = false;
      }
    },
  });
}
