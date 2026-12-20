import { openByteSession } from "../../../local/byte-session.js";
import { createSource } from "../../../core/index.js";
import {
  createMentalabPacketDecoder,
  mentalabWireConfig,
  mwObject,
} from "./codec.js";
import {
  MentalabWireError,
  type MentalabWireOptions,
  type MentalabWireConnection,
  type MentalabWireInfo,
} from "./types.js";
export function mwSource(v: unknown) {
  const s = mwObject(v);
  if (
    Object.keys(s).length !== 4 ||
    ["targetUserId", "connectionId", "deviceId", "transport"].some(
      (k) =>
        typeof s[k] !== "string" ||
        !(s[k] as string).trim() ||
        (s[k] as string).length > 256 ||
        (s[k] as string).includes("\0"),
    )
  )
    throw new MentalabWireError("input");
  return createSource(s as unknown as MentalabWireOptions["source"]);
}
export function mwWireConfig(v: Record<string, unknown>) {
  return mentalabWireConfig({
    profile: v.profile as never,
    timestampBytes: v.timestampBytes as never,
    ...(v.maxPayloadBytes === undefined
      ? {}
      : { maxPayloadBytes: v.maxPayloadBytes as number }),
  });
}
/** Passive owned host-byte acquisition. No radio chooser,serial writes,SDK/publisher launch,device configuration,reconnect,or background decoding. */
export async function connectMentalabWire(
  input: MentalabWireOptions,
): Promise<MentalabWireConnection> {
  const v = mwObject(input);
  if (
    Object.keys(v).some(
      (k) =>
        ![
          "source",
          "openPort",
          "signal",
          "timeoutMs",
          "closeTimeoutMs",
          "maxChunkBytes",
          "profile",
          "timestampBytes",
          "maxPayloadBytes",
        ].includes(k),
    )
  )
    throw new MentalabWireError("input");
  const c = mwWireConfig(v),
    source = mwSource(v.source);
  if (v.signal !== undefined && !(v.signal instanceof AbortSignal))
    throw new MentalabWireError("input");
  let latestInfo: MentalabWireInfo | null = null;
  const native = await openByteSession(
    { ...v, source } as unknown as MentalabWireOptions,
    createMentalabPacketDecoder(c),
    (packet, meta) => {
      if (packet.kind === "info") latestInfo = structuredClone(packet.data);
      return { ...meta, packet, done: false };
    },
    1,
    MentalabWireError,
  );
  return Object.freeze({
    source,
    get closed() {
      return native.closed;
    },
    read: native.read,
    stats: native.stats,
    close: native.close,
    metadata: () => ({
      profile: c.profile,
      timestampBytes: c.timestampBytes,
      acquisition: "host-byte-feed" as const,
      latestInfo: latestInfo ? structuredClone(latestInfo) : null,
    }),
  });
}
