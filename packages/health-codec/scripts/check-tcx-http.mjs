import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { startHealthDemoWorker } from '../../health-codec-node/src/server.mjs';
import { connectHealthServer } from '../dist/api/remote.js';
import { encodeHealthWire } from '../dist/rpc/wire.js';
let host, client, route;
try {
  host = await startHealthDemoWorker({ moduleUrl: new URL('../../health-codec-node/tests/tcx-server-fixture.mjs', import.meta.url), ownerId: 'synthetic-owner', deviceIds: ['route'], resourceKeys: { route: 'pinned-route' }, allowedOrigins: [], sockets: false });
  assert.equal((await fetch(host.url, { method: 'POST', body: encodeHealthWire({ operation: 'list' }) })).status, 401);
  client = await connectHealthServer(host.url, { token: host.token });route = await client.start('route', {});const hr = await route.getHeartRate();assert.equal(hr.data.heartRate.heartRateBpm, 65);assert.equal(hr.raw.point.time, '2026-11-02T10:00:00+02:00');assert.match(hr.raw.rawXml, /u:Unknown/);
  let points = 0;for await (const r of route.stream('activity')) { assert.equal(r.status, 'ok');if (r.raw.kind === 'point') points++; }assert.equal(points, 3);
  await route.disconnect();route = undefined;await client.close();client = undefined;assert.equal((await host.stats()).pending, 0);assert.equal((await host.close()).forced, false);host = undefined;
  const proof = { authenticatedWorkerHttp: true, unauthorizedRejected: true, hostPinnedFile: true, finiteReplay: true, originalTimeText: true, rawExtensions: true, cleanClose: true, actualXiaomiCapture: false };
  if (process.argv[2]) await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + '\n');console.log(JSON.stringify(proof));
} finally { await route?.disconnect().catch(() => {});await client?.close().catch(() => {});await host?.close(); }
