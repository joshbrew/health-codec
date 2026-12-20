// Default is entirely synthetic. --public-sandbox explicitly calls Oura's generated-data service; no keys/accounts.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createCloudEngine } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';
import { createOuraSandboxProvider, createOuraDataClient, ouraCollections } from 'health-codec/cloud/oura';

const live = process.argv.includes('--public-sandbox'), now = Date.now(), checks = [], statuses = [];
const original = createOuraSandboxProvider({ historyStartMs: now - 2 * 86400000 });
const provider = { ...original, async fetchPage(ctx) {
  const page = await original.fetchPage(ctx), collection = ouraCollections[ctx.metric];
  const client = createOuraDataClient({ request: ctx.request, sandbox: true });
  try {
    if (collection.byId && page.records.length) {
      const result = await client.get(ctx.metric, page.records[0].id);
      assert.equal(result.id, page.records[0].id); checks.push({ metric: ctx.metric, operation: 'by-id', ok: true });
    } else if (collection.mode === 'series') {
      const result = await client.latest(ctx.metric); assert.ok(Array.isArray(result.data)); checks.push({ metric: ctx.metric, operation: 'latest', ok: true });
    }
  } catch (error) { checks.push({ metric: ctx.metric, operation: collection.byId ? 'by-id' : 'latest', ok: false, code: error.code ?? 'protocol', status: error.upstreamStatus }); }
  return page;
} };
const store = await createNodeCloudStore({ path: ':memory:', encryptionKey: randomBytes(32) });
const engine = createCloudEngine({ providers: [provider], store, maxResponseBytes: 4194304, maxRecordsPerPage: 10000, maxRequestsPerJob: 4,
  authorize({ target, principalId }) { if (target.ownerId !== 'sandbox-owner' || principalId !== undefined && principalId !== 'sandbox-owner') throw Error('denied'); },
  onEvent(event) { if (event.type === 'sync-failed') statuses.push(event); },
  fetch: live ? globalThis.fetch : async url => {
    const route = new URL(url).pathname.split('/')[4], collection = Object.values(ouraCollections).find(item => item.route === route);
    assert.ok(collection);
    const record = collection.mode === 'series' ? { timestamp: new Date(now).toISOString(), timestamp_unix: now, source: 'awake', bpm: 61, level: 72 } : { id: 'generated-example', day: new Date(now).toISOString().slice(0,10), score: null, future_field: { retained: true } };
    return new Response(JSON.stringify(new URL(url).pathname.split('/')[5] ? record : { data: [record], next_token: null }));
  }
});
try {
  const target = { id: 'generated-example', providerId: provider.id, ownerId: 'sandbox-owner', targetUserId: 'synthetic-participant', environment: 'sandbox' };
  await engine.link({ principalId: target.ownerId, target, credential: { kind: 'api-key', accessToken: 'public-synthetic', scopes: ['sandbox'] } });
  const results = [];
  for (const metric of Object.keys(ouraCollections)) {
    await engine.enqueue({ principalId: target.ownerId, accountId: target.id, metric });
    results.push(...await engine.runDue({ maxJobs: 1 }));
    // A diagnostic run attempts each collection once; durable automatic retries are tested separately.
    await engine.schedule({ principalId: target.ownerId, accountId: target.id, metric, everyMs: null });
  }
  const failed = results.filter(result => result.code !== 'ok');
  console.log(JSON.stringify({ mode: live ? 'Oura public generated sandbox; no real account' : 'local synthetic wire fixtures', collections: Object.keys(ouraCollections).length, checks, failed, statuses }, null, 2));
  if (failed.length || checks.some(check => !check.ok)) process.exitCode = 1;
} finally { await engine.stop(); await store.close(); }
