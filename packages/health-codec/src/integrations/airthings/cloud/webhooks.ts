import { CloudError } from "../../../cloud/helpers.js";
import type { CloudWebhook, VerifiedCloudEvent } from "../../../cloud/types.js";
import { fields, text, int } from "./common.js";
import {
  decodeAirthingsWebhook,
  canonicalAirthingsPush,
  pushObject,
} from "./push-codec.js";
import { airthingsWebhookTypes } from "./push-types.js";
import type {
  AirthingsWebhookType,
  AirthingsWebhookHint,
} from "./push-types.js";
export interface AirthingsWebhookOptions {
  /** Native authorized upstream membership,not an app participant ID. */
  readonly accountId: string;
  /** Exact observed dashboard configuration source URL. It is compared,never fetched. */
  readonly source: string;
  readonly serialNumbers: readonly string[];
  readonly headerName: string;
  readonly secret: string;
  /** Existing Business provider metric names,chosen by the host. No event payload is admitted as a health record. */
  readonly metricsByEventType: Readonly<
    Partial<Record<AirthingsWebhookType, readonly string[]>>
  >;
  /** Reconciliation requires an explicit UTC offset in envelope.time;default15minutes old and60seconds future tolerance. */
  readonly maximumAgeMs?: number;
  readonly futureSkewMs?: number;
}
const digest = async (bytes: Uint8Array) =>
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes.slice().buffer)),
  encoder = new TextEncoder();
const hex = (bytes: Uint8Array) =>
  [...bytes].map((v) => v.toString(16).padStart(2, "0")).join("");
/** Native static-header authentication,not an invented HMAC signature. Separate authenticated hints from freshness-checked REST reconciliation. */
export function createAirthingsWebhookVerifier(input: AirthingsWebhookOptions) {
  const o = fields(input, [
      "accountId",
      "source",
      "serialNumbers",
      "headerName",
      "secret",
      "metricsByEventType",
      "maximumAgeMs",
      "futureSkewMs",
    ]),
    accountId = text(o.accountId, 128),
    source = text(o.source, 2048),
    header = text(o.headerName, 128).toLowerCase(),
    secret = text(o.secret, 4096),
    age = int(o.maximumAgeMs ?? 900000, 1000, 86400000),
    future = int(o.futureSkewMs ?? 60000, 0, 3600000);
  if (
    !/^[a-z][a-z0-9-]*$/.test(header) ||
    [
      "content-type",
      "content-length",
      "host",
      "cookie",
      "authorization",
    ].includes(header) ||
    secret.length < 32
  )
    throw new CloudError("invalid-input");
  let url: URL;
  try {
    url = new URL(source);
  } catch {
    throw new CloudError("invalid-input");
  }
  if (
    url.origin !== "https://dashboard.airthings.com" ||
    !url.pathname.startsWith("/integrations/") ||
    url.username ||
    url.password ||
    url.hash
  )
    throw new CloudError("invalid-input");
  if (
    !Array.isArray(o.serialNumbers) ||
    !o.serialNumbers.length ||
    o.serialNumbers.length > 1024
  )
    throw new CloudError("invalid-input");
  const serials = new Set(o.serialNumbers.map((v) => text(v, 128)));
  if (serials.size !== o.serialNumbers.length)
    throw new CloudError("invalid-input");
  const nativeTypes = Object.values(airthingsWebhookTypes),
    mapping = fields(o.metricsByEventType, nativeTypes),
    metrics = new Map<AirthingsWebhookType, readonly string[]>();
  for (const [k, v] of Object.entries(mapping)) {
    if (!Array.isArray(v) || !v.length || v.length > 64)
      throw new CloudError("invalid-input");
    const names = v.map((s) => text(s, 128));
    if (
      new Set(names).size !== names.length ||
      names.some((s) => !/^[a-zA-Z0-9][a-zA-Z0-9._:@-]*$/.test(s))
    )
      throw new CloudError("invalid-input");
    metrics.set(k as AirthingsWebhookType, Object.freeze(names));
  }
  if (!metrics.size) throw new CloudError("invalid-input");
  const expected = digest(encoder.encode(secret));
  async function verify(input: CloudWebhook): Promise<AirthingsWebhookHint> {
    if (!input || !(input.body instanceof Uint8Array))
      throw new CloudError("invalid-input");
    if (input.body.length > 65536) throw new CloudError("capacity");
    const headers = pushObject(input.headers),
      names = Reflect.ownKeys(headers);
    if (names.length > 64) throw new CloudError("capacity");
    let token: string | undefined;
    const seen = new Set<string>();
    for (const k of names) {
      const d = Object.getOwnPropertyDescriptor(headers, k)!;
      if (
        typeof k !== "string" ||
        !("value" in d) ||
        !d.enumerable ||
        typeof d.value !== "string" ||
        d.value.length > 4096
      )
        throw new CloudError("unauthorized");
      const key = k.toLowerCase();
      if (seen.has(key)) throw new CloudError("unauthorized");
      seen.add(key);
      if (key === header) token = d.value;
    }
    if (token === undefined) throw new CloudError("unauthorized");
    const body = Uint8Array.from(input.body),
      actual = await digest(encoder.encode(token)),
      wanted = await expected;
    let mismatch = 0;
    for (let i = 0; i < 32; i++) mismatch |= actual[i] ^ wanted[i];
    if (mismatch) throw new CloudError("unauthorized");
    const decoded = decodeAirthingsWebhook(body),
      event = decoded.message;
    if (
      event.source !== source ||
      !metrics.has(event.type) ||
      event.data.some((row) => !serials.has(row.serialNumber))
    )
      throw new CloudError("forbidden");
    const fingerprint = hex(
      await digest(
        encoder.encode(canonicalAirthingsPush({ accountId, event })),
      ),
    );
    return {
      event,
      raw: decoded.raw,
      fingerprint,
      authentication: "configured-static-header",
      signedFreshness: false,
      hintOnly: true,
    };
  }
  return Object.freeze({
    verify,
    /** Attach to the selected Business provider's verifyWebhook. Durable engine dedup/quotas apply;only fixed host metrics are re-read. */
    async verifyForReconciliation(
      input: CloudWebhook & {
        readonly nowMs: number;
        readonly signal: AbortSignal;
      },
    ): Promise<VerifiedCloudEvent> {
      if (input.signal.aborted) throw new CloudError("closed");
      const now = int(input.nowMs, 0, 8640000000000000),
        hint = await verify(input);
      if (input.signal.aborted) throw new CloudError("closed");
      const native = hint.event.time;
      if (!/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(native))
        throw new CloudError("protocol");
      const time = Date.parse(native);
      if (!Number.isFinite(time) || time < now - age || time > now + future)
        throw new CloudError("forbidden");
      return {
        id: hint.fingerprint,
        providerUserId: accountId,
        metrics: metrics.get(hint.event.type)!,
      };
    },
  });
}
