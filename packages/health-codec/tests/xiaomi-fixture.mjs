import { supportedHealthMetrics, healthMetrics } from '../dist/local/health/index.js';
/** Synthetic SDK boundary, not a Mi Fitness capture or a real publisher identifier. */
export function xiaomiFixture(provider = 'health-connect') {
  const calls = [], origin = 'observed.mifitness.publisher';
  const record = metric => {
    const base = { id: 'sdk-record', metric, nativeType: healthMetrics[metric][provider === 'healthkit' ? 'healthkit' : 'healthConnect'],
      origin: { appId: origin, sourceVersion: 'synthetic', model: 'unverified-native-metadata' }, startTimeMs: 0, endTimeMs: 2000, startZoneOffsetSeconds: -3600 };
    if (metric === 'sleep') return { ...base, kind: 'sleep', stages: [{ startTimeMs: 0, endTimeMs: 1000, stage: 'deep', nativeStage: 5 }] };
    if (metric === 'heartRate') return { ...base, kind: 'series', unit: 'bpm', timestampsMs: [0, 0], values: [0, 65] };
    if (metric === 'skinTemperature') return { ...base, kind: 'skin-temperature', unit: 'degC', measurementLocation: 0, deltas: [{ timeMs: 0, deltaCelsius: 0 }, { timeMs: 1000, deltaCelsius: -0.25 }] };
    if (metric === 'exercise') return { ...base, kind: 'exercise', activityType: 55, laps: [{ startTimeMs: 0, endTimeMs: 1000, lengthMeters: 0 }], segments: [], routeState: 'not-requested' };
    return { ...base, kind: 'quantity', unit: healthMetrics[metric].unit, value: metric.startsWith('hrv') ? 31.25 : 0 };
  };
  const access = async q => ({ provider, readAccess: Object.fromEntries(q.metrics.map(m => [m, provider === 'healthkit' ? 'unknown' : 'granted'])) });
  const bridge = {
    availability: async q => { calls.push(['availability', q]);return { provider, platform: provider === 'healthkit' ? 'ios' : 'android', availability: 'available', metrics: supportedHealthMetrics(provider), originFiltering: { version: 1, appIds: true, history: true, changes: true } }; },
    readAccess: async q => { calls.push(['access', q]);return access(q); },
    requestReadAccess: async q => { calls.push(['prompt', q]);return { ...await access(q), promptCompleted: true }; },
    readHistory: async q => { calls.push(['history', q]);return { provider, originAppIds: q.originAppIds, changes: [{ type: 'upsert', record: record(q.metric) }], hasMore: false, nextToken: 'native-next' }; },
    beginChanges: async q => ({ provider, originAppIds: q.originAppIds, token: 'scoped-changes' }),
    readChanges: async q => ({ provider, originAppIds: q.originAppIds, changes: [{ type: 'delete', id: 'sdk-record' }], nextToken: 'changes-next', hasMore: false }),
    cancel: async q => { calls.push(['cancel', q]); },
  };
  return { calls, bridge, record, options: { provider, bridge, targetUserId: 'owner', deviceId: 'phone-store', connectionId: 'mi-history', originAppIds: [origin] } };
}
