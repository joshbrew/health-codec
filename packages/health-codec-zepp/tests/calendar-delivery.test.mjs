import test from 'node:test';
import assert from 'node:assert/strict';
import { createCalendarDelivery } from '../lib/calendar-delivery.mjs';
import { createTaskManagerNoticeSink } from '../lib/task-manager-notices.mjs';
import { createMemoryState } from '../server/state-store.mjs';
import { DriveError } from '../lib/google-drive.mjs';

export function calendarFixture() {
  const events = new Map(), calls = [];let time = 1800000000000, lose = false, quota = false, owner = true;
  const request = async input => {
    calls.push(input);const url = new URL(input.url), method = input.method ?? 'GET';
    if (quota) throw new DriveError('quota', 429, 180000);
    if (url.pathname.includes('/calendarList/')) return { data: { accessRole: owner ? 'owner' : 'reader' } };
    const id = decodeURIComponent(url.pathname.split('/').at(-1)), body = input.body && JSON.parse(input.body);
    if (method === 'GET') { if (!events.has(id)) throw new DriveError('not-found', 404);return { data: structuredClone(events.get(id)) }; }
    const key = body.id ?? id;if (method === 'POST' && events.has(key)) throw new DriveError('already-exists', 409);
    const existing = events.get(key);if (input.headers['if-match'] && existing?.etag !== input.headers['if-match']) throw new DriveError('google-error', 412);
    const event = { ...existing, ...body, id: key, etag: 'v' + calls.length };events.set(key, event);
    if (lose) { lose = false;throw new DriveError('temporary', 503); }return { data: structuredClone(event) };
  };
  const store = createMemoryState();
  const options = { ownerId: 'owner', store, request, getAccessToken: () => 'synthetic', verifyAccount: () => 'owner', now: () => time };
  return { options, events, calls, store, create: extra => createCalendarDelivery({ ...options, ...extra }), now: () => time,
    advance: ms => { time += ms; }, lose: () => { lose = true; }, quota: value => { quota = value; }, owner: value => { owner = value; } };
}

test('durable Calendar queue supports zero-minute email/popup and deduplicates a lost create reply across restart', async () => {
  const f = calendarFixture();let queue = f.create();const notice = { id: 'review-one', title: 'Review', detail: '<private & plain>' };
  await queue.enqueue(notice, 'owner');assert.equal(f.calls.length, 0);f.lose();await assert.rejects(queue.flush(), /temporary/);
  assert.equal(f.events.size, 1);queue.close();f.advance(60000);queue = f.create();await queue.flush();
  assert.equal(f.events.size, 1);const event = [...f.events.values()][0];
  assert.equal(event.description, '&lt;private &amp; plain&gt;');assert.deepEqual(event.reminders.overrides, [{ method: 'popup', minutes: 0 }, { method: 'email', minutes: 0 }]);
  await queue.enqueue(notice, 'owner');assert.equal((await queue.status()).pending, 0);assert.equal((await queue.status()).scheduled, 1);
});

test('owner checks, per-record authorization and reminder limits fail before another recipient can be targeted', async () => {
  const f = calendarFixture(), queue = f.create();
  await assert.rejects(queue.enqueue({ id: 'one', title: 'Review' }, 'stranger'), /notification-not-authorized/);assert.equal(await f.store.load(), null);
  await assert.rejects(queue.enqueue({ id: 'one', title: 'Review', reminders: [{ method: 'popup', minutes: -1 }] }, 'owner'), /invalid-calendar-reminder/);
  await queue.enqueue({ id: 'one', title: 'Review' }, 'owner');f.owner(false);await assert.rejects(queue.flush(), /calendar-owner-required/);assert.equal(f.events.size, 0);
  const wrong = f.create({ verifyAccount: () => 'other' });await assert.rejects(wrong.flush(), /owner-mismatch/);
});

test('persisted Calendar quota waits survive restart and new notices cannot bypass them', async () => {
  const f = calendarFixture();let queue = f.create();await queue.enqueue({ id: 'one', title: 'Review' }, 'owner');
  // Simulate quota at an event request, after the account/calendar ownership check.
  const request = async input => input.url.includes('/events/') ? Promise.reject(new DriveError('quota', 429, 180000)) : f.options.request(input);
  queue.close();queue = f.create({ request });await assert.rejects(queue.flush(), /quota/);queue.close();
  queue = f.create();await queue.enqueue({ id: 'two', title: 'Second' }, 'owner');const calls = f.calls.length;
  await assert.rejects(queue.flush(), /quota/);assert.equal(f.calls.length, calls);
  f.advance(180000);await queue.flush();assert.equal(f.events.size, 2);
});

