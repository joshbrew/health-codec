import test from 'node:test';
import assert from 'node:assert/strict';
import { createHostSyncTask } from '../server/sync-task.mjs';
import { DriveError } from '../lib/google-drive.mjs';

const settle = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };
function clock() {
  let time = 1_000_000, sequence = 0;const timers = new Map();
  return { now: () => time, schedule(callback, delay) { const id = ++sequence;timers.set(id, { callback, at: time + delay });return id; },
    cancel: id => timers.delete(id), count: () => timers.size,
    async fireEarly() { const [id, timer] = [...timers].sort((a, b) => a[1].at - b[1].at)[0];timers.delete(id);timer.callback();await settle(); },
    async advance(delay) {
      const until = time + delay;
      for (;;) {
        const next = [...timers].sort((a, b) => a[1].at - b[1].at)[0];if (!next || next[1].at > until) break;
        time = next[1].at;timers.delete(next[0]);next[1].callback();await settle();
      }
      time = until;await settle();
    } };
}

test('manual quota failure schedules retry and cannot be bypassed by repeated sync, enqueue scheduling or reconnect reset', async () => {
  const time = clock();let calls = 0;
  const task = createHostSyncTask({ ...time, enabled: () => true, work: async () => { if (++calls === 1) throw new DriveError('quota', 429, 180000);return { pending: 0 }; } });
  await assert.rejects(task.run(), { code: 'quota' });assert.equal(task.status().state, 'retrying');
  assert.equal(task.status().dueAtMs, time.now() + 180000);assert.equal(time.count(), 1);
  task.schedule(0);task.reset();await assert.rejects(task.run(), { code: 'quota', retryAfterMs: 180000 });
  await time.advance(179999);assert.equal(calls, 1);await time.advance(1);
  assert.equal(calls, 2);assert.equal(task.status().state, 'idle');assert.equal(task.status().failures, 0);assert.equal(time.count(), 0);
});

test('manual temporary failures retry automatically even when no earlier timer exists; explicit recovery removes the old timer', async () => {
  const time = clock();let fail = true, calls = 0;
  const task = createHostSyncTask({ ...time, enabled: () => true, work: async () => { calls++;if (fail) throw new DriveError('temporary');return {}; } });
  await assert.rejects(task.run());assert.equal(time.count(), 1);await time.advance(60000);assert.equal(calls, 2);
  assert.equal(task.status().dueAtMs, time.now() + 120000);
  fail = false;await task.run();assert.equal(time.count(), 0);assert.equal(task.status().lastSuccessAtMs, time.now());
  await time.advance(3600000);assert.equal(calls, 3);
});

test('an early timer after a host clock adjustment preserves the outstanding provider wait', async () => {
  const time = clock();let calls = 0;
  const task = createHostSyncTask({ ...time, enabled: () => true, work: async () => { if (++calls === 1) throw new DriveError('quota', 429, 180000);return {}; } });
  await assert.rejects(task.run());await time.fireEarly();assert.equal(calls, 1);assert.equal(time.count(), 1);
  assert.equal(task.status().dueAtMs, time.now() + 180000);
  await time.advance(180000);assert.equal(calls, 2);assert.equal(task.status().state, 'idle');
});

test('temporary exponential backoff caps at an hour and malformed provider delays cannot create hot timers', async () => {
  const time = clock();let calls = 0;
  const task = createHostSyncTask({ ...time, enabled: () => true, work: async () => { calls++;throw new DriveError('temporary', 503, Infinity); } });
  await assert.rejects(task.run());
  for (const wait of [60000, 120000, 240000, 480000, 960000, 1920000, 3600000, 3600000]) {
    assert.equal(task.status().dueAtMs, time.now() + wait);const before = calls;
    await time.advance(wait - 1);assert.equal(calls, before);await time.advance(1);assert.equal(calls, before + 1);
  }
  task.close();
  const long = createHostSyncTask({ ...time, enabled: () => true, work: async () => { throw new DriveError('quota', 429, 172800000); } });
  await assert.rejects(long.run());assert.equal(long.status().dueAtMs, time.now() + 86400000);long.close();
});

test('permanent errors stop automatic work until explicit recovery or enabling resets them', async () => {
  const time = clock();let fail = true, calls = 0, enabled = true;
  const task = createHostSyncTask({ ...time, enabled: () => enabled, work: async () => { calls++;if (fail) throw new DriveError('forbidden');return {}; } });
  await assert.rejects(task.run());assert.equal(task.status().state, 'blocked');task.schedule(0);
  await time.advance(86400000);assert.equal(calls, 1);assert.equal(time.count(), 0);
  enabled = false;assert.equal(task.status().state, 'paused');task.reset();task.schedule(0);assert.equal(time.count(), 0);
  fail = false;enabled = true;task.schedule(0);await time.advance(0);assert.equal(calls, 2);assert.equal(task.status().state, 'idle');
});

test('global pipeline contention retries once without counting a provider failure, then drains bounded work', async () => {
  const time = clock();let calls = 0;
  const task = createHostSyncTask({ ...time, enabled: () => true,
    work: async () => { if (++calls === 1) throw Error('busy');return { pending: calls === 2 ? 1 : 0 }; },
    continueAfter: result => result.pending ? 1000 : false });
  task.schedule(0);await time.advance(0);assert.equal(task.status().failures, 0);assert.equal(time.count(), 1);
  await time.advance(1000);assert.equal(calls, 2);assert.equal(time.count(), 1);
  await time.advance(1000);assert.equal(calls, 3);assert.equal(task.status().state, 'idle');assert.equal(time.count(), 0);
});

test('an earlier schedule coalesces demand without overlapping an in-flight request', async () => {
  const time = clock();let release, calls = 0;
  const task = createHostSyncTask({ ...time, enabled: () => true, work: () => { calls++;return new Promise(resolve => { release = resolve; }); } });
  task.schedule(10000);task.schedule(20000);task.schedule(5000);assert.equal(time.count(), 1);
  await time.advance(5000);assert.equal(calls, 1);assert.equal(task.status().state, 'running');
  await assert.rejects(task.run(), /busy/);assert.equal(calls, 1);release({});await settle();assert.equal(task.status().state, 'idle');
});

test('closing fences late successes/failures and cancels all following work', async () => {
  for (const reject of [false, true]) {
    const time = clock();let release, calls = 0;
    const task = createHostSyncTask({ ...time, enabled: () => true, work: () => { calls++;return new Promise((resolve, failure) => { release = reject ? () => failure(new DriveError('temporary')) : () => resolve({ pending: true }); }); }, continueAfter: () => 1000 });
    const pending = task.run();const result = reject ? assert.rejects(pending) : pending;task.close();release();await result;
    assert.equal(time.count(), 0);assert.equal(task.status().state, 'closed');assert.equal(task.status().lastSuccessAtMs, undefined);
    task.schedule(0);await time.advance(86400000);assert.equal(calls, 1);
  }
});

test('status keeps schedules and failures independent and excludes raw error messages', async () => {
  const time = clock();
  const first = createHostSyncTask({ ...time, enabled: () => true, work: async () => { throw Error('private credential payload'); } });
  const second = createHostSyncTask({ ...time, enabled: () => true, work: async () => ({}) });
  await assert.rejects(first.run());await second.run();
  assert.equal(first.status().state, 'blocked');assert.equal(second.status().state, 'idle');
  assert.doesNotMatch(JSON.stringify(first.status()), /private|credential|payload/);
});
