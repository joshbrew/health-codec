import { CloudError } from "../../../cloud/helpers.js";
import type { Json } from "../../../cloud/types.js";
import { airthingsWebhookTypes } from "./push-types.js";
import type {
  AirthingsPublisherKind,
  AirthingsPublisherMessage,
  AirthingsDecodedPush,
  AirthingsWebhookEnvelope,
  AirthingsWebhookType,
} from "./push-types.js";
const sampleFields = [
  "temp",
  "humidity",
  "co2",
  "tvoc",
  "pressure",
  "pressureDifference",
  "radonShortTermAvg",
  "pm1",
  "pm25",
  "pm10",
  "light",
  "lux",
  "soundLevelA",
  "rssi",
  "batteryPercentage",
];
export function pushObject(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v))
    throw new CloudError("protocol");
  return v as Record<string, unknown>;
}
export function pushText(v: unknown, max = 512): string {
  if (
    typeof v !== "string" ||
    !v.length ||
    v.length > max ||
    /[\x00-\x1f\x7f]/.test(v)
  )
    throw new CloudError("protocol");
  return v;
}
export function pushArray(v: unknown, max = 1024): unknown[] {
  if (!Array.isArray(v) || v.length > max) throw new CloudError("protocol");
  return v;
}
function numberFields(v: Record<string, unknown>, keys: readonly string[]) {
  for (const k of keys)
    if (
      Object.hasOwn(v, k) &&
      v[k] !== null &&
      (typeof v[k] !== "number" || !Number.isFinite(v[k]))
    )
      throw new CloudError("protocol");
}
function dictionary(v: unknown) {
  const o = pushObject(v);
  for (const value of Object.values(o))
    if (value !== null && typeof value !== "string")
      throw new CloudError("protocol");
}
function row(
  v: unknown,
  metadata = false,
  keys: readonly string[] = sampleFields,
) {
  const o = pushObject(v);
  pushText(o.serialNumber, 128);
  pushText(o.recorded, 128);
  for (const k of ["sensorUnits", "ratings"])
    if (Object.hasOwn(o, k)) dictionary(o[k]);
  for (const k of ["deviceName", "locationName", "connectionType"])
    if (Object.hasOwn(o, k) && o[k] !== null) pushText(o[k]);
  numberFields(o, keys);
  if (metadata) {
    if (o.lastSeenDevices !== undefined)
      for (const s of pushArray(o.lastSeenDevices)) pushText(s, 128);
    if (o.devices !== undefined) {
      for (const [k, value] of Object.entries(pushObject(o.devices))) {
        pushText(k, 128);
        const d = pushObject(value);
        for (const name of ["type", "productName"])
          if (Object.hasOwn(d, name) && d[name] !== null) pushText(d[name]);
        numberFields(d, ["rssi"]);
        if (
          Object.hasOwn(d, "lastSeen") &&
          d.lastSeen !== null &&
          typeof d.lastSeen !== "string" &&
          (typeof d.lastSeen !== "number" || !Number.isFinite(d.lastSeen))
        )
          throw new CloudError("protocol");
      }
    }
  }
}
/**64KiB,4096 nodes,16 nested levels;one owned byte copy and standard JSON parse. Unknown fields are preserved. */
export function parseAirthingsPush(
  input: Uint8Array,
): AirthingsDecodedPush<Record<string, unknown>> {
  if (!(input instanceof Uint8Array) || input.length < 2)
    throw new CloudError("protocol");
  if (input.length > 65536) throw new CloudError("capacity");
  const raw = Uint8Array.from(input);
  let message: unknown;
  try {
    message = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw));
  } catch {
    throw new CloudError("protocol");
  }
  let nodes = 0;
  const walk = (v: unknown, depth: number) => {
    if (++nodes > 4096 || depth > 16) throw new CloudError("capacity");
    if (typeof v === "number" && !Number.isFinite(v))
      throw new CloudError("protocol");
    if (v && typeof v === "object")
      for (const value of Object.values(v)) walk(value, depth + 1);
  };
  walk(message, 0);
  return {
    message: pushObject(message),
    raw,
    retainedBytes: raw.byteLength * 8 + nodes * 128 + 1024,
  };
}
/** Current MQTT Publisher sample/metadata contract;the retired broker format is not inferred. */
export function decodeAirthingsPublisher<
  const K extends AirthingsPublisherKind,
>(
  kind: K,
  input: Uint8Array,
): AirthingsDecodedPush<AirthingsPublisherMessage<K>> {
  if (kind !== "sample" && kind !== "metadata")
    throw new CloudError("invalid-input");
  const decoded = parseAirthingsPush(input);
  row(
    decoded.message,
    kind === "metadata",
    kind === "metadata" ? [] : sampleFields,
  );
  return decoded as unknown as AirthingsDecodedPush<
    AirthingsPublisherMessage<K>
  >;
}
/** All seven current webhook event types. Sender text clocks/specVersion and original bytes stay native. */
export function decodeAirthingsWebhook(
  input: Uint8Array,
): AirthingsDecodedPush<AirthingsWebhookEnvelope> {
  const decoded = parseAirthingsPush(input),
    e = decoded.message,
    type = pushText(e.type);
  if (
    !Object.values(airthingsWebhookTypes).includes(
      type as AirthingsWebhookType,
    ) ||
    e.specVersion !== "0.2" ||
    e.dataContentType !== "application/json"
  )
    throw new CloudError("protocol");
  pushText(e.id, 128);
  pushText(e.source, 2048);
  pushText(e.time, 128);
  if (e.labels !== undefined) pushObject(e.labels);
  const rows = pushArray(e.data),
    fields =
      type === airthingsWebhookTypes.mold
        ? ["mold"]
        : type === airthingsWebhookTypes.virusRisk
          ? ["virusRisk"]
          : type === airthingsWebhookTypes.hourlyRadon
            ? ["hourlyRadon"]
            : type === airthingsWebhookTypes.occupancy
              ? ["occupants", "occupantsLower", "occupantsUpper"]
              : type === airthingsWebhookTypes.ventilation
                ? ["airflow", "airExchangeRate"]
                : sampleFields;
  for (const r of rows)
    row(
      r,
      type === airthingsWebhookTypes.metadata,
      type === airthingsWebhookTypes.metadata ? [] : fields,
    );
  return decoded as unknown as AirthingsDecodedPush<AirthingsWebhookEnvelope>;
}
/** Stable fingerprint input;array order and every native extension survive,object key order/JSON whitespace do not define delivery identity. */
export function canonicalAirthingsPush(value: unknown): string {
  const visit = (v: unknown): Json =>
    v && typeof v === "object"
      ? Array.isArray(v)
        ? v.map(visit)
        : Object.fromEntries(
            Object.keys(v)
              .sort()
              .map((k) => [k, visit((v as Record<string, unknown>)[k])]),
          )
      : (v as Json);
  return JSON.stringify(visit(value));
}
