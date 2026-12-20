// Synthetic data only. Run after building: node examples/cloud.mjs
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createCloudEngine } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';

const fixture = {
  id: 'synthetic', environment: 'sandbox', origins: ['https://fixture.invalid'], authKinds: ['personal-token'],
  metrics: { activity: { scopes: ['activity'], minIntervalMs: 60000 }, 'device-log': { scopes: ['logs'], minIntervalMs: 60000 } },
  rate: { app: [{ limit: 10, windowMs: 60000 }] },
  async verify() { return { providerUserId: 'synthetic-subject', scopes: ['activity', 'logs'] }; },
  async fetchPage({ metric, cursor }) {
    if (metric === 'device-log') return {
      records: [{ id: 'event-01', data: { type: 'sensor-status', sensor: 'ppg', firmware: 'fixture', quality: 'synthetic', originalTime: '2026-10-21T08:30:00-07:00' } }],
      cursor: { since: 'event-01' }, hasMore: false
    };
    if (cursor === null) return {
      records: [{ id: 'activity-01', data: { steps: 120, unit: 'count', originalTime: '2026-10-21T08:30:00-07:00', sourceDevice: 'fixture' } }],
      cursor: { page: 2 }, hasMore: true
    };
    return { records: [{ id: 'removed-activity', deleted: true, revision: 'fixture-revision-2' }], cursor: { since: 'fixture-completed-cycle' }, hasMore: false };
  }
};
const store = await createNodeCloudStore({ path: ':memory:', encryptionKey: randomBytes(32) });
const cloud = createCloudEngine({ providers: [fixture], store, authorize({ principalId, target }) {
  if (target.ownerId !== 'fixture-owner' || target.targetUserId !== 'fixture-participant' || principalId !== undefined && principalId !== target.ownerId) throw Error('denied');
} });
try {
  const account = await cloud.link({ principalId: 'fixture-owner', target: {
    id: 'fixture-account', providerId: fixture.id, ownerId: 'fixture-owner', targetUserId: 'fixture-participant', environment: 'sandbox'
  }, credential: { kind: 'personal-token', accessToken: 'synthetic-unused-token', scopes: ['activity', 'logs'] } });
  const auth = { principalId: 'fixture-owner', accountId: account.id };
  await cloud.enqueue({ ...auth, metric: 'activity' });
  await cloud.enqueue({ ...auth, metric: 'device-log' });
  // Explicit bounded pass: no scheduler, external HTTP, persistent files or real account.
  const jobs = await cloud.runDue(); assert.equal(jobs.length, 3); assert.ok(jobs.every(job => job.code === 'ok'));
  for (const metric of ['activity', 'device-log']) {
    const result = await cloud.read({ ...auth, metric });
    console.log(JSON.stringify({ metric, ...result }, null, 2));
  }
  assert.equal((await cloud.status(auth)).jobs.length, 0);
  await cloud.disconnect(auth);
  console.log('Synthetic pagination, original fields, device logs, tombstone and shutdown passed.');
} finally { await cloud.stop(); await store.close(); }
