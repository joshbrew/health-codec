import {
  CloudError,
  parseCloudJson,
  verifyHmacSha256,
} from "../../../cloud/helpers.js";
import { hwInteger, hwObject, hwText } from "./client.js";
export interface HuaweiNotificationTuple {
  readonly openId: string;
  readonly eventType: string;
  readonly eventTime: number;
}
export function hwBase64(value: string, max = 1024): Uint8Array {
  hwText(value, max * 2);
  if (
    !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
      value,
    )
  )
    throw new CloudError("invalid-input");
  let text: string;
  try {
    text = atob(value);
  } catch {
    throw new CloudError("invalid-input");
  }
  if (text.length > max || btoa(text) !== value)
    throw new CloudError("invalid-input");
  return Uint8Array.from(text, (c) => c.charCodeAt(0));
}
/** Huawei signs ONLY openId_eventType_eventTime. Unsigned metadata, subscription IDs, object IDs and deletion claims must never become trusted data. This returns only the signed tuple for host-authorized reconciliation. */
export function createHuaweiNotificationVerifier(options: {
  readonly secretBase64: string;
  readonly allowedEventTypes: readonly string[];
  readonly maxAgeMs?: number;
  readonly futureSkewMs?: number;
}) {
  const secret = hwBase64(options.secretBase64),
    allowed = new Set(options.allowedEventTypes.map((s) => hwText(s, 400))),
    age = hwInteger(options.maxAgeMs ?? 300000, 1000, 86400000),
    future = hwInteger(options.futureSkewMs ?? 30000, 0, 300000);
  if (!secret.length || !allowed.size || allowed.size > 256)
    throw new CloudError("invalid-input");
  return async (input: {
    readonly body: Uint8Array;
    readonly signatureBase64: string;
    readonly nowMs: number;
  }): Promise<HuaweiNotificationTuple> => {
    if (!(input.body instanceof Uint8Array) || input.body.length > 65536)
      throw new CloudError("capacity");
    let parsed: unknown;
    try {
      parsed = parseCloudJson(
        new TextDecoder("utf-8", { fatal: true }).decode(input.body),
      );
    } catch {
      throw new CloudError("protocol");
    }
    const now = hwInteger(input.nowMs),
      row = hwObject(parsed),
      openId = hwText(row.openId, 1000),
      eventType = hwText(row.eventType, 400),
      eventTime = hwInteger(row.eventTime, 1000000000000),
      signature = hwBase64(input.signatureBase64, 32);
    if (
      signature.length !== 32 ||
      !allowed.has(eventType) ||
      eventTime < now - age ||
      eventTime > now + future
    )
      throw new CloudError("unauthorized");
    const hex = Array.from(signature, (x) =>
      x.toString(16).padStart(2, "0"),
    ).join("");
    if (
      !(await verifyHmacSha256(
        secret,
        new TextEncoder().encode(openId + "_" + eventType + "_" + eventTime),
        hex,
      ))
    )
      throw new CloudError("unauthorized");
    return Object.freeze({ openId, eventType, eventTime });
  };
}
