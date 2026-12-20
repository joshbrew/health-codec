import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'node:http';
import { WebSocket } from 'ws';
import {
  createHealthService,
  createHealthRequestHandler,
  startHealthDemoServer,
  startHealthDemoWorker,
} from '../src/server.mjs';
import { connectHealthServer, healthHttpTransport, healthSocketTransport } from 'health-codec/api/remote';
import { decodeHealthWire, encodeHealthWire } from 'health-codec/rpc/wire';
import { HealthRpcError } from 'health-codec/rpc/types';
const moduleUrl = new URL('./server-fixture.mjs', import.meta.url),
  deviceIds = ['sensor', 'login'];
const auth = { token: 'test', transport: 'test' },
  grant = { subject: 'principal', targetUserId: 'owner', deviceIds };
const service = (options) => createHealthService({ moduleUrl, authorize: () => grant, ...options });
async function send(s, id, command) {
  const result = await s.request(auth, id, command),
    reply = decodeHealthWire(result.bytes);
  assert.equal(reply.ok, true);
  return { id: result.sessionId, value: reply.value };
}
test('worker server lists without setup, hides session credentials and retains exact native data/reference identity', async () => {
  const s = service();
  try {
    const opened = await send(s, undefined, { operation: 'list' });
    assert.equal(opened.value.devices.length, 2);
    assert.equal(opened.value.targetUserId, 'owner');
    const id = opened.id;
    assert.equal((await send(s, id, { deviceId: 'sensor', operation: 'state' })).value, 'setup-required');
    assert.deepEqual(
      (
        await send(s, id, {
          deviceId: 'sensor',
          operation: 'setup',
          request: { privateToken: 'remote-path' },
        })
      ).value,
      { status: 'ready' },
    );
    const reading = (await send(s, id, { deviceId: 'sensor', operation: 'read', metric: 'eeg' })).value;
    assert.equal(reading.status, 'ok');
    assert.equal(reading.raw.owner, 'owner');
    assert.ok(reading.raw.threadId > 0);
    assert.strictEqual(reading.data.eeg, reading.raw);
    assert.deepEqual(reading.raw.samples, new BigInt64Array([9223372036854775800n]));
    assert.ok(!JSON.stringify({ ...reading, raw: undefined, data: undefined }).includes('never-send'));
  } finally {
    await s.close();
  }
});
test('server rejects cross-owner/target sessions, unauthorized devices and executable operation names', async () => {
  let current = grant;
  const s = service({ authorize: () => current });
  try {
    const { id } = await send(s, undefined, { operation: 'list' });
    current = { ...grant, subject: 'intruder' };
    await assert.rejects(s.request(auth, id, { operation: 'list' }), { code: 'forbidden' });
    current = grant;
    const unknown = decodeHealthWire(
      (await s.request(auth, id, { operation: 'specific', deviceId: 'sensor' })).bytes,
    );
    assert.equal(unknown.ok, false);
    await assert.rejects(s.request(auth, id, { operation: 'setup', deviceId: 'not-allowed' }), {
      code: 'forbidden',
    });
  } finally {
    await s.close();
  }
});
test('authorization is rechecked after reads and revoked results never leave the server', async () => {
  let allowed = true;
  const s = service({ authorize: () => (allowed ? grant : null) });
  try {
    const { id } = await send(s, undefined, { operation: 'list' });
    await send(s, id, { operation: 'setup', deviceId: 'sensor' });
    const pending = s.request(auth, id, {
      operation: 'read',
      deviceId: 'sensor',
      metric: 'events',
      request: { delay: 100 },
    });
    await delay(30);
    allowed = false;
    await assert.rejects(pending, { code: 'unauthorized' });
  } finally {
    await s.close();
  }
});
test('stream credits perform no hidden pulls and normal return keeps the device ready', async () => {
  const s = service();
  try {
    const { id } = await send(s, undefined, { operation: 'list' });
    await send(s, id, { operation: 'setup', deviceId: 'sensor' });
    const streamId = (await send(s, id, { operation: 'stream.open', deviceId: 'sensor', metric: 'eeg' }))
      .value;
    await delay(20);
    assert.equal(
      (await send(s, id, { operation: 'read', deviceId: 'sensor', metric: 'events' })).value.raw.pulls,
      0,
    );
    assert.equal(
      (await send(s, id, { operation: 'stream.next', deviceId: 'sensor', streamId })).value.value.raw.pulls,
      1,
    );
    await send(s, id, { operation: 'stream.return', deviceId: 'sensor', streamId });
    assert.equal((await send(s, id, { operation: 'state', deviceId: 'sensor' })).value, 'ready');
  } finally {
    await s.close();
  }
});
test('configured physical resource leases prevent two sessions claiming the same device', async () => {
  const s = service({ resourceKeys: { sensor: 'shared-hardware' } });
  try {
    const a = await send(s, undefined, { operation: 'list' }),
      b = await send(s, undefined, { operation: 'list' });
    await send(s, a.id, { operation: 'setup', deviceId: 'sensor' });
    await send(s, b.id, { operation: 'disconnect', deviceId: 'sensor' });
    await assert.rejects(s.request(auth, b.id, { operation: 'setup', deviceId: 'sensor' }), { code: 'busy' });
    await send(s, a.id, { operation: 'disconnect', deviceId: 'sensor' });
    assert.equal((await send(s, b.id, { operation: 'setup', deviceId: 'sensor' })).value.status, 'ready');
  } finally {
    await s.close();
  }
});
test('server deadlines fence and terminate noncooperative callbacks while the event loop stays responsive', async () => {
  const s = service({ timeoutMs: 200 });
  try {
    const { id } = await send(s, undefined, { operation: 'list' });
    await send(s, id, { operation: 'setup', deviceId: 'sensor' });
    const pending = s.request(auth, id, {
      operation: 'read',
      deviceId: 'sensor',
      metric: 'events',
      request: { stall: true },
    });
    await delay(20);
    assert.equal(s.stats().pending, 1);
    await assert.rejects(pending, { code: 'deadline' });
    assert.equal(s.stats().sessions, 0);
  } finally {
    await s.close();
  }
});
test('transport abort closes the session and suppresses late data', async () => {
  const s = service();
  try {
    const { id } = await send(s, undefined, { operation: 'list' });
    await send(s, id, { operation: 'setup', deviceId: 'sensor' });
    const controller = new AbortController(),
      pending = s.request(
        auth,
        id,
        { operation: 'read', deviceId: 'sensor', metric: 'events', request: { delay: 500 } },
        { signal: controller.signal },
      );
    await delay(20);
    controller.abort();
    await assert.rejects(pending, { code: 'closed' });
    assert.equal(s.stats().sessions, 0);
  } finally {
    await s.close();
  }
});
test('session and pending request limits reject work instead of queuing', async () => {
  const s = service({ maxSessions: 1, maxPending: 1 });
  try {
    const { id } = await send(s, undefined, { operation: 'list' });
    await assert.rejects(s.request(auth, undefined, { operation: 'list' }), { code: 'capacity' });
    await send(s, id, { operation: 'setup', deviceId: 'sensor' });
    const pending = s.request(auth, id, {
      operation: 'read',
      deviceId: 'sensor',
      metric: 'events',
      request: { delay: 100 },
    });
    await delay(10);
    await assert.rejects(s.request(auth, id, { operation: 'state', deviceId: 'sensor' }), { code: 'busy' });
    await pending;
  } finally {
    await s.close();
  }
});
for (const kind of ['http', 'socket'])
  test(`${kind} client uses familiar getters, preserves native values, and supports login actions`, async () => {
    const demo = await startHealthDemoServer({ moduleUrl, deviceIds, sockets:kind==='socket' });
    let client;
    try {
      const transport =
        kind === 'http'
          ? healthHttpTransport(demo.url, { token: demo.token })
          : healthSocketTransport(demo.url.replace('http:', 'ws:') + '/socket', { token: demo.token });
      client = await connectHealthServer(transport);
      const d = await client.start('sensor');
      const reading = await d.getEeg();
      assert.equal(reading.raw.samples[0], 9223372036854775800n);
      assert.strictEqual(reading.raw, reading.data.eeg);
      const stream = d.stream('eeg');
      assert.equal((await stream.next()).value.status, 'ok');
      await stream.return();
      await assert.rejects(
        client.start('login'),
        (error) => error.code === 'workflow' && error.action.kind === 'login',
      );
      assert.equal((await client.device('login').completeLogin({ code: 'allowed' })).status, 'ready');
      assert.equal((await client.device('login').getSleep()).data.sleep.duration, 0);
    } finally {
      await client?.close();
      await demo.close();
    }
  });
