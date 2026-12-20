import assert from 'node:assert/strict';
import { startHealthDemoWorker } from 'health-codec-node/server';
import { connectHealthServer } from 'health-codec/api/remote';
import { weartServerModule } from './node_modules/health-codec-node/examples/weart-server-devices.mjs';
import { startWeartControlPeer } from './peer.mjs';
import { setTimeout as delay } from 'node:timers/promises';
const p = await startWeartControlPeer(), { source, ...device } = p.options;
const host = await startHealthDemoWorker({ ...weartServerModule({ device: { ...device, controls: { exclusiveEndpoint: true, output: { maxHoldMs: 500, force: { maxAbs: [1, 1, 1] } } } }, commands: ['output', 'stop'] }), ownerId: 'isolated-user', deviceIds: ['glove'], allowedOrigins: [], sockets: false });
const client = await connectHealthServer(host.url, { token: host.token });
try {
  const glove = await client.start('glove', { port: 1, targetUserId: 'untrusted' });
  assert.equal(glove.api, undefined);
  const next = glove.getAccelerometer({ timeoutMs: 1000 });
  await p.send('{"type":"RAW_DATA","ts":123,"data":{"handSide":"LEFT","thumb":{"accelerometer":{"x":-0,"y":2,"z":3}},"extension":"keep"}}~');
  const reading = await next;assert.equal(reading.status, 'ok');assert.equal(Object.is(reading.data.accelerometer.points.thumb.x, -0), true);
  assert.equal(reading.raw.frame.message.data.extension, 'keep');assert.equal(reading.raw.source.targetUserId, 'isolated-user');assert.ok(reading.raw.frame.rawBytes instanceof Uint8Array);
  const output = await glove.command('output', { holdMs: 300, commands: [{ type: 'force', point: 'THUMB', force: [-0, 0.1, -0.2] }] });
  assert.equal(output.data.acknowledgement, 'local-tcp-write-only');assert.equal(Object.is(output.data.commands[0].force[0], -0), true);
  assert.equal((await glove.command('stop', {})).data.physicalConfirmation, 'not-reported');
  await assert.rejects(glove.command('sendControl', { type: 'exit' }), { code: 'forbidden' });
  await glove.disconnect();await client.close();assert.deepEqual(await host.close(), { forced: false });
  for (let i = 0; i < 200 && !p.writes.some(r => r.text === 'stopForce:LEFT:THUMB'); i++) await delay(5);
  assert.ok(p.writes.some(r => r.text === 'stopForce:LEFT:THUMB'));
  console.log(JSON.stringify({ workerHttpWorkflow: true, pinnedSetup: true, authenticatedSource: true, rawBytesAndSignedZero: true, allowlistedFiniteControl: true, nativeApiHostOnly: true, cleanupConfirmed: true, optionalWebSocketBackendLoaded: false, simulator: true, physicalOutput: false }));
} finally { await client.close().catch(() => {});await host.close();await p.close(); }
