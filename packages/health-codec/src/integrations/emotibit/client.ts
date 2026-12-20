import { connectEmotiBitFeed } from "./datagrams.js";
import { decodeEmotiBitDatagram } from "./codec.js";
import { decodeEmotiBitInfoJson } from "./metadata.js";
import type { EmotiBitOptions, EmotiBitConnection } from "./types.js";
/** Demand-driven owned native datagrams;no clock interpolation or implicit metadata discovery. */
export async function connectEmotiBit(
  input: EmotiBitOptions,
): Promise<EmotiBitConnection> {
  const info = input.info ? decodeEmotiBitInfoJson(input.info.raw) : undefined;
  return connectEmotiBitFeed(input, (d, c) => {
    const parsed = decodeEmotiBitDatagram(d.bytes, {
      maxDatagramBytes: c.maxDatagramBytes,
      maxPacketsPerDatagram: c.maxPacketsPerDatagram,
    });
    return {
      packetCount: parsed.length,
      batch: {
        source: c.source,
        packets: parsed,
        raw: new Uint8Array(d.bytes),
        receivedTimeMs: d.receivedTimeMs,
        peer: d.peer ? { ...d.peer } : undefined,
        receivedDatagramIndex: c.index,
        clock: "native-header-counter-no-sample-time-inference" as const,
        info,
      },
    };
  });
}
