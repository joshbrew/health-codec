import assert from 'node:assert/strict';
import { haptxRosServerModule } from 'health-codec-node/haptx/server';
import { startHealthDemoWorker } from 'health-codec-node/server';
import { connectHealthServer } from 'health-codec/api/remote';
import { binding, runtimeModule } from './haptx-ros-proof.mjs';
export const serverConfig = (nodeName = 'steady') => ({ host: { runtimeModule, nodeName, domainId: 4, closeTimeoutMs: 500, startupTimeoutMs: 5000, graphCheckIntervalMs: 100 }, sourceId: 'trusted-host', bindings: [binding] });
export async function runHaptxRosServerProof() {
  const server = await startHealthDemoWorker({ ...haptxRosServerModule(serverConfig()), deviceIds: ['glove'], ownerId: 'configured-owner', sockets: false });
  let client;
  try {
    client = await connectHealthServer(server.url, { token: server.token, timeoutMs: 10000 });
    assert.equal(client.targetUserId, 'configured-owner');
    const glove = await client.start('glove', { host: { runtimeModule: 'file:///FORBIDDEN_MODULE.mjs', domainId: 8 }, bindings: [], sourceId: 'intruder' });
    assert.equal('api' in glove, false);
    assert.deepEqual((await glove.capabilities()).commands, []);
    const result = await glove.getActivity();
    assert.equal(result.status, 'ok');
    assert.equal(result.raw.sourceId, 'trusted-host');
    assert.equal(result.raw.ros.sourceTimestamp, -1n);
    assert.equal(result.raw === result.data.activity, true);
    assert.equal(Object.is(result.data.activity.message.th.transform.translation.x, -0), true);
    const stream = glove.stream('events');
    const next = await stream.next();
    assert.equal(next.value.status, 'ok');
    assert.equal(next.value.raw.sequence, 2);
    await stream.return();
    const profile = await glove.getProfile();
    assert.equal(profile.data.profile.backend, 'rclnodejs');
    assert.equal(profile.data.profile.bindings[0].topic, binding.topic);
    await client.close(); client = undefined;
    assert.equal((await server.close()).forced, false);
    return { authenticatedHttp: true, actualHttpAndSessionWorkers: true, actualNativeChild: true, remoteRetargetingDenied: true, nativeApiLocalOnly: true, middlewareAndRawRetained: true, eventStream: true, confirmedCleanup: true, simulatedRclnodejsOnly: true, rosRuntimeExecuted: false, physicalDevice: false };
  } finally { await client?.close().catch(() => {}); await server.close(); }
}
