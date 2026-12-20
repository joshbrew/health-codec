import { LocalStorage } from '@zos/storage';
import { defaultMetrics, deliverySeconds, metricChoices } from './metric-catalog';
export const SERVICE = 'app-service/collector';
export function readConsent() {
  const stored = new LocalStorage().getItem('sensorConsent', {}) || {};
  const metrics = Array.isArray(stored.metrics)
    ? metricChoices.map(([key]) => key).filter(key => stored.metrics.includes(key))
    : [...defaultMetrics];
  return {
    enabled: stored.enabled === true,
    intervalMinutes: Number.isInteger(stored.intervalMinutes) && stored.intervalMinutes >= 1 && stored.intervalMinutes <= 60 ? stored.intervalMinutes : 1,
    deliverySeconds: deliverySeconds.includes(stored.deliverySeconds) ? stored.deliverySeconds : 60,
    metrics,
    revision: Number.isSafeInteger(stored.revision) && stored.revision >= 0 ? stored.revision : 0,
  };
}
export function writeConsent(change) {
  const current = readConsent();
  const next = { ...current, ...change };
  if (next.enabled !== current.enabled || JSON.stringify(next.metrics) !== JSON.stringify(current.metrics)) {
    if (current.revision >= Number.MAX_SAFE_INTEGER) throw Error('consent-revision-limit');
    next.revision = current.revision + 1;
  } else next.revision = current.revision;
  new LocalStorage().setItem('sensorConsent', next);
  return next;
}
export function filterSnapshot(snapshot, consent = readConsent()) {
  const result = { schema: snapshot.schema, observedAt: snapshot.observedAt, capture: snapshot.capture || 'manual' };
  if (snapshot.device) result.device = snapshot.device;
  for (const metric of consent.metrics) if (snapshot[metric]) result[metric] = snapshot[metric];
  return result;
}
