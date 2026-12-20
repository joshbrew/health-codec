import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import {
  createCorosClient,
  createCorosHttpClient,
  createCorosHttpTransport,
  createCorosOAuth,
  corosReadTools,
} from '../dist/cloud/coros.js';
import { createHealthApi } from '../dist/api/index.js';
import { corosDevice } from '../dist/api/sources.js';
import { CloudError } from '../dist/cloud/index.js';
const is = (code) => (e) => e instanceof CloudError && e.code === code,
  result = (text = 'native report') => ({
    content: [{ type: 'text', text }],
    structuredContent: { future_native_field: null },
    isError: false,
  });
function httpFixture({ sse = false, reply = result(), version = '2025-06-18', onRequest } = {}) {
  const calls = [];
  let cancelled = 0;
  return {
    calls,
    get cancelled() {
      return cancelled;
    },
    fetch: async (url, init) => {
      const body = init.body ? JSON.parse(init.body) : undefined,
        c = { url, init, body };
      calls.push(c);
      const injected = await onRequest?.(c);
      if (injected) return injected;
      if (init.method === 'DELETE') return new Response(null, { status: 204 });
      if (body.method === 'notifications/initialized') return new Response(null, { status: 202 });
      const data = {
        jsonrpc: '2.0',
        id: body.id,
        result:
          body.method === 'initialize'
            ? {
                protocolVersion: version,
                capabilities: { tools: {} },
                serverInfo: { name: 'fixture', version: '1' },
              }
            : body.method === 'tools/list'
              ? {
                  tools: [
                    { name: 'querySleepOverview', inputSchema: { type: 'object' } },
                    { name: 'createTrainingPlan', inputSchema: { type: 'object' } },
                  ],
                  nextCursor: 'next',
                }
              : reply,
      };
      if (body.method === 'initialize')
        return Response.json(data, { headers: { 'mcp-session-id': 'session-fixture' } });
      if (!sse) return Response.json(data);
      const text =
          ':heartbeat\r\ndata: ' +
          JSON.stringify({ jsonrpc: '2.0', method: 'notifications/progress', params: {} }) +
          '\r\n\r\ndata: ' +
          JSON.stringify(data) +
          '\r\n\r\n',
        bytes = new TextEncoder().encode(text);
      let at = 0;
      return new Response(
        new ReadableStream({
          pull(controller) {
            if (at < bytes.length) controller.enqueue(bytes.subarray(at, ++at));
          },
          cancel() {
            cancelled++;
          },
        }),
        { headers: { 'content-type': 'text/event-stream' } },
      );
    },
  };
}
test('all 27 documented read/export tools retain typed native RPC argument names and original report objects', async () => {
  const calls = [],
    raw = result(),
    client = createCorosClient({
      rpc: {
        request: async (...v) => {
          calls.push(v);
          return raw;
        },
      },
    });
  assert.equal(Object.keys(client.tools).length, 27);
  assert.strictEqual(await client.tools.querySleepHrv({ startDate: '', endDate: '', days: 7 }), raw);
  assert.equal(calls[0][0], 'tools/call');
  assert.deepEqual(calls[0][1], {
    name: 'querySleepHrv',
    arguments: { startDate: '', endDate: '', days: 7 },
  });
  assert.equal(raw.structuredContent.future_native_field, null);
  await client.close();
});
test('wrong fields/types/dates/required arguments and write operations fail before RPC', async () => {
  let calls = 0;
  const c = createCorosClient({
    rpc: {
      request: async () => {
        calls++;
        return result();
      },
    },
  });
  for (const [name, args] of [
    ['createTrainingPlan', {}],
    ['querySleepOverview', { startDate: '20260230' }],
    ['querySleepHrv', { days: 7 }],
    ['queryDevices', { user_id: 'foreign' }],
    ['queryStressTimeSeries', { startDate: '20261001', endDate: '20261020', days: 7 }],
    ['querySportRecords', {}],
  ])
    await assert.rejects(c.call(name, args), CloudError);
  assert.equal(calls, 0);
});
test('FIT tools require explicit opt-in and exact single activity or bounded file query', async () => {
  const a = createCorosClient({ rpc: { request: async () => result() } });
  await assert.rejects(a.tools.downloadActivityFitFiles({ limit: 1 }), is('forbidden'));
  const b = createCorosClient({ allowFiles: true, rpc: { request: async () => result() } });
  await assert.rejects(b.tools.downloadActivityFitFiles({ labelId: 'a' }), CloudError);
  await assert.rejects(b.tools.downloadActivityFitFiles({ limit: 11 }), CloudError);
  assert.ok(
    (await b.tools.queryActivityFitFileDownloadUrls({ labelId: 'a', sportType: 100, limit: 1 })).content,
  );
});
test('native tool failures remain native isError results rather than fake successful numeric measurements', async () => {
  const raw = { content: [{ type: 'text', text: 'native tool refused' }], isError: true };
  const c = createCorosClient({ rpc: { request: async () => raw } }),
    d = await createHealthApi({ watch: corosDevice(c) }).start('watch'),
    r = await d.getSleep();
  assert.equal(r.status, 'ok');
  assert.strictEqual(r.raw, raw);
  assert.equal(r.data.sleep.isError, true);
  assert.equal('stages' in r.data.sleep, false);
  await d.disconnect();
});
test('common getters fill documented defaults, retain calendar text and close only their owned session', async () => {
  const calls = [];
  let closes = 0;
  const client = createCorosClient({
      rpc: {
        request: async (_m, p) => {
          calls.push(p);
          return result('2026-10-22 sleep 7h');
        },
        close: async () => {
          closes++;
        },
      },
    }),
    h = createHealthApi({ watch: corosDevice(client) }),
    d = await h.start('watch');
  assert.equal(calls.length, 0);
  await d.getSleep({ days: 1 });
  await d.getHrv();
  await d.getHeartRate({ kind: 'resting', days: 2 });
  await d.getActivity();
  await d.getProfile();
  await d.getDevices();
  assert.equal(calls[1].arguments.days, 7);
  assert.deepEqual(calls[3].arguments.sportTypeCodes, [65535]);
  assert.strictEqual(d.api, client);
  await h.close();
  assert.equal(closes, 1);
  await assert.rejects(client.tools.queryDevices(), is('closed'));
});
test('HTTP construction is inert and one session handshake is reused with explicit regional/session/protocol headers', async () => {
  const f = httpFixture(),
    c = createCorosHttpClient({ region: 'eu', accessToken: 'synthetic', fetch: f.fetch });
  assert.equal(f.calls.length, 0);
  await c.tools.queryUserInfo();
  await c.tools.queryDevices();
  assert.deepEqual(
    f.calls.map((c) => c.body?.method),
    ['initialize', 'notifications/initialized', 'tools/call', 'tools/call'],
  );
  assert.ok(
    f.calls.every(
      (c) =>
        c.url === 'https://mcpeu.coros.com/mcp' &&
        c.init.redirect === 'error' &&
        c.init.credentials === 'omit',
    ),
  );
  assert.equal(f.calls.at(-1).init.headers['mcp-session-id'], 'session-fixture');
  assert.equal(f.calls.at(-1).init.headers['mcp-protocol-version'], '2025-06-18');
  await c.close();
  await c.close();
  assert.equal(f.calls.filter((c) => c.init.method === 'DELETE').length, 1);
});
test('incremental SSE handles UTF8, comments/notifications, native reports and promptly cancels after the matching result', async () => {
  const f = httpFixture({ sse: true, reply: result('native μ sleep report') }),
    c = createCorosHttpClient({ accessToken: 'synthetic', fetch: f.fetch });
  assert.equal((await c.tools.queryDevices()).content[0].text, 'native μ sleep report');
  assert.equal(f.cancelled, 1);
  await c.close();
});
test('one in-flight request rejects excess work without a hidden queue', async () => {
  let release;
  const f = httpFixture({
      onRequest: (c) =>
        c.body?.method === 'tools/call'
          ? new Promise((r) => {
              release = () => r(Response.json({ jsonrpc: '2.0', id: c.body.id, result: result() }));
            })
          : undefined,
    }),
    c = createCorosHttpClient({ accessToken: 'synthetic', fetch: f.fetch }),
    a = c.tools.queryDevices();
  while (!release) await new Promise((r) => setTimeout(r, 0));
  await assert.rejects(c.tools.queryDevices(), is('capacity'));
  release();
  await a;
  await c.close();
});
test('caller abort terminates the HTTP read and fences the session without another handshake', async () => {
  const f = httpFixture({
      onRequest: (c) =>
        c.body?.method === 'tools/call'
          ? new Promise((_r, reject) =>
              c.init.signal.addEventListener(
                'abort',
                () => reject(new DOMException('closed', 'AbortError')),
                { once: true },
              ),
            )
          : undefined,
    }),
    c = createCorosHttpClient({ accessToken: 'synthetic', fetch: f.fetch }),
    controller = new AbortController(),
    p = c.tools.queryDevices({}, { signal: controller.signal });
  while (!f.calls.some((c) => c.body?.method === 'tools/call')) await new Promise((r) => setTimeout(r, 0));
  controller.abort();
  await assert.rejects(p, is('closed'));
  await assert.rejects(c.tools.queryDevices(), is('closed'));
  await c.close();
  assert.equal(f.calls.filter((c) => c.body?.method === 'initialize').length, 1);
});
test('version mismatch, unrelated response IDs, oversized body and native RPC errors fail visibly', async () => {
  for (const setup of [
    { version: 'old' },
    {
      onRequest: (c) =>
        c.body?.method === 'tools/call'
          ? Response.json({ jsonrpc: '2.0', id: 999, result: result() })
          : undefined,
    },
    { reply: result('x'.repeat(4096)) },
    {
      onRequest: (c) =>
        c.body?.method === 'tools/call'
          ? Response.json({ jsonrpc: '2.0', id: c.body.id, error: { code: -1, message: 'private' } })
          : undefined,
    },
  ]) {
    const f = httpFixture(setup),
      c = createCorosHttpClient({ accessToken: 'synthetic', fetch: f.fetch, maxResponseBytes: 1024 });
    await assert.rejects(c.tools.queryDevices(), CloudError);
    await c.close();
  }
});
test('raw transport cannot bypass the write/export allowlist and catalog metadata cannot enable writes', async () => {
  const f = httpFixture(),
    rpc = createCorosHttpTransport({ accessToken: 'synthetic', fetch: f.fetch });
  await assert.rejects(
    rpc.request('tools/call', { name: 'createTrainingPlan', arguments: {} }),
    is('forbidden'),
  );
  await assert.rejects(
    rpc.request('tools/call', { name: 'downloadActivityFitFiles', arguments: { limit: 1 } }),
    is('forbidden'),
  );
  assert.equal(f.calls.length, 0);
  const c = createCorosClient({ rpc }),
    page = await c.listTools();
  assert.equal(page.tools[1].name, 'createTrainingPlan');
  assert.equal(page.nextCursor, 'next');
  await assert.rejects(c.call('createTrainingPlan', {}), is('forbidden'));
  await c.close();
});
test('HTTP status errors expose sanitized codes and never leak account/provider exception text', async () => {
  const f = httpFixture({
      onRequest: (c) =>
        c.body?.method === 'tools/call' ? new Response('private-account-body', { status: 403 }) : undefined,
    }),
    c = createCorosHttpClient({ accessToken: 'synthetic', fetch: f.fetch });
  await assert.rejects(
    c.tools.queryDevices(),
    (e) => e.code === 'forbidden' && !String(e).includes('private-account'),
  );
  await c.close();
});
test('OAuth registration/code/refresh use fixed regional endpoints and mandatory S256 resource/state', async () => {
  const calls = [],
    oauth = createCorosOAuth({
      region: 'us',
      fetch: async (url, init) => {
        calls.push({ url, init });
        return Response.json(
          url.endsWith('/register')
            ? { client_id: 'registered-client' }
            : {
                access_token: 'access',
                refresh_token: 'rotated',
                token_type: 'Bearer',
                expires_in: 123,
                scope: 'openid offline_access mcp.tools',
              },
        );
      },
    }),
    client = await oauth.register({ clientName: 'Health Codec', redirectUri: 'https://app.test/cb' }),
    verifier = 'a'.repeat(43),
    url = new URL(
      await oauth.authorizationUrl({
        clientId: client.clientId,
        redirectUri: 'https://app.test/cb',
        state: 'one-use',
        verifier,
      }),
    );
  assert.equal(url.searchParams.get('resource'), 'https://mcpus.coros.com/mcp');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(url.searchParams.get('state'), 'one-use');
  assert.notEqual(url.searchParams.get('code_challenge'), verifier);
  const token = await oauth.exchange({
    clientId: client.clientId,
    redirectUri: 'https://app.test/cb',
    code: 'fixture',
    verifier,
  });
  assert.equal(token.expiresInSeconds, 123);
  await oauth.refresh({ clientId: client.clientId, refreshToken: token.refreshToken });
  assert.ok(calls.every((c) => c.url.startsWith('https://mcpus.coros.com/')));
  assert.equal(new URLSearchParams(calls[2].init.body).get('refresh_token'), 'rotated');
});
test('OAuth rejects insecure redirects, short verifier, unknown regions/scopes and response overflow', async () => {
  assert.throws(() => createCorosOAuth({ region: 'foreign' }), CloudError);
  const oauth = createCorosOAuth({ fetch: async () => Response.json({ client_id: 'x' }) });
  await assert.rejects(
    oauth.authorizationUrl({
      clientId: 'x',
      state: 's',
      redirectUri: 'http://remote.test/cb',
      verifier: 'a'.repeat(43),
    }),
    CloudError,
  );
  await assert.rejects(
    oauth.authorizationUrl({ clientId: 'x', state: 's', redirectUri: 'https://app.test', verifier: 'short' }),
    CloudError,
  );
  const large = createCorosOAuth({
    maxResponseBytes: 10,
    fetch: async () => Response.json({ client_id: 'x'.repeat(100) }),
  });
  await assert.rejects(
    large.register({ clientName: 'Health', redirectUri: 'https://app.test' }),
    is('capacity'),
  );
});
test('actual loopback HTTP carries initialization, SSE, explicit cancellation/close and stable native result shape', async (t) => {
  const methods = [],
    server = createServer(async (req, res) => {
      methods.push(req.method);
      if (req.method === 'DELETE') {
        res.writeHead(204).end();
        return;
      }
      let text = '';
      for await (const b of req) text += b;
      const body = JSON.parse(text);
      if (body.method === 'notifications/initialized') {
        res.writeHead(202).end();
        return;
      }
      if (body.method === 'initialize') {
        res
          .writeHead(200, { 'content-type': 'application/json', 'mcp-session-id': 'loopback-owned' })
          .end(
            JSON.stringify({
              jsonrpc: '2.0',
              id: body.id,
              result: { protocolVersion: '2025-06-18', capabilities: { tools: {} } },
            }),
          );
        return;
      }
      assert.equal(req.headers['mcp-session-id'], 'loopback-owned');
      res.writeHead(200, { 'content-type': 'text/event-stream' });
      res.write(
        'data: ' +
          JSON.stringify({ jsonrpc: '2.0', id: body.id, result: result('native loopback report') }) +
          '\n\n',
      );
    });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(
    () =>
      new Promise((r) => {
        server.closeAllConnections();
        server.close(r);
      }),
  );
  const endpoint = 'http://127.0.0.1:' + server.address().port,
    c = createCorosHttpClient({
      accessToken: 'synthetic-only',
      fetch: (url, init) => {
        assert.equal(url, 'https://mcp.coros.com/mcp');
        return fetch(endpoint, init);
      },
    });
  assert.equal((await c.tools.queryDevices()).content[0].text, 'native loopback report');
  await c.close();
  assert.deepEqual(methods, ['POST', 'POST', 'POST', 'DELETE']);
});
