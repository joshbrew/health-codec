import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { decodeHealthWire } from 'health-codec/rpc/wire';
import { createHealthService } from 'health-codec-node/server';
import { ultraleapHapticsServerModule } from 'health-codec-node/ultraleap-haptics/server';
import { options } from './ultraleap-haptics-test-runtime.mjs';
import { runUltraleapServerProof, serverConfig } from './ultraleap-haptics-server-proof.mjs';

const grant = ({ token }) => ({ subject: token, targetUserId: 'owner', deviceIds: ['device'] });
const start = { operation: 'start', deviceId: 'device' };
const disconnect = { operation: 'disconnect', deviceId: 'device' };
const read = { operation: 'read', deviceId: 'device', metric: 'activity' };
const list = { operation: 'list' };

async function request(service, command, id, token = 'owner') {
  const result = await service.request({ token, transport: 'test' }, id, command);
  return { id: result.sessionId, reply: decodeHealthWire(result.bytes) };
}

async function waitForQuarantine(service) {
  for (let i = 0; i < 300; i++) {
    if (service.stats().quarantinedResources === 1) return;
    await delay(10);
  }
  assert.fail('Expected retained resource quarantine');
}

test('registry snapshots bytes and rejects destructive history, callbacks and conflicting resource metadata', async () => {
  const input = serverConfig(options());
  const registry = ultraleapHapticsServerModule(input);
  input.device.selection.identifier[0] = 0;
  input.audience[0].subject = 'changed';
  const pinned = decodeHealthWire(registry.moduleUrl.searchParams.get('config'));
  assert.equal(pinned.device.selection.identifier[0], 85);
  assert.equal(pinned.audience[0].subject, 'owner');
  for (const patch of [{ historyMode: 'consume' }, { onObservation() {} }, { signal: new AbortController().signal }]) {
    assert.throws(() => ultraleapHapticsServerModule(serverConfig(options('normal', patch))), TypeError);
  }
  assert.throws(() => createHealthService({ ...registry, authorize: grant, resourceKeys: { device: 'wrong' } }), TypeError);
  const missingMetadata = new URL(registry.moduleUrl);
  missingMetadata.searchParams.delete('health-codec-resources');
  const service = createHealthService({ ...registry, moduleUrl: missingMetadata, authorize: grant });
  try {
    assert.equal((await request(service, list)).reply.error.code, 'source');
  } finally { await service.close(); }
});

test('HTTP transfers the maximum 4096-point batch through the real worker and preserves its native values', () =>
  runUltraleapServerProof(serverConfig(options('full-capacity', { historyCapacity: 4096 })), { writtenCount: 4096 }));

test('socket transport runs the same authenticated monitoring route', () =>
  runUltraleapServerProof(serverConfig(options()), { sockets: true }));

test('exact audience filters wrong targets before setup and omitted aliases still reserve the resource', async () => {
  const { resourceKeys, ...registry } = ultraleapHapticsServerModule(serverConfig(options()));
  const service = createHealthService({
    ...registry,
    authorize: (auth) => auth.token === 'wrong-target'
      ? { ...grant(auth), subject: 'owner', targetUserId: 'someone-else' }
      : grant(auth),
  });
  try {
    const rejected = await request(service, list, undefined, 'wrong-target');
    assert.deepEqual(rejected.reply.value.devices, []);
    assert.equal((await request(service, start, rejected.id, 'wrong-target')).reply.error.code, 'forbidden');
    const { id } = await request(service, list);
    const viewer = await request(service, list, undefined, 'viewer');
    assert.equal((await request(service, start, id)).reply.value.status, 'ready');
    await assert.rejects(request(service, start, viewer.id, 'viewer'), { code: 'busy' });
    assert.equal((await request(service, disconnect, id)).reply.ok, true);
    assert.equal((await request(service, start, viewer.id, 'viewer')).reply.value.status, 'ready');
  } finally { assert.deepEqual(await service.close(), { forced: false }); }
});

test('grant revocation at egress blocks a completed native read and closes the owner', async () => {
  const device = options('revoked-egress');
  let remainingChecks = Infinity;
  const service = createHealthService({
    ...ultraleapHapticsServerModule(serverConfig(device)),
    authorize: (auth) => remainingChecks-- > 0 ? grant(auth) : null,
  });
  try {
    const { id } = await request(service, list);
    assert.equal((await request(service, start, id)).reply.value.status, 'ready');
    remainingChecks = 1;
    await assert.rejects(request(service, read, id), { code: 'unauthorized' });
    assert.match(readFileSync(device.libraryPath + '.log', 'utf8'), /peek/);
  } finally { assert.deepEqual(await service.close(), { forced: false }); }
});

test('a missing interpreter permits confirmed cleanup without quarantine', async () => {
  const service = createHealthService({
    ...ultraleapHapticsServerModule(serverConfig(options('normal', { pythonExecutable: resolve('missing-python.exe') }))),
    authorize: grant,
  });
  try {
    const { id } = await request(service, list);
    assert.equal((await request(service, start, id)).reply.value.status, 'source-error');
    assert.equal((await request(service, disconnect, id)).reply.ok, true);
    assert.equal(service.stats().quarantinedResources, 0);
  } finally { assert.deepEqual(await service.close(), { forced: false }); }
});

for (const mode of ['init-hang', 'close-error', 'exit-error', 'starts-emitting']) {
  test(mode + ': uncertain cleanup retains the reservation after the owner exits', async () => {
    const device = options(mode, { timeoutMs: 700, closeTimeoutMs: 100 });
    const service = createHealthService({ ...ultraleapHapticsServerModule(serverConfig(device)), authorize: grant });
    try {
      const { id } = await request(service, list);
      if (mode === 'init-hang') {
        await assert.rejects(request(service, start, id), { code: 'source' });
      } else {
        assert.equal((await request(service, start, id)).reply.value.status, 'ready');
        if (mode === 'starts-emitting') {
          assert.equal((await request(service, read, id)).reply.value.status, 'source-error');
        }
        await assert.rejects(request(service, disconnect, id), { code: 'source' });
      }
      await waitForQuarantine(service);
      const viewer = await request(service, list, undefined, 'viewer');
      await assert.rejects(request(service, start, viewer.id, 'viewer'), { code: 'busy' });
    } finally { assert.deepEqual(await service.close(), { forced: true }); }
  });
}
