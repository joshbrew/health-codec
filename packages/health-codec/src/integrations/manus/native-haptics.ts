import {
  ManusDataError,
  snapshotManusInput,
  manusFingerPowers,
} from "./reader.js";
import type { ManusDecodeOptions } from "./reader.js";
import type { ManusFingerPowers } from "./types.js";
/** A native owner receipt,not a physical observation. cueId and expiry retain the native uint64 domain. */
export interface ManusStopReceipt {
  readonly gloveId: number;
  readonly cueId: bigint;
  readonly reason: string;
  readonly outcome: "idle" | "sdk-zero-dispatched" | "unconfirmed";
  readonly attempted: boolean;
  readonly identityVerified: boolean;
  readonly lookupCode?: number;
  readonly sdkCode?: number;
  readonly physicalConfirmation: "not-reported";
}
export interface ManusVibrationReceipt {
  readonly gloveId: number;
  readonly cueId: bigint;
  /** Native process monotonic clock,not UTC or a JavaScript timer deadline. */
  readonly expiresMonotonicNs: bigint;
  readonly sdkCode: 0;
  readonly accepted: true;
  readonly replaced?: ManusStopReceipt;
  /** Actual dispatched native float32 values in thumb..pinky order. */ readonly powers: ManusFingerPowers;
  readonly physicalConfirmation: "not-reported";
}
export interface ManusHapticsStatus {
  readonly enabled: boolean;
  readonly quarantined: boolean;
  readonly active: readonly {
    readonly gloveId: number;
    readonly cueId: bigint;
    readonly expiresMonotonicNs: bigint;
    readonly uncertain: boolean;
  }[];
  /** Bounded one-entry-per-authorized-glove history. idle stop requests do not overwrite a real stop record. */
  readonly lastStops: readonly ManusStopReceipt[];
}
const fail = (): never => {
  throw new ManusDataError("format");
};
const object = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) && !ArrayBuffer.isView(v)
    ? (v as Record<string, unknown>)
    : fail();
const number = (v: unknown, min = 1, max = 4294967295): number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= min && v <= max
    ? v
    : fail();
const bigint = (v: unknown, min = 1n, max = 18446744073709551615n): bigint =>
  typeof v === "bigint" && v >= min && v <= max ? v : fail();
function stop(input: unknown): ManusStopReceipt {
  const r = object(input),
    gloveId = number(r.gloveId),
    cueId = bigint(r.cueId, 0n, 9007199254740991n);
  if (
    typeof r.reason !== "string" ||
    !r.reason ||
    r.reason.length > 64 ||
    r.reason.includes("\0") ||
    typeof r.attempted !== "boolean" ||
    typeof r.identityVerified !== "boolean" ||
    r.physicalConfirmation !== "not-reported"
  )
    fail();
  for (const k of ["lookupCode", "sdkCode"])
    if (r[k] !== undefined) number(r[k], -2147483648, 2147483647);
  if (r.outcome === "idle") {
    if (
      cueId !== 0n ||
      r.attempted ||
      r.identityVerified ||
      r.lookupCode !== undefined ||
      r.sdkCode !== undefined
    )
      fail();
  } else if (r.outcome === "sdk-zero-dispatched") {
    if (
      !cueId ||
      !r.attempted ||
      !r.identityVerified ||
      r.lookupCode !== 0 ||
      r.sdkCode !== 0
    )
      fail();
  } else if (r.outcome === "unconfirmed") {
    if (
      !cueId ||
      r.attempted !== r.identityVerified ||
      (r.attempted && r.lookupCode !== 0) ||
      (!r.attempted && r.sdkCode !== undefined) ||
      r.sdkCode === 0
    )
      fail();
  } else fail();
  return Object.freeze({ ...r, gloveId, cueId }) as unknown as ManusStopReceipt;
}
/** Internal projection of one already bounded snapshot;shared by the close reader. */
export function projectManusHapticsStatus(input: unknown): ManusHapticsStatus {
  const r = object(input);
  if (
    typeof r.enabled !== "boolean" ||
    typeof r.quarantined !== "boolean" ||
    !Array.isArray(r.active) ||
    r.active.length > 32 ||
    !Array.isArray(r.lastStops) ||
    r.lastStops.length > 32
  )
    fail();
  const active = (r.active as unknown[]).map((x) => {
    const a = object(x);
    if (typeof a.uncertain !== "boolean" || (a.uncertain && !r.quarantined))
      fail();
    return Object.freeze({
      ...a,
      gloveId: number(a.gloveId),
      cueId: bigint(a.cueId, 1n, 9007199254740991n),
      expiresMonotonicNs: bigint(a.expiresMonotonicNs),
      uncertain: a.uncertain as boolean,
    });
  });
  const lastStops = (r.lastStops as unknown[]).map(stop);
  for (const a of [active, lastStops])
    if (new Set(a.map((x) => x.gloveId)).size !== a.length) fail();
  if (!r.enabled && (r.quarantined || active.length || lastStops.length))
    fail();
  return Object.freeze({
    ...r,
    enabled: r.enabled as boolean,
    quarantined: r.quarantined as boolean,
    active: Object.freeze(active),
    lastStops: Object.freeze(lastStops),
  });
}
/** Validate an owned native finite-output stop receipt. No native/physical command is executed. */
export function decodeManusStopReceipt(
  input: unknown,
  options: ManusDecodeOptions = {},
): ManusStopReceipt {
  return stop(snapshotManusInput(input, options).value);
}
/** Validate native finite-output status,including unresolved cues and sticky quarantine. */
export function decodeManusHapticsStatus(
  input: unknown,
  options: ManusDecodeOptions = {},
): ManusHapticsStatus {
  return projectManusHapticsStatus(snapshotManusInput(input, options).value);
}
/** Successful dispatch only. A rejected SDK call throws in the native owner;it is not fabricated as accepted:false. */
export function decodeManusVibrationReceipt(
  input: unknown,
  options: ManusDecodeOptions = {},
): ManusVibrationReceipt {
  const r = object(snapshotManusInput(input, options).value),
    gloveId = number(r.gloveId),
    cueId = bigint(r.cueId, 1n, 9007199254740991n),
    expiresMonotonicNs = bigint(r.expiresMonotonicNs);
  if (
    r.accepted !== true ||
    r.sdkCode !== 0 ||
    r.physicalConfirmation !== "not-reported"
  )
    fail();
  const replaced = r.replaced === undefined ? undefined : stop(r.replaced);
  if (
    replaced &&
    (replaced.gloveId !== gloveId ||
      replaced.cueId >= cueId ||
      replaced.outcome !== "sdk-zero-dispatched")
  )
    fail();
  return Object.freeze({
    ...r,
    gloveId,
    cueId,
    expiresMonotonicNs,
    powers: manusFingerPowers(r.powers),
    ...(replaced ? { replaced } : {}),
  }) as unknown as ManusVibrationReceipt;
}
