import { connectDatagramFeed } from "../../local/datagrams.js";
import { decodeNatNetDatagram, natNetBound } from "./codec.js";
import {
  NatNetError,
  natNetProfile,
  type NatNetOptions,
  type NatNetConnection,
} from "./types.js";
/** Passive selected packet feed. No discovery,version negotiation,SDK,commands or model cache. Version-change indications stop before geometry is projected. */
export async function connectNatNet(
  input: NatNetOptions,
): Promise<NatNetConnection> {
  const o = { ...input };
  if (o.profile !== natNetProfile) throw new NatNetError("input");
  natNetBound(o.maxItems ?? 4096, 1, 32768);
  natNetBound(o.maxStringBytes ?? 4096, 1, 65507);
  const feed = await connectDatagramFeed(
    { ...o, maxPacketsPerDatagram: 1 },
    NatNetError,
    (d, c) => {
      const packet = decodeNatNetDatagram(d.bytes, o);
      if (packet.data.kind === "bitstream-change")
        throw new NatNetError("version", packet.raw);
      return {
        packetCount: 1,
        batch: {
          source: c.source,
          packet,
          receivedTimeMs: d.receivedTimeMs,
          receivedDatagramIndex: c.index,
          peer: d.peer ? Object.freeze({ ...d.peer }) : undefined,
          clock: "natnet-native-timestamp-no-utc" as const,
          clockId: `natnet:${encodeURIComponent(c.source.connectionId)}:${encodeURIComponent(c.source.deviceId)}`,
        },
      };
    },
  );
  return Object.freeze({
    ...feed,
    get closed() {
      return feed.closed;
    },
    profile: natNetProfile,
  });
}
