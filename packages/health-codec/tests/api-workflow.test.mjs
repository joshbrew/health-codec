import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createHealthApi,
  defineHealthDevice,
  healthReady,
  healthAction,
  healthReading,
  HealthStartError,
} from '../dist/api/index.js';
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const definition = (extra) =>
  defineHealthDevice({
    id: 'fixture',
    transport: 'test',
    setup: () => healthReady({ native: true }),
    ...extra,
  });
test('concurrent disconnects share cleanup and do not abort the first caller', async () => {
  let finish, calls = 0;
  const api = createHealthApi({ sensor: definition({
    disconnect: () => {
      calls++;
      return new Promise(resolve => { finish = resolve; });
    },
  }) });
  const device = await api.start('sensor');
  const first = device.disconnect(), second = device.disconnect();
  assert.strictEqual(first, second);
  await delay(0);
  assert.equal(calls, 1);
  assert.equal((await device.setup()).status, 'busy');
  finish();
  await Promise.all([first, second, api.close()]);
  assert.equal(calls, 1);
});
test('start returns the exact typed handle, preserves full native API access and performs setup once', async () => {
  let setups = 0;
  const nativeApi = { native: () => 42 },
    api = createHealthApi({
      sensor: definition({
        api: nativeApi,
        setup: (input) => {
          setups++;
          return healthReady(input);
        },
      }),
    });
  const start = api.start,
    device = await start('sensor', { port: 'selected' });
  assert.strictEqual(device, api.device('sensor'));
  assert.equal(device.api.native(), 42);
  assert.strictEqual(device.api, nativeApi);
  assert.equal('specific' in device, false);
  assert.strictEqual(await device.start({ port: 'other' }), device);
  assert.equal(setups, 1);
  await api.close();
});
test('identical concurrent starts share setup; conflicting requests stay explicit and do not replace an opening device', async () => {
  let finish,
    setups = 0;
  const api = createHealthApi({
      sensor: definition({
        setup: () => {
          setups++;
          return new Promise((resolve) => (finish = resolve));
        },
      }),
    }),
    request = { port: 'one' },
    device = api.device('sensor');
  const a = device.start(request),
    b = api.start('sensor', request);
  await delay(0);
  await assert.rejects(
    device.start({ port: 'two' }),
    (error) => error instanceof HealthStartError && error.code === 'busy',
  );
  finish(healthReady({ native: true }));
  assert.strictEqual(await a, await b);
  assert.equal(setups, 1);
  await api.close();
});
test('start preserves login actions and completeLogin can activate the same handle without repeating setup', async () => {
  let setups = 0;
  const action = { kind: 'login', authorizationUrl: 'https://example.test/login' },
    api = createHealthApi({
      cloud: definition({
        setup: () => {
          setups++;
          return healthAction(action);
        },
        completeLogin: () => healthReady({ token: 'private' }),
      }),
    });
  const device = api.device('cloud');
  await assert.rejects(
    device.start(),
    (error) =>
      error instanceof HealthStartError &&
      error.action === action &&
      error.result.status === 'action-required',
  );
  await device.completeLogin({ code: 'explicit' });
  assert.strictEqual(await api.start('cloud'), device);
  assert.equal(setups, 1);
  await api.close();
});
test('start cancellation fences late native readiness and closes the abandoned session', async () => {
  let finish,
    closed = 0;
  const api = createHealthApi({
      sensor: definition({
        setup: () => new Promise((resolve) => (finish = resolve)),
        disconnect: () => {
          closed++;
        },
      }),
    }),
    controller = new AbortController(),
    pending = api.start('sensor', { signal: controller.signal });
  await delay(0);
  controller.abort();
  await assert.rejects(pending, (error) => error instanceof HealthStartError && error.code === 'aborted');
  finish(healthReady({ native: true }));
  await delay(0);
  assert.equal(closed, 1);
  assert.equal(api.device('sensor').state(), 'setup-required');
  await api.close();
});
test('commands retain native output status, typed arrays, method binding and session context without metric reshaping', async () => {
  const raw = { status: 'closed', rows: new BigInt64Array([9223372036854775800n]), vendorSpecific: 0 };
  let context, receiver;
  const source = definition({
      commands: {
        inspect(request, ctx) {
          receiver = this;
          context = ctx;
          assert.equal(request.preset, 2);
          assert.equal(request.signal, 'optical-red');
          assert.ok(ctx.signal instanceof AbortSignal);
          return raw;
        },
      },
    }),
    api = createHealthApi({ sensor: source }, { clock: () => 123 }),
    device = await api.start('sensor');
  const result = await device.command('inspect', { preset: 2, signal: 'optical-red' });
  assert.equal(result.status, 'ok');
  assert.strictEqual(result.data, raw);
  assert.strictEqual(receiver, source);
  assert.equal(context.session.native, true);
  assert.equal(result.receivedTimeMs, 123);
  assert.deepEqual(device.capabilities().commands, ['inspect']);
  await api.close();
});
test('commands share setup, authorization, concurrency and generation fencing rather than bypassing lifecycle policy', async () => {
  let finish;
  const operations = [],
    api = createHealthApi(
      { sensor: definition({ commands: { inspect: () => new Promise((resolve) => (finish = resolve)) } }) },
      { maxConcurrent: 1, authorize: ({ operation }) => operations.push(operation) },
    ),
    device = api.device('sensor');
  assert.equal((await device.command('inspect')).status, 'setup-required');
  assert.equal((await device.command('missing')).status, 'unsupported');
  await device.start();
  const pending = device.command('inspect');
  await delay(0);
  assert.equal((await device.command('inspect')).status, 'busy');
  await device.disconnect();
  assert.equal((await pending).status, 'closed');
  finish({ private: 'late' });
  await delay(0);
  assert.ok(operations.includes('command:inspect'));
  await api.close();
});
test('denied command policy never calls the native operation or emits native diagnostic text', async () => {
  let calls = 0;
  const api = createHealthApi(
      {
        sensor: definition({
          commands: {
            inspect: () => {
              calls++;
              return 'private';
            },
          },
        }),
      },
      {
        authorize: ({ operation }) => {
          if (operation.startsWith('command:')) throw new Error('private credentials');
        },
      },
    ),
    device = await api.start('sensor');
  const result = await device.command('inspect');
  assert.equal(result.status, 'source-error');
  assert.equal(calls, 0);
  assert.equal(JSON.stringify(result).includes('private'), false);
  await api.close();
});
test('invalid command trees fail before setup and commands do not weaken unsupported metric behavior', async () => {
  for (const commands of [{ then: () => {} }, { constructor: () => {} }, { inspect: 'not executable' }, []])
    assert.throws(() => createHealthApi({ sensor: definition({ commands }) }));
  const api = createHealthApi({
      sensor: definition({
        commands: { inspect: () => undefined },
        getPpg: () => healthReading(new Uint16Array([0])),
      }),
    }),
    device = await api.start('sensor');
  assert.equal((await device.command('inspect')).data, undefined);
  assert.equal((await device.getSleep()).status, 'unsupported');
  assert.equal((await device.getPpg()).data.ppg[0], 0);
  await api.close();
});

test('start cannot reopen while native shutdown is pending or has exceeded its public deadline', async () => {
  let finish;
  const api = createHealthApi(
      { sensor: definition({ disconnect: () => new Promise((resolve) => (finish = resolve)) }) },
      { setupTimeoutMs: 20 },
    ),
    device = await api.start('sensor');
  const close = device.disconnect();
  await assert.rejects(close, { code: 'deadline' });
  await assert.rejects(device.start(), (error) => error instanceof HealthStartError && error.code === 'busy');
  finish();
  await delay(0);
  assert.strictEqual(await device.start(), device);
  await device.disconnect().catch(() => {});
});
