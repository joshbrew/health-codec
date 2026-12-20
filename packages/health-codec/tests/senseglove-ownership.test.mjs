import test from 'node:test';
import assert from 'node:assert/strict';
import { connectSenseGlove, createSenseGloveHost } from '../dist/local/senseglove.js';
import { hapticsOwnership } from '../dist/local/haptics-lifecycle.js';
import { fixture, profile, frame } from './fixtures/senseglove.mjs';

const tick = () => new Promise(resolve => setImmediate(resolve));
function rig() {
  const { rpc, state } = fixture(), host = createSenseGloveHost(rpc);
  function open(id, extra = {}) {
    state.profiles = [profile('nova2', id)];
    return connectSenseGlove({ host, model: 'nova2', ...extra }, { deviceId: id, hand: 'right' });
  }
  return { rpc, state, host, open };
}

test('one long-lived host can cleanly rotate through more than 128 exact glove IDs', async () => {
  const { open, state } = rig(), before = hapticsOwnership();
  for (let i = 0; i < 260; i++) {
    const connection = await open('rotating-' + i);
    assert.equal((await connection.close()).forced, false);
  }
  assert.equal(state.serial, 260);
  assert.equal(state.opened.size, 0);
  assert.deepEqual(hapticsOwnership(), before);
});

test('128 outstanding scopes remain bounded; clean release frees a slot without evicting an owner', async () => {
  const { open, state } = rig(), owners = [];
  try {
    for (let i = 0; i < 128; i++) owners.push(await open('active-' + i));
    await assert.rejects(open('overflow'), error => error.code === 'busy');
    await assert.rejects(open('active-1'), error => error.code === 'busy');
    assert.equal(state.serial, 128);
    await owners[0].close();
    const replacement = await open('overflow');
    owners.push(replacement);
    // Calling a historical close again must not retire a replacement reservation.
    await owners[0].close();
    await assert.rejects(open('overflow'), error => error.code === 'busy');
    assert.equal(state.opened.size, 128);
  } finally {
    await Promise.all(owners.map(connection => connection.close()));
  }
});

test('an abort during host clock evaluation consumes neither a scope slot nor native I/O', async () => {
  const { open, state } = rig();
  for (let i = 0; i < 140; i++) {
    const abort = new AbortController();
    await assert.rejects(open('aborted-' + i, {
      signal: abort.signal,
      clock() { abort.abort(); return 0; },
    }), error => error.code === 'aborted');
  }
  assert.equal(state.calls.length, 0);
  const connection = await open('after-aborts');
  await connection.close();
});

test('rotating clean scopes never clears an earlier unconfirmed cleanup quarantine', async () => {
  const { open, state } = rig();
  const uncertain = await open('unconfirmed');
  state.closeWorks = false;
  assert.equal((await uncertain.close()).forced, true);
  state.closeWorks = true;
  for (let i = 0; i < 140; i++) await (await open('clean-' + i)).close();
  await assert.rejects(open('unconfirmed'), error => error.code === 'busy');
});

test('late confirmed cleanup retires the old scope once and cannot clear its replacement', async () => {
  const { open, rpc } = rig(), request = rpc.request.bind(rpc);
  let finish;
  rpc.request = (method, input) => method === 'close'
    ? new Promise(resolve => { finish = () => request(method, input).then(resolve); })
    : request(method, input);
  const old = await open('late', { closeTimeoutMs: 5 });
  assert.equal((await old.close()).native, 'deadline');
  await assert.rejects(open('late'), error => error.code === 'busy');
  await finish();
  await tick();
  rpc.request = request;
  const current = await open('late');
  await old.close();
  await assert.rejects(open('late'), error => error.code === 'busy');
  await current.close();
});

test('cleanup acknowledgement does not retire a scope while an earlier native read is outstanding', async () => {
  const { open, rpc } = rig(), request = rpc.request.bind(rpc);
  let finish;
  rpc.request = (method, input) => method === 'read'
    ? new Promise(resolve => { finish = () => resolve(frame('nova2', 'pending')); })
    : request(method, input);
  const old = await open('pending');
  const readRejected = assert.rejects(old.read(), error => error.code === 'closed');
  const receipt = await old.close();
  await readRejected;
  assert.equal(receipt.forced, true);
  await assert.rejects(open('pending'), error => error.code === 'busy');
  finish();
  await tick();
  rpc.request = request;
  const current = await open('pending');
  await old.close();
  await assert.rejects(open('pending'), error => error.code === 'busy');
  await current.close();
});
