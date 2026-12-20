import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { createHealthService, startHealthDemoWorker } from 'health-codec-node/server';
import { connectHealthServer, healthSocketTransport } from 'health-codec/api/remote';
import { decodeHealthWire } from 'health-codec/rpc/wire';
import { connectWeartDevice, weartEndpointState, recoverWeartEndpoint } from 'health-codec-node/weart/session';
import { closeOwnedNativeSessions } from '../src/native/lifecycle.mjs';
import { weartServerModule } from '../examples/weart-server-devices.mjs';
import { startWeartControlPeer } from './weart-control-peer.mjs';
import { selected, pro, json } from './weart-device-fixture.mjs';
const policy = { exclusiveEndpoint: true, output: { maxHoldMs: 1000, force: { maxAbs: [1, 1, 1] } } };
const force = { holdMs: 900, commands: [{ type: 'force', point: 'THUMB', force: [-0, 0.1, -0.2] }] };
const grant = { subject: 'owner', targetUserId: 'participant', deviceIds: ['glove'] }, auth = { token: 'owner', transport: 'test' };
const config = (p, extra = {}) => { const { source, ...device } = p.options;return { device, ...extra }; };
async function until(fn) { for (let i = 0; i < 500; i++) { if (fn()) return;await delay(5); }assert.fail('Expected state change'); }
async function request(s, id, command, a = auth) {
  if (!id && command.operation !== 'list') id = (await request(s, undefined, { operation: 'list' }, a)).id;
  const r = await s.request(a, id, command), wire = decodeHealthWire(r.bytes);assert.equal(wire.ok, true);return { id: r.sessionId, value: wire.value };
}
const make = (p, extra = {}, authorize = () => grant) => createHealthService({ ...weartServerModule(config(p, extra)), authorize, cleanupTimeoutMs: 1500 });

test('host configuration is inert,pinned to an entire canonical endpoint and rejects source/command overrides', async t => {
  const p = await startWeartControlPeer();t.after(() => p.close());
  const host = config(p), a = weartServerModule(host);host.device.port = 1;
  assert.equal(JSON.parse(a.moduleUrl.searchParams.get('config')).device.port, p.port);
  assert.equal(a.resourceKeys.glove, `weart:127.0.0.1/${p.port}`);assert.equal(p.writes.length, 0);
  assert.throws(() => weartServerModule({ device: p.options }));
  assert.throws(() => weartServerModule(config(p, { commands: ['currentNative'] })));
});

for (const model of [selected, pro]) test(`HTTP ${model.model} keeps raw bytes,signed zero,native fields and authenticated attribution`, async () => {
  const p = await startWeartControlPeer({ inventory: [model] }), host = await startHealthDemoWorker({ ...weartServerModule(config(p)), ownerId: 'owner', deviceIds: ['glove'], allowedOrigins: [], sockets: false }), client = await connectHealthServer(host.url, { token: host.token });
  try {
    const d = await client.start('glove', { port: 1, source: { targetUserId: 'attacker' }, controls: policy });
    assert.equal(d.api, undefined);await assert.rejects(d.command('output', force), { code: 'forbidden' });
    const read = d.getAccelerometer({ timeoutMs: 1000 });
    const type = model.model === 'g1' ? 'RAW_DATA' : 'RAW_DATA_TD_PRO', text = `{"type":"${type}","ts":77,"data":{"handSide":"${model.handSide}","thumb":{"accelerometer":{"x":-0,"y":2,"z":3}},"extension":"retained"}}~`;
    await p.send(text);const r = await read;assert.equal(r.status, 'ok');
    assert.equal(Object.is(r.data.accelerometer.points.thumb.x, -0), true);assert.equal(r.raw.frame.message.data.extension, 'retained');
    assert.equal(r.raw.frame.rawText, text.slice(0, -1));assert.ok(r.raw.frame.rawBytes instanceof Uint8Array);
    assert.equal(r.raw.source.targetUserId, 'owner');assert.equal(r.raw.source.deviceId, 'glove');assert.ok(r.raw.source.connectionId);
    await d.disconnect();await client.close();assert.deepEqual(await host.close(), { forced: false });
  } finally { await client.close().catch(() => {});await host.close();await p.close(); }
});