test('quota during calendar ownership lookup is persisted before any event is attempted', async () => {
  const f = calendarFixture();let queue = f.create();await queue.enqueue({ id: 'one', title: 'Review' }, 'owner');
  f.quota(true);await assert.rejects(queue.flush(), /quota/);const count = f.calls.length;queue.close();f.quota(false);queue = f.create();
  await assert.rejects(queue.flush(), /quota/);assert.equal(f.calls.length, count);f.advance(180000);assert.equal((await queue.flush()).delivered, 1);
});

test('explicit acknowledgement/cancellation remove future reminders and an owned event can be rescheduled', async () => {
  const f = calendarFixture(), queue = f.create();await queue.enqueue({ id: 'one', title: 'Review' }, 'owner');await queue.flush();
  await queue.acknowledge('one', 'owner');await queue.flush();assert.equal((await queue.status()).acknowledged, 1);
  assert.deepEqual([...f.events.values()][0].reminders.overrides, []);
  await queue.enqueue({ id: 'one', title: 'Again', startsAt: new Date(f.now() + 300000).toISOString() }, 'owner');await queue.flush();
  assert.equal(f.events.size, 1);assert.equal([...f.events.values()][0].summary, 'Again');
  await queue.cancel('one', 'owner');await queue.flush();assert.deepEqual([...f.events.values()][0].reminders.overrides, []);
});

test('expired work is not converted into a late alert, and foreign events with the same ID are not overwritten', async () => {
  const f = calendarFixture(), queue = f.create();await queue.enqueue({ id: 'one', title: 'Review' }, 'owner');f.advance(7200000);await queue.flush();
  assert.equal((await queue.status()).expired, 1);assert.equal(f.events.size, 0);assert.equal(f.calls.length, 0);
  await queue.enqueue({ id: 'two', title: 'Review' }, 'owner');await queue.flush();const event = [...f.events.values()][0];event.extendedProperties.private.healthCodecOwner = 'other';
  await queue.cancel('two', 'owner');await assert.rejects(queue.flush(), /calendar-event-binding-mismatch/);assert.equal(event.summary, 'Review');
});

test('Task Manager adapter binds task/alert recipients, preserves episode IDs and uses generic notification text by default', async () => {
  const f = calendarFixture(), queue = f.create({ authorize: ({ principal }) => principal === 'reviewer' });
  const sink = createTaskManagerNoticeSink({ delivery: queue, recipientUserPid: 'participant', principal: 'reviewer', authorizeRecord: () => true, appUrl: 'https://app.example/' });
  const alert = { alert_pid: 'wearable_alert_%5B%22goal%22%5D', user_pid: 'participant', created_at: new Date(f.now()).toISOString(), status: 'open', title: 'Sensitive title', recommendation: 'Sensitive observation' };
  await sink.flag(alert);await sink.flag(alert);assert.equal((await queue.status()).pending, 1);await queue.flush();
  const event = [...f.events.values()][0];assert.doesNotMatch(JSON.stringify(event), /Sensitive/);assert.equal(event.summary, 'Task Manager: review requested');
  await assert.rejects(sink.flag({ ...alert, user_pid: 'other' }), /notification-not-authorized/);
  await sink.acknowledgeAlert(alert);await queue.flush();assert.deepEqual([...f.events.values()][0].reminders.overrides, []);
  await sink.syncTask({ task_pid: 'task-1', assigned_to_user_pid: 'participant', status: 'pending', title: 'Task', due_at: new Date(f.now() + 600000).toISOString(), reminder_minutes: 0, notification_policy: 'both' });
  await queue.flush();assert.equal(f.events.size, 2);
});

test('damaged persisted Calendar diagnostics are retained and refused before provider access', async () => {
  const f = calendarFixture(), queue = f.create();await queue.enqueue({ id: 'one', title: 'Review' }, 'owner');
  const saved = await f.store.load();saved.rows[0].error = 'private provider detail';await f.store.save(saved);
  await assert.rejects(queue.status(), /invalid-calendar-state/);await assert.rejects(queue.flush(), /invalid-calendar-state/);
  assert.equal(f.calls.length, 0);assert.deepEqual(await f.store.load(), saved);
});

