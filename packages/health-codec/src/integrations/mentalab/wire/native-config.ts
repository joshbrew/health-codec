import { mwInteger, mwObject } from "./codec.js";
import { mwSource, mwWireConfig } from "./client.js";
import { MentalabWireError } from "./types.js";
import type {
  MentalabControl,
  MentalabNativeOptions,
  MentalabInfoPin,
} from "./native-types.js";
const controls: readonly MentalabControl[] = [
  "samplingRate",
  "impedance",
  "testSignal",
  "formatMemory",
  "resetSettings",
];
export function mentalabNativeConfig<G extends readonly MentalabControl[]>(
  input: MentalabNativeOptions<G>,
) {
  const v = mwObject(input),
    allowed = [
      "profile",
      "timestampBytes",
      "maxPayloadBytes",
      "source",
      "transport",
      "expectedInfo",
      "controls",
      "maxQueuedPackets",
      "maxQueuedBytes",
      "commandTimeoutMs",
      "commandTimeNs",
      "timeoutMs",
      "closeTimeoutMs",
      "maxChunkBytes",
      "signal",
    ];
  if (Object.keys(v).some((k) => !allowed.includes(k)))
    throw new MentalabWireError("input");
  const wire = mwWireConfig(v),
    source = mwSource(v.source),
    t = mwObject(v.transport),
    kind = t.kind;
  const keys =
    kind === "bluetooth"
      ? ["kind", "device", "expectedDeviceId"]
      : kind === "usb"
        ? ["kind", "port"]
        : ["kind", "protocol", "openPort"];
  if (
    !["bluetooth", "usb", "host"].includes(kind as string) ||
    Object.keys(t).length !== keys.length ||
    Object.keys(t).some((k) => !keys.includes(k))
  )
    throw new MentalabWireError("input");
  if (
    kind === "bluetooth" &&
    (typeof t.expectedDeviceId !== "string" ||
      !t.expectedDeviceId.length ||
      t.expectedDeviceId.length > 256 ||
      !t.device)
  )
    throw new MentalabWireError("input");
  if (
    kind === "usb" &&
    (!t.port || typeof (t.port as { getInfo?: unknown }).getInfo !== "function")
  )
    throw new MentalabWireError("input");
  if (
    kind === "host" &&
    (!["ble", "usb"].includes(t.protocol as string) ||
      typeof t.openPort !== "function")
  )
    throw new MentalabWireError("input");
  const grants = v.controls ?? [];
  if (
    !Array.isArray(grants) ||
    grants.length > 5 ||
    Reflect.ownKeys(grants).length !== grants.length + 1
  )
    throw new MentalabWireError("input");
  const seen = new Set<MentalabControl>();
  for (let i = 0; i < grants.length; i++) {
    const d = Object.getOwnPropertyDescriptor(grants, String(i));
    if (
      !d ||
      !("value" in d) ||
      !controls.includes(d.value) ||
      seen.has(d.value)
    )
      throw new MentalabWireError("input");
    seen.add(d.value);
  }
  let expectedInfo: MentalabInfoPin | undefined;
  if (v.expectedInfo !== undefined) {
    const p = mwObject(v.expectedInfo);
    if (
      Object.keys(p).some(
        (k) => !["id", "firmwareWord", "boardId"].includes(k),
      ) ||
      !Object.keys(p).length
    )
      throw new MentalabWireError("input");
    if (p.id !== undefined && ![96, 97, 98, 99, 100].includes(p.id as number))
      throw new MentalabWireError("input");
    if (p.firmwareWord !== undefined) mwInteger(p.firmwareWord, 0, 65535);
    if (
      p.boardId !== undefined &&
      (typeof p.boardId !== "string" || p.boardId.length > 256)
    )
      throw new MentalabWireError("input");
    expectedInfo = p as MentalabInfoPin;
  }
  if (
    (v.commandTimeNs !== undefined && typeof v.commandTimeNs !== "function") ||
    (v.signal !== undefined && !(v.signal instanceof AbortSignal))
  )
    throw new MentalabWireError("input");
  const limits = {
    maxQueuedPackets: mwInteger(v.maxQueuedPackets ?? 512, 1, 65536),
    maxQueuedBytes: mwInteger(v.maxQueuedBytes ?? 8388608, 1024, 67108864),
    commandTimeoutMs: mwInteger(v.commandTimeoutMs ?? 5000, 1, 120000),
    timeoutMs: mwInteger(v.timeoutMs ?? 15000, 1, 300000),
    closeTimeoutMs: mwInteger(v.closeTimeoutMs ?? 2000, 1, 30000),
    maxChunkBytes: mwInteger(v.maxChunkBytes ?? 65536, 1, 1048576),
  };
  return {
    wire,
    source,
    transport: t as unknown as MentalabNativeOptions["transport"],
    controls: [...seen],
    expectedInfo,
    commandTimeNs: (v.commandTimeNs ??
      (() => BigInt(Date.now()) * 1000000n)) as () => bigint,
    signal: v.signal as AbortSignal | undefined,
    limits,
    protocol: (kind === "usb" || (kind === "host" && t.protocol === "usb")
      ? "usb"
      : "ble") as "usb" | "ble",
    acquisition: (kind === "host" ? "host-native" : kind) as
      "host-native" | "usb" | "bluetooth",
  };
}
