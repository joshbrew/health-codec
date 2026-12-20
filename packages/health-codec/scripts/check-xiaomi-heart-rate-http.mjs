import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { startHealthDemoWorker } from '../../health-codec-node/src/server.mjs';
import { connectHealthServer } from '../dist/api/remote.js';
import { encodeHealthWire } from '../dist/rpc/wire.js';
let host, client, device;
try {
  host = await startHealthDemoWorker({ moduleUrl: new URL('../../health-codec-node/tests/xiaomi-heart-rate-server-fixture.mjs', import.meta.url), ownerId: 'synthetic-owner', deviceIds: ['band'], resourceKeys: { band: 'pinned-band' }, allowedOrigins: [], sockets: false });
  assert.equal((await fetch(host.url, { method: 'POST', body: encodeHealthWire({ operation: 'list' }) })).status, 401);
  client = await connectHealthServer(host.url, { token: host.token });device = await client.start('band', {});const r = await device.getHeartRate();assert.equal(r.status, 'ok');assert.equal(r.raw.hr, 72);assert.equal(r.raw.rrIntervalsMs[0], 1000);assert.equal(r.raw.source.targetUserId, 'synthetic-owner');assert.equal(r.raw.timestamp, 1234);
  await device.disconnect();device = undefined;await client.close();client = undefined;assert.equal((await host.stats()).pending, 0);assert.equal((await host.close()).forced, false);host = undefined;
  const proof = { authenticatedWorkerHttp: true, unauthorizedRejected: true, hostPinnedDevice: true, canonicalNativeFields: true, cleanClose: true, syntheticStandardService: true, physicalXiaomi: false };
  if (process.argv[2]) await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + '\n');console.log(JSON.stringify(proof));
} finally { await device?.disconnect().catch(() => {});await client?.close().catch(() => {});await host?.close(); }