test('HTTP handlers mount on existing servers and reject unauthorized origins/body overflow', async () => {
  const s = service(),
    handler = createHealthRequestHandler(s, { maxBodyBytes: 1024 }),
    server = createServer((req, res) => void handler(req, res));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/health-codec`;
  try {
    for (const init of [
      { headers: { Origin: 'https://untrusted.test' }, body: encodeHealthWire({ operation: 'list' }) },
      { body: new Uint8Array(2048) },
    ]) {
      const response = await fetch(url, { method: 'POST', ...init });
      assert.equal(response.status, 400);
      assert.equal(decodeHealthWire(new Uint8Array(await response.arrayBuffer())).ok, false);
    }
  } finally {
    await s.close();
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
  }
});
test('socket connection requires authenticated first list frame and never places token in URL', async () => {
  const demo = await startHealthDemoServer({ moduleUrl, deviceIds, sockets:true }),
    socket = new WebSocket(demo.url.replace('http:', 'ws:') + '/socket');
  try {
    await new Promise((r) => socket.once('open', r));
    const response = new Promise((r) => socket.once('message', r));
    socket.send(encodeHealthWire({ id: 1, command: { operation: 'list' }, token: 'wrong' }));
    const envelope = decodeHealthWire(new Uint8Array(await response));
    assert.equal(decodeHealthWire(envelope.bytes).error.code, 'unauthorized');
    assert.equal(demo.service.stats().sessions, 0);
  } finally {
    socket.terminate();
    await demo.close();
  }
});
test('dedicated HTTP/socket worker hosts child device workers and confirms graceful shutdown', async () => {
  const server = await startHealthDemoWorker({ moduleUrl, deviceIds });
  let api;
  try {
    api = await connectHealthServer(healthHttpTransport(server.url, { token: server.token }));
    const d = await api.start('sensor');
    assert.equal((await d.getEeg()).status, 'ok');
    assert.equal((await server.stats()).sessions, 1);
    await api.close();
    assert.equal((await server.stats()).sessions, 0);
  } finally {
    await api?.close();
    assert.deepEqual(await server.close(), { forced: false });
  }
});
test('explicit business hooks run in the worker and request mappings apply to common reads', async () => {
  const s = service();
  try {
    const { id } = await send(s, undefined, { operation: 'list' });
    await send(s, id, { operation: 'setup', deviceId: 'sensor' });
    await send(s, id, { operation: 'read', deviceId: 'sensor', metric: 'eeg' });
    const reading = (await send(s, id, { operation: 'read', deviceId: 'sensor', metric: 'events' })).value;
    assert.equal(reading.raw.observed, 1);
    assert.equal(reading.raw.mapped, true);
  } finally {
    await s.close();
  }
});
test(
  'CPU-blocked workers are terminated and their resource stays quarantined after unconfirmed cleanup',
  { timeout: 7000 },
  async () => {
    const s = service({ timeoutMs: 100, resourceKeys: { sensor: 'one-physical-device' } });
    try {
      const a = await send(s, undefined, { operation: 'list' }),
        b = await send(s, undefined, { operation: 'list' });
      await send(s, a.id, { operation: 'setup', deviceId: 'sensor' });
      const pending = s.request(auth, a.id, {
        operation: 'read',
        deviceId: 'sensor',
        metric: 'eeg',
        request: { block: true },
      });
      await delay(20);
      assert.equal(s.stats().pending, 1);
      await assert.rejects(pending, { code: 'deadline' });
      await delay(3100);
      await assert.rejects(s.request(auth, b.id, { operation: 'setup', deviceId: 'sensor' }), {
        code: 'busy',
      });
    } finally {
      await s.close();
    }
  },
);
test('HTTP CORS preflight permits only the configured app origin', async () => {
  const demo = await startHealthDemoServer({ moduleUrl, deviceIds, allowedOrigins: ['https://app.example'] });
  try {
    const response = await fetch(demo.url, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://app.example',
        'Access-Control-Request-Headers': 'authorization,health-codec-session',
      },
    });
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), 'https://app.example');
    assert.match(response.headers.get('Access-Control-Allow-Headers'), /Health-Codec-Session/);
    const denied = await fetch(demo.url, { method: 'OPTIONS', headers: { Origin: 'https://other.example' } });
    assert.equal(denied.status, 400);
  } finally {
    await demo.close();
  }
});
test('idle server sessions release without background device polling', { timeout: 4000 }, async () => {
  const s = service({ idleMs: 1000 });
  try {
    await send(s, undefined, { operation: 'list' });
    await delay(2200);
    assert.equal(s.stats().sessions, 0);
  } finally {
    await s.close();
  }
});
test('remote errors retain their public class identity and failed socket setup closes transport', async () => {
  const demo = await startHealthDemoServer({ moduleUrl, deviceIds, sockets:true });
  try {
    await assert.rejects(
      connectHealthServer(
        healthSocketTransport(demo.url.replace('http:', 'ws:') + '/socket', { token: 'wrong' }),
      ),
      (error) => error instanceof HealthRpcError && error.code === 'unauthorized',
    );
  } finally {
    await demo.close();
  }
});

test('short URL client and one-request start preserve explicit command allowlists', async () => {
  const demo = await startHealthDemoServer({ moduleUrl, deviceIds });
  let api;
  try {
    api = await connectHealthServer(demo.url, { token: demo.token });
    const device = await api.start('sensor');
    assert.deepEqual((await device.capabilities()).commands, ['inspect']);
    const result = await device.command('inspect', { format: 'all', preset: 0 });
    assert.equal(result.status, 'ok');
    assert.deepEqual(result.data.input, { format: 'all', preset: 0 });
    assert.ok(result.data.threadId > 0);
    await assert.rejects(device.command('privateControl'), { code: 'forbidden' });
    assert.equal(await device.state(), 'ready');
    assert.strictEqual(await device.start(), device);
  } finally {
    await api?.close();
    await demo.close();
  }
});

test('start cannot bypass a different session’s physical resource lease', async () => {
  const demo = await startHealthDemoServer({ moduleUrl, deviceIds, resourceKeys: { sensor: 'one-sensor' } });
  let a, b;
  try {
    a = await connectHealthServer(demo.url, { token: demo.token });
    b = await connectHealthServer(demo.url, { token: demo.token });
    await a.start('sensor');
    await assert.rejects(b.start('sensor'), { code: 'busy' });
    await a.device('sensor').disconnect();
    assert.equal((await b.start('sensor')).source.id, 'fixture');
  } finally {
    await a?.close();
    await b?.close();
    await demo.close();
  }
});
