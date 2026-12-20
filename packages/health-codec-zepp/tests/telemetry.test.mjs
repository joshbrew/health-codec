import test from 'node:test';
import assert from 'node:assert/strict';
import { createHarvestTelemetry } from '../server/telemetry.mjs';
import { createMemoryState } from '../server/state-store.mjs';
import { runHarvestSoak } from '../server/soak.mjs';

test('freshness retains capture/receipt/commit clocks, estimates gaps, flags skew and recovers', async () => {
  let now = 1000000;const telemetry = createHarvestTelemetry({ store: createMemoryState(), now: () => now });
  assert.equal((await telemetry.status()).state, 'waiting');
  await telemetry.accepted([{ observedAt: now }], now - 500);await telemetry.committed('Drive');
  let status = await telemetry.status(128);assert.equal(status.state, 'fresh');assert.equal(status.atCapacity, true);assert.equal(status.lastDriveCommittedAtMs, now);assert.equal(status.reportedPhonePersistedAtMs, now - 500);
  now += 360000;assert.equal((await telemetry.status()).state, 'stale');
  await telemetry.accepted([{ observedAt: now }]);assert.equal((await telemetry.status()).estimatedMissedIntervals, 5);
  await telemetry.accepted([{ observedAt: now + 3600000 }]);assert.equal((await telemetry.status()).state, 'clock-skew');
  await telemetry.accepted([{ observedAt: now }]);assert.equal((await telemetry.status()).state, 'fresh');
});

test('soak report is bounded/redacted and reports observations without claiming physical acceptance', async () => {
  let now = 0;const secret = 'must-not-appear';const status = { freshness: { state: 'stale', pending: 2, captureAgeMs: 500000 }, drive: { state: 'blocked' }, sheets: { retry: { state: 'idle' } }, calendar: null, csrf: secret, profile: { email: secret } };
  const report = await runHarvestSoak({ host: { status: async () => status }, durationMs: 1, everyMs: 1, now: () => now, onSample: () => { now++; } });
  assert.equal(report.staleSamples, 1);assert.equal(report.blockedPipelineSamples, 1);assert.doesNotMatch(JSON.stringify(report), /must-not-appear/);
});
