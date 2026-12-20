import { foregroundFields, foregroundMetrics, passiveFields } from '../app/lib/metric-catalog.js';
import { sensorMetrics, validateSnapshot } from '../app/lib/snapshot.js';
export { sensorMetrics, sensorSchema, validateSnapshot, canonicalJson } from '../app/lib/snapshot.js';

/** Apply device consent before transport; omitted metrics never enter raw archives or summaries. */
export function selectSnapshot(input, selection) {
  if (!Array.isArray(selection) || !selection.length || selection.some(key => !sensorMetrics.includes(key)) || new Set(selection).size !== selection.length) throw Error('invalid-selection');
  const result = { schema: input.schema, observedAt: input.observedAt };
  for (const key of ['capture', 'device', 'part', ...selection]) if (input[key] !== undefined) result[key] = input[key];
  return validateSnapshot(result);
}
export async function sha256(text) {
  const bytes = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}
/** A compact index aids apps; native metrics remain under data without unit conversion or substituted zeroes. */
export function summarizeSnapshot(snapshot) {
  const quantities = {};
  if (snapshot.heartRate) {
    const { samples, dropped, ...values } = snapshot.heartRate;
    quantities.heartRate = { ...values, unit: 'bpm' };
    if (samples !== undefined) quantities.heartRate.sampleCount = samples.length;
    if (dropped !== undefined) quantities.heartRate.dropped = dropped;
  }
  const summarizeUpdates = reading => {
    const { updates, ...native } = reading;
    return updates ? { ...native, sampleCount: updates.length } : native;
  };
  if (snapshot.steps) quantities.steps = { ...summarizeUpdates(snapshot.steps), unit: 'count' };
  if (snapshot.sleep) quantities.sleep = { totalMinutes: snapshot.sleep.info?.totalTime ?? null, score: snapshot.sleep.info?.score ?? null };
  for (const metric of Object.keys(passiveFields)) if (snapshot[metric]) quantities[metric] = summarizeUpdates(snapshot[metric]);
  for (const metric of foregroundMetrics) {
    const series = snapshot[metric];
    if (series) quantities[metric] = { unit: foregroundFields[metric].unit, sampleCount: series.samples.length, dropped: series.dropped };
  }
  return quantities;
}
