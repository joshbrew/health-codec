import assert from 'node:assert/strict';
import { connectHealthServer, healthSocketTransport } from 'health-codec/api/remote';
import { startHealthDemoWorker } from 'health-codec-node/server';
import { ultraleapHapticsServerModule } from 'health-codec-node/ultraleap-haptics/server';

export function serverConfig(device, overrides = {}) {
  return {
    device,
    resourceId: 'lab-haptics',
    audience: [{ subject: 'owner', targetUserId: 'owner' }, { subject: 'viewer', targetUserId: 'owner' }],
    ...overrides,
  };
}

export async function runUltraleapServerProof(config, { sockets = false, writtenCount = 2 } = {}) {
  const host = await startHealthDemoWorker({
    ...ultraleapHapticsServerModule(config), deviceIds: ['device'], ownerId: 'owner', sockets,
  });
  let client;
  try {
    client = sockets
      ? await connectHealthServer(healthSocketTransport(host.url.replace('http:', 'ws:') + '/socket', { token: host.token }))
      : await connectHealthServer(host.url, { token: host.token });
    assert.equal(client.subject, 'owner');
    assert.equal(client.targetUserId, 'owner');
    const board = await client.start('device', { historyMode: 'consume', libraryPath: 'remote.dll', selection: {} });
    assert.equal(board.api, undefined);
    const profile = await board.getProfile();
    assert.equal(profile.status, 'ok');
    assert.equal(profile.data.profile.historyMode, 'peek');
    assert.equal(profile.data.profile.historyMaximum, 8192n);
    assert.deepEqual(profile.data.profile.identity.identifier, config.device.selection.identifier);
    assert.equal((await board.command('status')).data.observations, 0);
    const first = await board.getActivity();
    assert.equal(first.status, 'ok');
    assert.equal(first.raw.reading.method, 'ulh_device_get_control_point_history');
    assert.equal(first.raw.reading.writtenCount, writtenCount);
    assert.equal(first.raw.reading.raw.length, writtenCount * 36);
    assert.equal(first.data.activity.points, first.raw.reading.points);
    const point = first.data.activity.points[0];
    assert.equal(point.cp.x, 1);
    assert.ok(Object.is(point.cp.y, -0));
    assert.ok(Number.isNaN(point.cp.z));
    assert.equal(new DataView(point.raw.buffer, point.raw.byteOffset).getUint32(8, true), 0x7fc12345);
    assert.equal(point.time, 100.25);
    const stream = board.stream('activity');
    const second = (await stream.next()).value;
    assert.equal(second.status, 'ok');
    assert.equal(second.raw.reading.sequence, 2);
    assert.equal(second.data.activity.points[0].cp.x, 1);
    await stream.return();
    assert.equal((await board.command('status')).data.observations, 2);
    await assert.rejects(board.command('ulh_device_consume_control_point_history', {}), { code: 'forbidden' });
    await assert.rejects(board.command('ulh_device_hape_start', {}), { code: 'forbidden' });
    await board.disconnect();
    await client.close();
    assert.deepEqual(await host.close(), { forced: false });
    return {
      authenticatedWorker: true, sockets, writtenCount, pinnedPeek: true,
      rawHistoryPreserved: true, statusOnly: true, confirmedCleanup: true,
      compiledSyntheticSdk: true, vendorLibraryLoaded: false, physicalDeviceOpened: false,
    };
  } finally {
    await client?.close().catch(() => {});
    await host.close();
  }
}
