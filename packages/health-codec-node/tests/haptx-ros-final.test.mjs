import assert from 'node:assert/strict';
import test from 'node:test';
import { fork } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { haptxRosServerModule } from 'health-codec-node/haptx/server';
import { createHealthService } from 'health-codec-node/server';
import { decodeHealthWire } from 'health-codec/rpc/wire';
import { serverConfig, runHaptxRosServerProof } from './haptx-ros-server-proof.mjs';
const auth = token => ({ token, transport: 'test' });
const grant = token => ({ subject: token, targetUserId: token + '-owner', deviceIds: ['glove'] });
const service = (config, authorize = a => a.token ? grant(a.token) : null) => createHealthService({ ...haptxRosServerModule(config), authorize });
async function send(s, id, command, token = 'a') {
  const result = await s.request(auth(token), id, command);
  return { id: result.sessionId, ...decodeHealthWire(result.bytes) };
}
async function until(check, timeout = 3000) {
  const expires = performance.now() + timeout;
  while (!await check()) { if (performance.now() >= expires) throw Error('Condition deadline'); await delay(10); }
}
test('actual HTTP/session workers,native child,raw data and generic typed remote workflow', runHaptxRosServerProof);
test('server factory snapshots host settings and rejects getters,unknown options and unsafe cleanup budgets', () => {
  const config = serverConfig();
  const selected = haptxRosServerModule(config);
  config.host.domainId = 8; config.bindings = [];
  assert.equal(selected.resourceKeys.glove, 'haptx:ros2:domain:4');
  let called = 0;
  assert.throws(() => haptxRosServerModule({ get host() { called++; return {}; } }));
  assert.equal(called, 0);
  for (const change of [{ host: {} }, { commands: ['output'] }, { device: { host: {} } }, { host: { ...serverConfig().host, closeTimeoutMs: 29000 } }, { device: { closeTimeoutMs: 500 } }]) assert.throws(() => haptxRosServerModule({ ...serverConfig(), ...change }));
  const invalid = serverConfig(); invalid.bindings = [{ ...invalid.bindings[0], publisherId: 'unverified-label' }];
  assert.throws(() => haptxRosServerModule(invalid), { code: 'identity' });
});
test('overlapping topics and alternate source labels use the same domain resource key', () => {
  const first = haptxRosServerModule(serverConfig()), c = serverConfig();
  c.sourceId = 'alternate-label'; c.bindings = [{ ...c.bindings[0], id: 'alternate' }];
  assert.deepEqual(haptxRosServerModule(c).resourceKeys, first.resourceKeys);
});
test('ownership excludes other subjects until checked disconnect;list never starts ROS', async () => {
  const s = service(serverConfig('early'));
  try {
    const a = await send(s, undefined, { operation: 'list' });
    const b = await send(s, undefined, { operation: 'list' }, 'b');
    assert.equal((await send(s, a.id, { operation: 'state', deviceId: 'glove' })).value, 'setup-required');
    assert.equal((await send(s, a.id, { operation: 'start', deviceId: 'glove' })).value.status, 'ready');
    await assert.rejects(s.request(auth('b'), b.id, { operation: 'start', deviceId: 'glove' }), { code: 'busy' });
    await assert.rejects(s.request(auth('b'), a.id, { operation: 'state', deviceId: 'glove' }), { code: 'forbidden' });
    assert.equal((await send(s, a.id, { operation: 'disconnect', deviceId: 'glove' })).ok, true);
    assert.equal((await send(s, b.id, { operation: 'start', deviceId: 'glove' }, 'b')).value.status, 'ready');
  } finally { assert.equal((await s.close()).forced, false); }
});
test('forced native cleanup quarantines the domain across replacement sessions', async () => {
  const s = service(serverConfig('bad_close'));
  try {
    const a = await send(s, undefined, { operation: 'list' });
    await send(s, a.id, { operation: 'start', deviceId: 'glove' });
    await s.request(auth('a'), a.id, { operation: 'disconnect', deviceId: 'glove' }).catch(() => {});
    await until(() => s.stats().quarantinedResources === 1);
    const b = await send(s, undefined, { operation: 'list' }, 'b');
    await assert.rejects(s.request(auth('b'), b.id, { operation: 'start', deviceId: 'glove' }), { code: 'busy' });
  } finally { assert.equal((await s.close()).forced, true); }
});
test('authorization revocation during a native read prevents data egress', async () => {
  let allowed = true;
  const s = service(serverConfig('delayed'), () => allowed ? grant('a') : null);
  try {
    const a = await send(s, undefined, { operation: 'list' });
    await send(s, a.id, { operation: 'start', deviceId: 'glove' });
    const read = s.request(auth('a'), a.id, { operation: 'read', metric: 'activity', deviceId: 'glove' });
    await delay(30); allowed = false;
    await assert.rejects(read, { code: 'unauthorized' });
  } finally { assert.equal((await s.close()).forced, false); }
});
test('remote commands and missing authentication are denied without changing host configuration', async () => {
  const s = service(serverConfig());
  try {
    await assert.rejects(s.request(auth(), undefined, { operation: 'list' }), { code: 'unauthorized' });
    const a = await send(s, undefined, { operation: 'list' });
    const result = await send(s, a.id, { operation: 'command', deviceId: 'glove', command: 'publish', request: { topic: '/anything' } });
    assert.deepEqual(result.error, { code: 'forbidden' });
  } finally { assert.equal((await s.close()).forced, false); }
});
test('lost application process cannot leave an asynchronous native shutdown running forever', async () => {
  const owner = fork(new URL('./haptx-ros-parent-fixture.mjs', import.meta.url), [], { execArgv: [], windowsHide: true, stdio: ['ignore', 'ignore', 'ignore', 'ipc'] });
  let nativePid, nativeExited = false;
  try {
    nativePid = await new Promise((resolve, reject) => { owner.once('message', value => resolve(value.nativePid)); owner.once('error', reject); owner.once('exit', code => { if (code) reject(Error('Fixture owner exit')); }); });
    assert.ok(Number.isSafeInteger(nativePid) && nativePid !== process.pid);
    await until(() => { try { process.kill(nativePid, 0); return false; } catch { return true; } });
    nativeExited = true;
  } finally {
    owner.kill();
    if (nativePid && !nativeExited) { try { process.kill(nativePid, 'SIGKILL'); } catch {} }
  }
});
