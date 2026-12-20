import { openByteSession } from "../../local/byte-session.js";
import { createMoxyConverterDecoder } from "./codec.js";
import { MoxyError } from "./types.js";
import type {
  MoxyOptions,
  MoxyConnection,
  MoxyDeviceOptions,
} from "./session-types.js";

/** Internal descriptor-only snapshot. Validation finishes before opening any port. */
function record(
  value: unknown,
  allowed: readonly string[],
): Record<string, unknown> {
  if (
    !value ||
    typeof value !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(value))
  )
    throw new MoxyError("input");
  const out: Record<string, unknown> = Object.create(null);
  const keys = Reflect.ownKeys(value);
  if (keys.length > allowed.length) throw new MoxyError("input");
  for (const key of keys) {
    if (typeof key !== "string" || !allowed.includes(key))
      throw new MoxyError("input");
    const d = Object.getOwnPropertyDescriptor(value, key)!;
    if (!("value" in d)) throw new MoxyError("input");
    out[key] = d.value;
  }
  return out;
}
/** Internal shared by native and common routes. No I/O or backend import. */
export function snapshotMoxyOptions(input: MoxyOptions): MoxyOptions {
  const o = record(input, [
    "source",
    "openPort",
    "signal",
    "timeoutMs",
    "closeTimeoutMs",
    "maxChunkBytes",
    "channels",
    "corruption",
  ]);
  const s = record(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport",
  ]);
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    const v = s[key];
    if (
      typeof v !== "string" ||
      !v.trim() ||
      v.length > 256 ||
      v.includes("\0")
    )
      throw new MoxyError("input");
  }
  if (
    typeof o.openPort !== "function" ||
    (o.signal !== undefined && !(o.signal instanceof AbortSignal))
  )
    throw new MoxyError("input");
  for (const [key, max] of [
    ["timeoutMs", 300000],
    ["closeTimeoutMs", 30000],
  ] as const) {
    if (
      o[key] !== undefined &&
      (!Number.isSafeInteger(o[key]) ||
        (o[key] as number) < 1 ||
        (o[key] as number) > max)
    )
      throw new MoxyError("input");
  }
  let channels: MoxyOptions["channels"];
  if (o.channels !== undefined) {
    const rows = o.channels;
    if (!Array.isArray(rows) || rows.length > 15) throw new MoxyError("input");
    const result = [];
    for (let i = 0; i < rows.length; i++) {
      const d = Object.getOwnPropertyDescriptor(rows, String(i));
      if (!d || !("value" in d)) throw new MoxyError("input");
      const row = record(d.value, ["channel", "profile"]);
      result.push(
        Object.freeze({ channel: row.channel, profile: row.profile }),
      );
    }
    channels = Object.freeze(result) as MoxyOptions["channels"];
  }
  const snapshot = Object.freeze({
    ...o,
    source: Object.freeze({ ...s }),
    channels,
  }) as unknown as MoxyOptions;
  createMoxyConverterDecoder({
    channels,
    corruption: snapshot.corruption,
    maxChunkBytes: snapshot.maxChunkBytes,
  });
  return snapshot;
}
/** Internal host-pinned common configuration; never invokes option accessors. */
export function snapshotMoxyDeviceOptions(
  channel: number,
  input: MoxyDeviceOptions,
): MoxyOptions {
  const options = record(input, [
    "source",
    "openPort",
    "timeoutMs",
    "closeTimeoutMs",
    "maxChunkBytes",
    "corruption",
  ]);
  return snapshotMoxyOptions({
    ...options,
    channels: [{ channel, profile: 1 }],
  } as unknown as MoxyOptions);
}
/** Connect an explicitly selected transmitting Rev A converter via an owned host
 * port. No chooser, control writes or native backend loads. Read deadlines cover
 * whole frames across fragments; raw pages and host clocks are never normalized. */
export async function connectMoxy(input: MoxyOptions): Promise<MoxyConnection> {
  const options = snapshotMoxyOptions(input);
  return openByteSession(
    options,
    createMoxyConverterDecoder({
      channels: options.channels,
      corruption: options.corruption,
      maxChunkBytes: options.maxChunkBytes,
    }),
    (packet, meta) => ({
      ...meta,
      packet,
      clock: "host-receipt-no-device-clock" as const,
      lossDetection: "framing-only-no-checksum-or-native-counter" as const,
    }),
    1,
    MoxyError,
  );
}
