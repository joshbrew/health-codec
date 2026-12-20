import { canonicalJson, sha256 } from './data.mjs';

function deviceType(model) {
  if (/^(?:apple )?watch(?:\b|\d)/i.test(model ?? '')) return 'watch';
  if (/^iphone(?:\b|\d)/i.test(model ?? '')) return 'phone';
  if (/^ipad(?:\b|\d)/i.test(model ?? '')) return 'tablet';
  return 'unknown';
}

export async function healthKitSheetChange(change, metric, scope) {
  const record = change.type === 'upsert' ? change.record : null;
  const id = record?.id ?? change.id;
  if (typeof id !== 'string' || !id || record && (record.provider !== 'healthkit' || record.metric !== metric)) {
    throw Error('healthkit-record-source-mismatch');
  }
  const windowId = await sha256(canonicalJson([scope, metric, id]));
  if (!record) return { windowId, rows: [] };
  const { source, id: rawId, ...native } = record;
  const { origin } = native;
  const model = origin.model?.slice(0, 128);
  const deviceId = 'hk-' + (await sha256(canonicalJson([scope, origin.appId, origin.manufacturer ?? null, origin.model ?? null]))).slice(0, 32);
  let fields;
  if (record.kind === 'quantity') fields = { value: record.value, unit: record.unit };
  else if (record.kind === 'sleep') fields = { value: (record.endTimeMs - record.startTimeMs) / 60000, unit: 'min' };
  else if (record.kind === 'nutrition') {
    native.nutrients = record.nutrients.map(({ id, ...nutrient }) => nutrient);
    const energy = record.nutrients.filter(item => item.name === 'energy' && item.unit === 'kcal');
    if (energy.length === 1) fields = { value: energy[0].value, unit: 'kcal' };
  } else throw Error('unexpected-healthkit-sheet-record');
  // HealthKit timestamps may contain fractional milliseconds. Keep the exact native times in the detail cell.
  const observedAt = Math.floor(record.startTimeMs);
  if (!Number.isSafeInteger(observedAt) || observedAt < 0 || observedAt >= 253402300800000) throw Error('healthkit-record-time-out-of-range');
  const nativeJson = canonicalJson(native);
  if (nativeJson.length > 49000) throw Error('healthkit-record-detail-limit');
  return { windowId, rows: [{
    ...fields, metric: metric === 'sleep' ? 'sleepStage' : metric, provider: 'healthkit', capture: 'healthkit',
    id: windowId, recordId: windowId, observedAt, deviceId, deviceType: deviceType(model), ...(model ? { deviceModel: model } : {}), nativeJson,
  }] };
}
