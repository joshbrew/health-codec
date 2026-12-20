import { connectDatagramFeed } from "../../local/datagrams.js";
import { decodeMvnDatagram, mvnBound } from "./codec.js";
import {
  MvnError,
  mvnWireProfile,
  type MvnOptions,
  type MvnConnection,
} from "./types.js";
/** Own one explicit datagram feed. read() retains every character,type and fragment in arrival order;no retries,discovery or sender controls. */
export async function connectMvn(input: MvnOptions): Promise<MvnConnection> {
  const o = { ...input },
    characterId = mvnBound(o.characterId, 0, 255);
  if (o.profile !== mvnWireProfile) throw new MvnError("input");
  // Reject invalid bounds before claiming a transport.
  mvnBound(o.maxDatagramBytes ?? 65507, 32, 65507);
  mvnBound(o.maxStringBytes ?? 8192, 1, 65507);
  mvnBound(o.maxScaleItems ?? 4096, 1, 4096);
  const feed = await connectDatagramFeed(
    { ...o, maxPacketsPerDatagram: 1 },
    MvnError,
    (d, c) => ({
      packetCount: 1,
      batch: {
        source: c.source,
        packet: decodeMvnDatagram(d.bytes, o),
        receivedTimeMs: d.receivedTimeMs,
        peer: d.peer ? Object.freeze({ ...d.peer }) : undefined,
        receivedDatagramIndex: c.index,
        clockId: `mvn:${encodeURIComponent(c.source.connectionId)}:${encodeURIComponent(c.source.deviceId)}:character-${d.bytes[16]}`,
        clock: "mvn-recording-milliseconds-no-utc" as const,
        completeness: "datagram-only" as const,
      },
    }),
  );
  return Object.freeze({
    ...feed,
    get closed() {
      return feed.closed;
    },
    characterId,
    profile: mvnWireProfile,
  });
}
