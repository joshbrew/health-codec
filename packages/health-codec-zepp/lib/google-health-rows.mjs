import { canonicalJson, sha256 } from './data.mjs';
import { DriveError } from './google-drive.mjs';

const fields = Object.freeze({
  steps: ['steps', 'steps', 'count', p => p.count],
  'heart-rate': ['heartRate', 'heartRate', 'bpm', p => p.beatsPerMinute],
  'heart-rate-variability': ['heartRateVariability', 'hrv', 'ms', p => p.rootMeanSquareOfSuccessiveDifferencesMilliseconds],
  sleep: ['sleep', 'sleep', 'min', p => p.summary?.minutesAsleep],
  'oxygen-saturation': ['oxygenSaturation', 'bloodOxygen', '%', p => p.percentage],
  'nutrition-log': ['nutritionLog', 'nutrition', 'kcal', p => p.energy?.kcal],
  'hydration-log': ['hydrationLog', 'hydration', 'mL', p => p.amountConsumed?.milliliters],
});
export const googleHealthSheetMetrics = Object.freeze(Object.keys(fields));

const forms = {
  FITNESS_BAND: 'fitness-band', WATCH: 'watch', PHONE: 'phone', RING: 'ring', CHEST_STRAP: 'chest-strap',
  SCALE: 'scale', TABLET: 'tablet', HEAD_MOUNTED: 'head-mounted', SMART_DISPLAY: 'smart-display',
};
const platforms = { FITBIT: 'fitbit', FITBIT_WEB_API: 'fitbit', HEALTH_CONNECT: 'health-connect', HEALTH_KIT: 'healthkit', FIT: 'google-fit', NEST: 'nest' };
const label = value => typeof value === 'string' && value.trim() ? value.trim().slice(0, 128) : undefined;
const digits = /^\d+$/;
const instant = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?(?:Z|[+-]\d\d:\d\d)$/;
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const hash = value => sha256(canonicalJson(value));

/** Project one completed list window. Device groups represent source metadata, not hardware serial identities. */
export async function projectGoogleHealthWindow(window, accountAlias) {
  if (!window || window.status !== 'complete' || window.view !== 'list' ||
      !Object.hasOwn(fields, window.dataType) || !/^[a-f0-9]{64}$/.test(window.windowId) || !Array.isArray(window.points) ||
      !/^[A-Za-z0-9_-]{1,128}$/.test(accountAlias)) throw new DriveError('invalid-google-health-window');
  const [nativeField, metric, unit, readValue] = fields[window.dataType];
  const sources = new Map(), occurrences = new Map(), rows = [];
  let missingClock = 0;
  for (const point of window.points) {
    const reading = point?.[nativeField];
    if (!object(reading)) throw new DriveError('invalid-google-health-point');
    const time = reading.sampleTime?.physicalTime ?? (metric === 'sleep' ? reading.interval?.endTime : reading.interval?.startTime);
    const observedAt = typeof time === 'string' && instant.test(time) ? Date.parse(time) : NaN;
    if (!Number.isSafeInteger(observedAt) || observedAt < 0 || observedAt >= 253402300800000) {
      missingClock++;
      continue;
    }
    const source = point.dataSource;
    const device = source?.device;
    const provider = Object.hasOwn(platforms, source?.platform) ? platforms[source.platform] : 'google-health';
    const deviceType = Object.hasOwn(forms, device?.formFactor) ? forms[device.formFactor] : 'unknown';
    const deviceModel = label(device?.displayName);
    const manufacturer = label(device?.manufacturer);
    const sourceKey = JSON.stringify([source?.platform ?? null, deviceType, manufacturer ?? null, deviceModel ?? null, label(source?.application?.packageName) ?? null]);
    if (!sources.has(sourceKey)) sources.set(sourceKey, hash([accountAlias, sourceKey]).then(id => 'gh-' + id.slice(0, 32)));
    const deviceId = await sources.get(sourceKey);
    // Keep edits to named records on the same tracker identity. Unnamed samples keep distinct occurrences.
    const identity = typeof point.name === 'string' && point.name ? ['named', point.name] : ['unnamed', sourceKey, time];
    const identityKey = JSON.stringify(identity);
    const occurrence = occurrences.get(identityKey) ?? 0;
    occurrences.set(identityKey, occurrence + 1);
    const id = await hash([accountAlias, window.dataType, identity, occurrence]);
    const value = readValue(reading);
    const numeric = typeof value === 'string' && digits.test(value) ? Number(value) : value;
    const normalized = Number.isFinite(numeric) && (typeof value !== 'string' || Number.isSafeInteger(numeric)) ? numeric : undefined;
    const nativeJson = canonicalJson({ time, data: reading, ...(source?.platform ? { platform: source.platform } : {}),
      ...(manufacturer ? { manufacturer } : {}), ...(source?.recordingMethod ? { recordingMethod: source.recordingMethod } : {}) });
    rows.push({ id, observedAt, metric, ...(normalized !== undefined ? { value: normalized, unit } : {}),
      provider, deviceId, deviceType, ...(deviceModel ? { deviceModel } : {}), capture: 'cloud',
      ...(nativeJson.length <= 49000 ? { nativeJson } : {}) });
  }
  return { windowId: window.windowId, rows, missingClock };
}
