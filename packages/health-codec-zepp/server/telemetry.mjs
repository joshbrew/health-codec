import { DriveError } from '../lib/google-drive.mjs';
const validTime = value => Number.isSafeInteger(value) && value >= 0 && value <= 8.64e15;

/** Persist diagnostics independently of acquisition acknowledgement; unknown stages remain unknown. */
export function createHarvestTelemetry({ store, expectedIntervalMs = 60000, staleAfterMs = 300000, now = Date.now }) {
  if (!Number.isSafeInteger(expectedIntervalMs) || expectedIntervalMs < 1000 || !Number.isSafeInteger(staleAfterMs) || staleAfterMs < expectedIntervalMs) throw new DriveError('invalid-freshness-interval');
  const load = async () => {
    const saved = await store.load();if (saved === null) return { schema: 'health-codec.harvest.telemetry.v1', received: 0, estimatedMissedIntervals: 0 };
    if (!saved || saved.schema !== 'health-codec.harvest.telemetry.v1' || !Number.isSafeInteger(saved.received) || saved.received < 0 ||
        Object.keys(saved).some(key => !['schema', 'received', 'estimatedMissedIntervals', 'lastCapturedAtMs', 'lastReportedCaptureAtMs', 'lastHostPersistedAtMs', 'reportedPhonePersistedAtMs', 'lastDriveCommittedAtMs', 'lastSheetsCommittedAtMs'].includes(key)) ||
        !Number.isSafeInteger(saved.estimatedMissedIntervals) || saved.estimatedMissedIntervals < 0 ||
        Object.keys(saved).filter(key => key.endsWith('AtMs')).some(key => !validTime(saved[key]))) throw new DriveError('invalid-telemetry-state');
    return { ...saved };
  };
  return {
    async accepted(records, phonePersistedAtMs) {
      const value = await load(), captured = Math.max(...records.map(record => record.observedAt));
      if (!validTime(captured)) throw new DriveError('invalid-telemetry-time');
      if (value.lastCapturedAtMs !== undefined && value.lastCapturedAtMs <= now() + expectedIntervalMs && captured > value.lastCapturedAtMs && captured <= now() + expectedIntervalMs) {
        value.estimatedMissedIntervals += Math.max(0, Math.floor((captured - value.lastCapturedAtMs) / expectedIntervalMs) - 1);
      }
      value.lastReportedCaptureAtMs = captured;
      if (captured <= now() + expectedIntervalMs) value.lastCapturedAtMs = Math.max(value.lastCapturedAtMs <= now() + expectedIntervalMs ? value.lastCapturedAtMs : 0, captured);
      value.lastHostPersistedAtMs = now();value.received += records.length;
      if (validTime(phonePersistedAtMs)) value.reportedPhonePersistedAtMs = phonePersistedAtMs;
      await store.save(value);
    },
    async committed(stage) {
      if (!['Drive', 'Sheets'].includes(stage)) throw new DriveError('invalid-telemetry-stage');
      const value = await load();value['last' + stage + 'CommittedAtMs'] = now();await store.save(value);
    },
    async status(pending = 0) {
      const value = await load(), ageMs = value.lastCapturedAtMs === undefined ? null : Math.max(0, now() - value.lastCapturedAtMs);
      const clockAhead = (value.lastReportedCaptureAtMs ?? value.lastCapturedAtMs) > now() + expectedIntervalMs;
      return { ...value, expectedIntervalMs, staleAfterMs, captureAgeMs: ageMs,
        state: clockAhead ? 'clock-skew' : ageMs === null ? 'waiting' : ageMs > staleAfterMs ? 'stale' : 'fresh',
        pending, capacity: 128, atCapacity: pending === null ? null : pending >= 128,
        // Remote snapshots cannot establish whether the user actually saw a notification.
        phonePersistenceReported: value.reportedPhonePersistedAtMs !== undefined };
    },
  };
}
