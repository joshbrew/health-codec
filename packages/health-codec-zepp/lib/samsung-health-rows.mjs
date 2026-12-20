import { canonicalJson, sha256 } from './data.mjs';

export const samsungOrigin = 'com.sec.android.app.shealth';
export const samsungSheetMetrics = Object.freeze(['steps', 'heartRate', 'sleep', 'bloodOxygen', 'nutrition']);
const deviceTypes = ['unknown', 'watch', 'phone', 'scale', 'ring', 'head-mounted', 'fitness-band', 'chest-strap', 'smart-display',
  'consumer-medical-device', 'glasses', 'hearable', 'fitness-machine', 'fitness-equipment', 'portable-computer', 'meter'];
const asleep = new Set(['asleep', 'light', 'deep', 'rem']);
const maxDate = 253402300800000;

function sleepMinutes(stages) {
  const intervals = stages.filter(stage => asleep.has(stage.stage)).sort((a, b) => a.startTimeMs - b.startTimeMs);
  if (!intervals.length) return undefined;
  let end = 0, duration = 0;
  for (const interval of intervals) {
    duration += Math.max(0, interval.endTimeMs - Math.max(end, interval.startTimeMs));
    end = Math.max(end, interval.endTimeMs);
  }
  return duration / 60000;
}

export async function samsungSheetChange(change, metric, scope) {
  const record = change.type === 'upsert' ? change.record : null;
  const id = record?.id ?? change.id;
  if (typeof id !== 'string' || !id || record && (record.provider !== 'health-connect' || record.metric !== metric ||
      record.origin?.appId !== samsungOrigin)) throw Error('samsung-record-source-mismatch');
  const windowId = await sha256(canonicalJson([scope, metric, id]));
  if (!record) return { windowId, rows: [] };
  const origin = record.origin, model = origin.model?.slice(0, 128);
  const deviceId = 'hc-' + (await sha256(canonicalJson([scope, origin.appId, origin.deviceType ?? null, origin.manufacturer ?? null, origin.model ?? null]))).slice(0, 32);
  const base = {
    metric, provider: 'samsung-health', deviceId, deviceType: deviceTypes[origin.deviceType] ?? 'unknown', capture: 'health-connect',
    ...(model ? { deviceModel: model } : {}), ...(origin.deviceType === undefined ? {} : { deviceCode: origin.deviceType }), recordId: windowId,
  };
  const { source, id: rawId, origin: rawOrigin, timestampsMs, values, ...native } = record;
  const detail = canonicalJson({ ...native, origin: rawOrigin });
  const measured = (value, unit) => Number.isFinite(value) ? { value, unit } : {};
  const row = (rowId, observedAt, fields) => {
    if (!Number.isSafeInteger(observedAt) || observedAt < 0 || observedAt >= maxDate) throw Error('samsung-record-time-out-of-range');
    return { ...base, id: rowId, observedAt, ...fields };
  };
  if (record.kind === 'series' && metric === 'heartRate') {
    const occurrences = new Map();
    const rows = await Promise.all(Array.from(timestampsMs, async (time, index) => {
      const occurrence = occurrences.get(time) ?? 0;
      occurrences.set(time, occurrence + 1);
      return row(await sha256(canonicalJson([windowId, time, occurrence])), time, measured(values[index], record.unit));
    }));
    return { windowId, rows };
  }
  let value = {};
  if (record.kind === 'quantity') value = measured(record.value, record.unit);
  if (record.kind === 'sleep') value = measured(sleepMinutes(record.stages), 'min');
  if (record.kind === 'nutrition') {
    const energy = record.nutrients.filter(item => item.name === 'energy' && item.unit === 'kcal');
    if (energy.length === 1) value = measured(energy[0].value, 'kcal');
  }
  return { windowId, rows: [row(windowId, record.kind === 'sleep' ? record.endTimeMs : record.startTimeMs,
    { ...value, ...(detail.length <= 49000 ? { nativeJson: detail } : {}) })] };
}
