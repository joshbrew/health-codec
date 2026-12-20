import { vibratorInteger as int } from "./vibrator-request.js";
import { fullSdk, nativeFloat } from "./envelope-response.js";
import type {
  AndroidVibratorCapabilities,
  AndroidVibratorOpened,
  AndroidVibratorCancellation,
} from "./vibrator-types.js";
export const validVibratorCapabilities = (
  c: AndroidVibratorCapabilities,
): boolean =>
  !!c &&
  c.platform === "android" &&
  int(c.sdkInt, 26, 2147483647) &&
  fullSdk(c.sdkInt, c.sdkIntFull) &&
  [
    c.watchDevice,
    c.hasVibrator,
    c.hasAmplitudeControl,
    c.vibratePermissionGranted,
  ].every((x) => typeof x === "boolean") &&
  (c.sdkInt < 31
    ? !Object.hasOwn(c, "vibratorId")
    : int(c.vibratorId, -1, 2147483647)) &&
  c.effectSupportQuery === c.sdkInt >= 30 &&
  c.primitiveSupportQuery === c.sdkInt >= 30 &&
  c.individualPrimitiveSupportReliable === c.sdkInt >= 31 &&
  c.primitiveDurationsQuery === c.sdkInt >= 31 &&
  c.vibrationAttributes === c.sdkInt >= 33 &&
  c.relativePrimitiveDelays === c.sdkInt >= 36 &&
  c.repeatingEffects === c.sdkInt >= 36 &&
  c.envelopeEffects === c.sdkInt >= 36 &&
  c.frequencyProfileQuery === c.sdkInt >= 36 &&
  c.timelineEffects === (c.sdkIntFull ?? 0) >= 3700002 &&
  c.presetQueries === (c.sdkIntFull ?? 0) >= 3700002 &&
  (c.sdkInt >= 34
    ? nativeFloat(c.resonantFrequencyHz) && nativeFloat(c.qFactor)
    : !Object.hasOwn(c, "resonantFrequencyHz") &&
      !Object.hasOwn(c, "qFactor")) &&
  c.maxEnvelopeControlPoints === 256 &&
  c.maxEffectDepth === 8 &&
  c.maxEffectEntries === 8192 &&
  c.completion === false &&
  c.physicalOutput === "unknown" &&
  c.maximumFutureDeadlineMs === 60000 &&
  c.maxWaveformEntries === 4096 &&
  c.maxCompositionPrimitives === 256 &&
  c.maxSupportIds === 64;
export const validVibratorOpened = (v: AndroidVibratorOpened): boolean =>
  !!v &&
  typeof v.session === "string" &&
  v.session.length > 0 &&
  int(v.nativeTimeMs) &&
  typeof v.hostActive === "boolean" &&
  validVibratorCapabilities(v.capabilities);
export const cancelAck = (v: AndroidVibratorCancellation, session: string) =>
  !!v &&
  v.session === session &&
  v.method === "cancel" &&
  v.cancelRequested === true &&
  int(v.nativeTimeMs);

export const dense = (
  a: unknown,
  length: number,
  check: (value: unknown, index: number) => boolean,
): boolean =>
  Array.isArray(a) &&
  a.length === length &&
  Array.from({ length }, (_, i) => {
    const d = Object.getOwnPropertyDescriptor(a, String(i));
    return !!d && "value" in d && check(d.value, i);
  }).every(Boolean);
export const sameIds = (a: readonly number[], b: readonly number[]) =>
  dense(a, b.length, (n, i) => n === b[i]);
