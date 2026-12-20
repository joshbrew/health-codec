import test from 'node:test';
import assert from 'node:assert/strict';
import { connectHealthServer } from '../dist/api/remote.js';
import { HealthStartError } from '../dist/api/index.js';
function transport(run) {
  const calls = [];
  return {
    calls,
    async request(command, options) {
      calls.push({ command, options });
      if (command.operation === 'list')
        return {
          subject: 'caller',
          targetUserId: 'owner',
          devices: [
            {
              source: { id: 'native', handleId: 'sensor', transport: 'test' },
              capabilities: {
                read: ['eeg'],
                stream: ['eeg'],
                commands: ['inspect'],
                login: false,
                refresh: false,
              },
            },
          ],
        };
      return run(command);
    },
    async close() {},
  };
}
test('remote start is one RPC, shares identical concurrent startup and retains the same handle', async () => {
  let finish;
  const t = transport(() => new Promise((resolve) => (finish = resolve))),
    api = await connectHealthServer(t),
    start = api.start,
    a = start('sensor'),
    b = api.device('sensor').start();
  assert.equal(t.calls.filter((c) => c.command.operation === 'start').length, 1);
  finish({ status: 'ready' });
  assert.strictEqual(await a, await b);
  assert.strictEqual(await a, api.device('sensor'));
  assert.equal(t.calls.length, 2);
  await api.close();
});
test('remote start uses the same public workflow error and keeps action-required login information', async () => {
  const t = transport(() => ({
      status: 'action-required',
      action: { kind: 'serial', description: 'Choose a paired device' },
    })),
    api = await connectHealthServer(t);
  await assert.rejects(
    api.start('sensor'),
    (error) =>
      error instanceof HealthStartError && error.code === 'workflow' && error.action.kind === 'serial',
  );
  await api.close();
});
test('native remote commands keep exact name/input and cancellation separate from serializable data', async () => {
  const result = { status: 'ok', data: { values: new Float64Array([NaN, Infinity]), nativeStatus: 'busy' } },
    t = transport(() => result),
    api = await connectHealthServer(t),
    controller = new AbortController();
  assert.strictEqual(
    await api.device('sensor').command('inspect', { preset: 2, signal: controller.signal }),
    result,
  );
  const call = t.calls.at(-1);
  assert.equal(call.command.command, 'inspect');
  assert.deepEqual(call.command.request, { preset: 2 });
  assert.strictEqual(call.options.signal, controller.signal);
  await api.close();
});
test('stream settings cross the network once, not on every credit, and return is explicit', async () => {
  let count = 0;
  const t = transport((c) =>
      c.operation === 'stream.open'
        ? 'stream-1'
        : c.operation === 'stream.return'
          ? { done: true }
          : ++count === 1
            ? { done: false, value: { status: 'ok', raw: 0 } }
            : { done: true },
    ),
    api = await connectHealthServer(t),
    controller = new AbortController(),
    settings = {
      channels: ['red', 'infrared'],
      gain: 4,
      largeNativeSettings: 'x'.repeat(40000),
      signal: controller.signal,
    },
    stream = api.device('sensor').stream('eeg', settings);
  assert.equal((await stream.next()).value.raw, 0);
  assert.equal((await stream.next()).done, true);
  const calls = t.calls.map((c) => c.command);
  assert.equal(calls.filter((c) => c.operation === 'stream.open').length, 1);
  assert.equal(calls.find((c) => c.operation === 'stream.open').request.largeNativeSettings.length, 40000);
  for (const c of calls.filter((c) => c.operation === 'stream.next'))
    assert.equal(JSON.stringify(c).includes('largeNativeSettings'), false);
  assert.equal(calls.at(-1).operation, 'stream.return');
  await api.close();
});

test('registration capabilities reuse the authenticated handshake without extra network requests', async () => {
  const t = transport(() => {
      throw Error('unexpected request');
    }),
    api = await connectHealthServer(t);
  assert.deepEqual((await api.device('sensor').capabilities()).commands, ['inspect']);
  assert.equal(t.calls.length, 1);
  await api.close();
});

test('batch query cancellation never serializes AbortSignals and aborts the one remote request', async () => {
  let finish;
  const t = transport(() => new Promise((resolve) => (finish = resolve))),
    api = await connectHealthServer(t),
    a = new AbortController(),
    b = new AbortController();
  const pending = api
    .device('sensor')
    .getData({ eeg: { signal: a.signal, preset: 0 }, events: { signal: b.signal, date: '2026-10-22' } });
  const call = t.calls.at(-1);
  assert.deepEqual(call.command.request.eeg, { preset: 0 });
  assert.deepEqual(call.command.request.events, { date: '2026-10-22' });
  assert.equal(call.options.signal.aborted, false);
  b.abort();
  assert.equal(call.options.signal.aborted, true);
  finish({ status: 'partial' });
  await pending;
  await api.close();
});

test('native fields named signal are preserved when they are not actual cancellation handles', async () => {
  const t = transport(() => ({ status: 'ok' })),
    api = await connectHealthServer(t);
  await api.device('sensor').command('inspect', { signal: 'optical-red', gain: 1 });
  assert.deepEqual(t.calls.at(-1).command.request, { signal: 'optical-red', gain: 1 });
  assert.equal(t.calls.at(-1).options.signal, undefined);
  await api.close();
});