test('server allowlist cannot manufacture a host control grant', async () => {
  const p = await startWeartControlPeer(), s = make(p, { commands: ['output', 'stop'] });
  try {
    const a = await request(s, undefined, { operation: 'start', deviceId: 'glove' }), result = (await request(s, a.id, { operation: 'command', deviceId: 'glove', command: 'output', request: force })).value;
    assert.equal(result.status, 'source-error');assert.equal(result.code, 'unsupported');assert.equal(p.writes.some(r => r.text.startsWith('force:')), false);
  }
  finally { try { assert.deepEqual(await s.close(), { forced: false }); } finally { await p.close(); } }
});

test('framework-neutral RPC preserves complete vector receipts and clean disconnect releases a shared endpoint', async () => {
  const p = await startWeartControlPeer(), s = make(p, { device: { ...config(p).device, controls: policy }, commands: ['output', 'stop'] });
  try {
    const a = await request(s, undefined, { operation: 'start', deviceId: 'glove' }), b = await request(s, undefined, { operation: 'list' });
    await assert.rejects(s.request(auth, b.id, { operation: 'start', deviceId: 'glove' }), { code: 'busy' });
    const result = (await request(s, a.id, { operation: 'command', deviceId: 'glove', command: 'output', request: force })).value;
    assert.equal(result.status, 'ok');assert.equal(result.data.physicalConfirmation, 'not-reported');assert.equal(Object.is(result.data.commands[0].force[0], -0), true);
    await request(s, a.id, { operation: 'disconnect', deviceId: 'glove' });
    await until(() => p.writes.some(r => r.text === 'stopForce:LEFT:THUMB'));
    assert.equal((await request(s, b.id, { operation: 'start', deviceId: 'glove' })).value.status, 'ready');
    assert.equal(s.stats().quarantinedResources, 0);
  } finally { try { assert.deepEqual(await s.close(), { forced: false }); } finally { await p.close(); } }
});

test('uncertain actuator cleanup survives acquisition-worker destruction in the shared resource broker', async () => {
  const p = await startWeartControlPeer({ resetOnOutput: true }), s = make(p, { device: { ...config(p).device, controls: policy }, commands: ['output'] });
  try {
    const a = await request(s, undefined, { operation: 'start', deviceId: 'glove' }), b = await request(s, undefined, { operation: 'list' });
    await request(s, a.id, { operation: 'command', deviceId: 'glove', command: 'output', request: force }).catch(() => {});
    await delay(100);
    await assert.rejects(s.request(auth, a.id, { operation: 'disconnect', deviceId: 'glove' }), { code: 'source' });
    await until(() => s.stats().quarantinedResources === 1);
    await assert.rejects(s.request(auth, b.id, { operation: 'start', deviceId: 'glove' }), { code: 'busy' });
  } finally { try { assert.deepEqual(await s.close(), { forced: true }); } finally { await p.close(); } }
});

test('controlled close retains generic native cleanup uncertainty until matching host recovery', async () => {
  const p = await startWeartControlPeer({ resetOnOutput: true });let c;
  try {
    c = await connectWeartDevice({ ...p.options, controls: policy });await c.output(force).catch(() => {});await until(() => c.closed);
    const receipt = await c.close();assert.equal(receipt.forced, true);assert.equal(receipt.transportForced, false);
    assert.equal(receipt.workerExited, true);await assert.rejects(closeOwnedNativeSessions(), /Native cleanup unconfirmed/);
    const incident = weartEndpointState({ port: p.port }).quarantine;
    recoverWeartEndpoint({ port: p.port, quarantineId: incident.id, externalResetConfirmed: true });
    await closeOwnedNativeSessions();
  } finally { await c?.close();await p.close(); }
});

