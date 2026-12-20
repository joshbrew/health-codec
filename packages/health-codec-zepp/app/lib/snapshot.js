import { defaultMetrics, foregroundFields, foregroundMetrics, liveSampleLimit, passiveFields, updateMetrics, updateSampleLimit } from './metric-catalog.js';

/** Portable Zepp sensor envelope. No account identifiers or cloud credentials belong in this payload. */
export const sensorMetrics = Object.freeze([...defaultMetrics, ...Object.keys(passiveFields), ...foregroundMetrics]);
export const sensorSchema = 'health-codec.zepp.snapshot.v1';
const validTime = value => Number.isSafeInteger(value) && value >= 0 && value <= 8.64e15;
const validDropped = value => Number.isSafeInteger(value) && value >= 0;
/** One canonical snapshot validator for watch companion and archive boundaries.
 * @param {unknown} input
 * @returns {import('../../lib/data.mjs').ZeppSnapshot} Detached validated native data.
 */
export function validateSnapshot(input) {
  input = JSON.parse(canonicalJson(input));
  if (!input || input.schema !== sensorSchema || !validTime(input.observedAt)) throw Error('invalid-snapshot');
  const keys = Object.keys(input);
  if (keys.some(key => !['schema', 'observedAt', 'capture', 'device', 'part', ...sensorMetrics].includes(key))) throw Error('unknown-snapshot-field');
  if (input.part !== undefined && (!Number.isInteger(input.part) || input.part < 0 || input.part >= 64)) throw Error('invalid-snapshot-part');
  const found = sensorMetrics.filter(key => input[key] !== undefined);
  if (!found.length) throw Error('no-selected-metrics');
  for (const metric of found) {
    if (!input[metric] || typeof input[metric] !== 'object' || Array.isArray(input[metric])) throw Error('invalid-metric');
    const allowed = metric === 'heartRate' ? ['current', 'last', 'resting', 'samples', 'dropped'] :
      metric === 'steps' ? ['current', 'target'] : metric === 'sleep' ? ['info', 'stages', 'stageConstants'] :
        foregroundMetrics.includes(metric) ? ['samples', 'dropped'] : passiveFields[metric];
    const reading = input[metric];
    const hasUpdates = updateMetrics.includes(metric);
    if (Object.keys(reading).some(key => !allowed.includes(key) && !(hasUpdates && (key === 'updates' || key === 'dropped')))) throw Error('unknown-metric-field');
    if (hasUpdates && (reading.updates !== undefined || reading.dropped !== undefined)) {
      const { updates, dropped } = reading;
      if (input.capture !== 'foreground-live' || dropped !== undefined && !validDropped(dropped) ||
          !Array.isArray(updates) || !updates.length || updates.length > updateSampleLimit || updates.some(point => {
            if (!point || typeof point !== 'object' || Array.isArray(point) || !validTime(point.observedAt)) return true;
            const { observedAt, ...native } = point;
            return !Object.keys(native).length || Object.keys(native).some(key => !allowed.includes(key) || !Number.isFinite(native[key]));
          })) throw Error('invalid-metric-updates');
    }
  }
  const finite = (value) => value === undefined || value === null || typeof value === 'number' && Number.isFinite(value);
  for (const key of ['current', 'last', 'resting']) if (input.heartRate && !finite(input.heartRate[key])) throw Error('invalid-heart-rate');
  for (const key of ['current', 'target']) if (input.steps && !finite(input.steps[key])) throw Error('invalid-steps');
  for (const metric of Object.keys(passiveFields)) {
    if (input[metric] && (!Object.keys(input[metric]).length || passiveFields[metric].some(field =>
      input[metric][field] !== undefined && !Number.isFinite(input[metric][field])))) {
      throw Error('invalid-passive-reading');
    }
  }
  if (input.heartRate) {
    const { samples, dropped } = input.heartRate;
    if (samples !== undefined && (!Array.isArray(samples) || samples.length > liveSampleLimit ||
        samples.some(point => !point || Object.keys(point).length !== 2 || !Number.isFinite(point.bpm) ||
          !validTime(point.observedAt)))) {
      throw Error('invalid-heart-rate-batch');
    }
    if (dropped !== undefined && !validDropped(dropped)) throw Error('invalid-heart-rate-batch');
  }
  for (const metric of foregroundMetrics) {
    if (!input[metric]) continue;
    const { samples, dropped } = input[metric];
    if (input.capture !== 'foreground-live' || !validDropped(dropped) || !Array.isArray(samples) || !samples.length ||
        samples.length > foregroundFields[metric].limit || samples.some(point => !Array.isArray(point) ||
          point.length !== foregroundFields[metric].width || !validTime(point[0]) || !point.every(Number.isFinite) ||
          (metric === 'location' && (Math.abs(point[1]) > 90 || Math.abs(point[2]) > 180)) ||
          (metric === 'compass' && (point[1] < 0 || point[1] > 360)))) throw Error('invalid-foreground-batch');
  }
  const numericObject = (value, allowed) => {
    if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(key => !allowed.includes(key) || typeof value[key] !== 'number' || !Number.isFinite(value[key]))) throw Error('invalid-sleep');
  };
  if (input.sleep) {
    const { info, stages, stageConstants } = input.sleep;
    if (info !== undefined) numericObject(info, ['score', 'deepTime', 'startTime', 'endTime', 'totalTime']);
    if (stages !== undefined) {
      if (!Array.isArray(stages) || stages.length > 2048) throw Error('invalid-sleep');
      for (const stage of stages) { numericObject(stage, ['model', 'start', 'stop']);if (['model', 'start', 'stop'].some(key => typeof stage[key] !== 'number')) throw Error('invalid-sleep'); }
    }
    if (stageConstants !== undefined) numericObject(stageConstants, ['WAKE_STAGE', 'REM_STAGE', 'LIGHT_STAGE', 'DEEP_STAGE']);
  }
  if (input.capture !== undefined && !['manual', 'background-passive', 'foreground-live'].includes(input.capture)) throw Error('invalid-capture');
  if (input.device !== undefined && (typeof input.device !== 'object' || !input.device || Array.isArray(input.device) || Object.keys(input.device).some(k => !['model', 'sourceCode', 'width', 'height'].includes(k)))) throw Error('invalid-device');
  if (input.device?.sourceCode !== undefined && (!Number.isSafeInteger(input.device.sourceCode) || input.device.sourceCode < 0)) throw Error('invalid-device');
  if (input.device && (input.device.model !== undefined && (typeof input.device.model !== 'string' || input.device.model.length > 128) || ['width', 'height'].some(key => input.device[key] !== undefined && (!Number.isInteger(input.device[key]) || input.device[key] <= 0 || input.device[key] > 4096)))) throw Error('invalid-device');
  // Bound native sleep stages and refuse non-JSON/credential-bearing extra input.
  const text = JSON.stringify(input);
  if (text.length > 131072 || /"(?:access_token|refresh_token|authorization|client_secret)"\s*:/i.test(text)) throw Error('invalid-snapshot');
  return JSON.parse(text);
}
/** Stable field ordering for content hashes and deterministic retries. */
export function canonicalJson(input) {
  let nodes = 0;
  const visit = (value, depth) => {
    if (++nodes > 32768 || depth > 24) throw Error('data-limit');
    if (value === null || typeof value === 'boolean' || typeof value === 'string') return value;
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (Array.isArray(value)) return value.map(item => visit(item, depth + 1));
    if (value && typeof value === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(value))) {
      const result = Object.create(null);
      for (const key of Object.keys(value).sort()) {
        const field = Object.getOwnPropertyDescriptor(value, key);
        if (!field || !('value' in field)) throw Error('invalid-json');
        result[key] = visit(field.value, depth + 1);
      }
      return result;
    }
    throw Error('invalid-json');
  };
  return JSON.stringify(visit(input, 0));
}
