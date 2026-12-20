import { connectDatagramFeed } from "../../local/datagrams.js";
import { decodeViconOscDatagram, viconBound } from "./codec.js";
import {
  ViconError,
  viconOscProfile,
  type ViconConnection,
  type ViconOscOptions,
} from "./types.js";
/** Own a selected passive OSC feed. No frame joining,discovery,SDK import,polling,recording or control command. */
export async function connectViconOsc(
  input: ViconOscOptions,
): Promise<ViconConnection> {
  const o = { ...input };
  if (o.profile !== viconOscProfile) throw new ViconError("input");
  viconBound(o.maxBundleDepth ?? 8, 1, 16);
  viconBound(o.maxValuesPerMessage ?? 4096, 12, 16384);
  const feed = await connectDatagramFeed(o, ViconError, (d, c) => {
    const packet = decodeViconOscDatagram(d.bytes, o);
    return {
      packetCount: packet.messages.length,
      batch: {
        source: c.source,
        packet,
        receivedTimeMs: d.receivedTimeMs,
        receivedDatagramIndex: c.index,
        peer: d.peer ? Object.freeze({ ...d.peer }) : undefined,
        clock: "vicon-native-frame-no-utc" as const,
        clockId: `vicon:${encodeURIComponent(c.source.connectionId)}:${encodeURIComponent(c.source.deviceId)}`,
      },
    };
  });
  return Object.freeze({
    ...feed,
    get closed() {
      return feed.closed;
    },
    profile: viconOscProfile,
  });
}