test('sessions bind subject and target user and reauthorization revocation closes the owner', async () => {
  let enabled = true;const p = await startWeartControlPeer(), s = make(p, {}, a => enabled ? { ...grant, subject: a.token } : null);
  try {
    const a = await request(s, undefined, { operation: 'start', deviceId: 'glove' });
    await assert.rejects(s.request({ ...auth, token: 'other' }, a.id, { operation: 'state', deviceId: 'glove' }), { code: 'forbidden' });
    enabled = false;await assert.rejects(s.request(auth, a.id, { operation: 'state', deviceId: 'glove' }), { code: 'unauthorized' });
  } finally { try { assert.deepEqual(await s.close(), { forced: false }); } finally { await p.close(); } }
});

test('permission revocation during a native read prevents response egress', async () => {
  let allowed = true;const p = await startWeartControlPeer(), s = make(p, {}, () => allowed ? grant : null);
  try {
    const a = await request(s, undefined, { operation: 'start', deviceId: 'glove' });
    const pending = s.request(auth, a.id, { operation: 'read', deviceId: 'glove', metric: 'accelerometer', request: { timeoutMs: 1000 } }), rejected = assert.rejects(pending, { code: 'unauthorized' });
    await delay(30);allowed = false;await p.send(json('RAW_DATA', { handSide: 'LEFT', thumb: { accelerometer: { x: 1, y: 2, z: 3 } } }));await rejected;
  } finally { try { assert.deepEqual(await s.close(), { forced: false }); } finally { await p.close(); } }
});

test('optional WebSocket path uses the same pinned device and raw stream handles', async () => {
  const p = await startWeartControlPeer(), host = await startHealthDemoWorker({ ...weartServerModule(config(p)), ownerId: 'owner', deviceIds: ['glove'], allowedOrigins: [], sockets: true });let client;
  try {
    client = await connectHealthServer(healthSocketTransport(host.url.replace('http:', 'ws:') + '/socket', { token: host.token }));
    const d = await client.start('glove', {}), iterator = d.stream('activity')[Symbol.asyncIterator](), pending = iterator.next();
    await delay(30);await p.send('Tracking:255:254:253:252:251:250:249:248~');
    const reading = (await pending).value;assert.equal(reading.status, 'ok');assert.equal(reading.data.activity.thumb, 251);assert.equal(reading.raw.frame.message.data.RIGHT.index, 254);
    await iterator.return();await client.close();assert.deepEqual(await host.close(), { forced: false });
  } finally { await client?.close().catch(() => {});await host.close();await p.close(); }
});

test('failed selected bootstrap retains a clean close receipt without granting writes', async () => {
  const p = await startWeartControlPeer({ inventory: [{ ...selected, macAddress: 'UNEXPECTED' }] });
  try {
    await assert.rejects(connectWeartDevice({ ...p.options, ...selected, controls: policy }), error => {
      assert.equal(error.code, 'identity');assert.equal(error.closeResult.workerExited, true);assert.equal(error.closeResult.forced, false);assert.equal(Object.keys(error).includes('closeResult'), false);return true;
    });
    await closeOwnedNativeSessions();assert.equal(p.writes.some(r => r.text.startsWith('force:')), false);
  } finally { await p.close(); }
});

test('native registry closes an initializing controlled owner before a common handle exists', async () => {
  const p = await startWeartControlPeer({ reports: false });
  try {
    const opening = connectWeartDevice({ ...p.options, controls: policy, discoveryTimeoutMs: 2000 }), rejected = assert.rejects(opening, error => {
      assert.equal(error.closeResult.workerExited, true);assert.equal(error.closeResult.forced, false);return true;
    });
    await until(() => p.writes.length >= 2);await closeOwnedNativeSessions();await rejected;await closeOwnedNativeSessions();
  } finally { await p.close(); }
});
