import assert from 'node:assert/strict';
import { createHaptxRosHost, haptxRosPublisherId } from 'health-codec-node/haptx';
import { haptxRosDevice } from 'health-codec/local/haptx';
import { createHealthApi } from 'health-codec/api';
export const runtimeModule = new URL('./haptx-rcl-fixture.mjs', import.meta.url).href;
export const publisherId = haptxRosPublisherId([1, ...new Array(23).fill(0)]);
export const binding = { id: 'pose', type: 'HaptxState', topic: '/fixture/HaptxState', publisherId, frames: 'preserve' };
export async function runHaptxRosProof() {
  const host = createHaptxRosHost({ runtimeModule, nodeName: 'early', graphCheckIntervalMs: 100 });
  assert.equal(host.api.stats().opened, 0);
  const inspected = await host.api.inspectTopics([binding.topic]);
  assert.equal(inspected.cleanup.forced, false);
  assert.equal(inspected.topics[0].publisherId, publisherId);
  assert.equal(inspected.topics[0].native.fixtureGlobalArgs, false);
  const api = createHealthApi({ glove: haptxRosDevice({ host, sourceId: 'fixture-host', bindings: [binding] }) });
  try {
    const glove = await api.start('glove');
    const result = await glove.getActivity();
    assert.equal(result.status, 'ok');
    assert.equal(result.data.activity.message.fixtureExtra.intact, true);
    assert.equal(Object.is(result.data.activity.message.th.transform.translation.x, -0), true);
    assert.equal(result.raw.ros.sourceTimestamp, -1n);
    assert.deepEqual([...result.raw.ros.publisherGid], [1, ...new Array(23).fill(0)]);
    assert.equal(glove.api.connection().descriptor.backend, 'rclnodejs');
  } finally { await api.close(); }
  assert.equal(host.api.lastCloseResult.forced, false);
  assert.equal(host.api.lastCloseResult.processExited, true);
  assert.equal(host.api.stats().owned, false);
  return { commonDevice: true, separateNativeProcess: true, canonicalWire: true, actualGidFromCallback: true, ownedRaw: true, cleanReceiptAndExit: true, simulatedRclnodejsOnly: true, rosRuntimeExecuted: false, physicalDevice: false };
}