test('truthy authorization callback results cannot authorize a reviewer or recipient record', async () => {
  const f = calendarFixture(), queue = f.create({ authorize: () => ({ allowed: true }) });
  await assert.rejects(queue.enqueue({ id: 'one', title: 'Review' }, 'owner'), /notification-not-authorized/);
  const sink = createTaskManagerNoticeSink({ delivery: f.create(), recipientUserPid: 'participant', principal: 'owner', authorizeRecord: () => 'true' });
  await assert.rejects(sink.flag({ alert_pid: 'alert', user_pid: 'participant', created_at: new Date(f.now()).toISOString(), status: 'open' }), /notification-not-authorized/);
  assert.equal(await f.store.load(), null);assert.equal(f.calls.length, 0);
});

test('queued reviewer permission is rechecked after restart; denied work is withheld until explicit reapproval', async () => {
  const f = calendarFixture();let allowed = true;
  const authorize = ({ principal }) => allowed && principal === 'reviewer';let queue = f.create({ authorize });
  const notice = { id: 'consent', title: 'Review' };await queue.enqueue(notice, 'reviewer');queue.close();allowed = false;
  queue = f.create({ authorize });assert.deepEqual(await queue.flush(), { delivered: 0, pending: 0 });assert.equal(f.calls.length, 0);
  assert.equal((await queue.status()).withheld, 1);assert.equal((await f.store.load()).rows[0].principal, 'reviewer');
  allowed = true;await queue.flush();assert.equal(f.events.size, 0);
  await queue.enqueue(notice, 'reviewer');assert.equal((await queue.flush()).delivered, 1);assert.equal(f.events.size, 1);
});

test('revocation while a provider read is in flight prevents the subsequent Calendar write', async () => {
  const f = calendarFixture();let allowed = true, release, entered;
  const waiting = new Promise(resolve => { entered = resolve; }), gate = new Promise(resolve => { release = resolve; });
  const queue = f.create({ authorize: () => allowed, request: async input => {
    if (input.url.includes('/events/') && !input.body) { entered();await gate; }return f.options.request(input);
  } });
  await queue.enqueue({ id: 'one', title: 'Review' }, 'owner');const flushing = queue.flush();
  try { await waiting;allowed = false; } finally { release(); }
  assert.deepEqual(await flushing, { delivered: 0, pending: 0 });assert.equal(f.events.size, 0);assert.equal((await queue.status()).withheld, 1);
});

test('missing persisted principal is refused without attributing old work to the owner', async () => {
  const f = calendarFixture(), queue = f.create();await queue.enqueue({ id: 'one', title: 'Review' }, 'owner');
  const saved = await f.store.load();delete saved.rows[0].principal;await f.store.save(saved);
  await assert.rejects(queue.flush(), /invalid-calendar-state/);assert.equal(f.calls.length, 0);assert.deepEqual(await f.store.load(), saved);
});

test('withholding a revoked reviewer does not prevent an authorized notice from being delivered', async () => {
  const f = calendarFixture();let revoked = false;
  const queue = f.create({ authorize: ({ principal }) => principal === 'owner' || !revoked });
  await queue.enqueue({ id: 'revoked', title: 'Review' }, 'reviewer');await queue.enqueue({ id: 'allowed', title: 'Reminder' }, 'owner');revoked = true;
  assert.deepEqual(await queue.flush(), { pending: 0, delivered: 1 });assert.equal((await queue.status()).withheld, 1);assert.equal(f.events.size, 1);
  assert.equal([...f.events.values()][0].summary, 'Reminder');
});

test('the full 1,000-notice capacity remains readable with five reminders per notice and refuses overflow without eviction', async () => {
  const f = calendarFixture(), queue = f.create();
  await queue.enqueue({ id: 'seed', title: 'Review', reminders: Array.from({ length: 5 }, (_, minutes) => ({ method: 'popup', minutes })) }, 'owner');
  const state = await f.store.load(), seed = state.rows[0];
  state.rows = Array.from({ length: 1000 }, (_, index) => ({ ...structuredClone(seed), id: 'notice_' + index, spec: { ...structuredClone(seed.spec), id: 'notice_' + index } }));
  await f.store.save(state);assert.equal((await queue.status()).pending, 1000);
  await assert.rejects(queue.enqueue({ id: 'overflow', title: 'Review' }, 'owner'), /calendar-queue-full/);assert.equal((await queue.status()).pending, 1000);
  assert.deepEqual(await queue.flush(), { pending: 996, delivered: 4 });assert.equal(f.events.size, 4);
});
