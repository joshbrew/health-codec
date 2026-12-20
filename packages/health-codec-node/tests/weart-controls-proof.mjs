import assert from 'node:assert/strict';
import { createHealthApi } from 'health-codec/api';
import { weartDevice } from 'health-codec-node/weart/device';
import { startWeartControlPeer } from './peer.mjs';
import { setTimeout as delay } from 'node:timers/promises';
const peer = await startWeartControlPeer(), api = createHealthApi({ glove: weartDevice({ ...peer.options, controls: { exclusiveEndpoint: true, output: { maxHoldMs: 500, force: { maxAbs: [1, 1, 1] } } } }) });
try {
  const h = await api.start('glove', {}), output = await h.command('output', { holdMs: 300, commands: [{ type: 'force', point: 'THUMB', force: [0.2, 0, 0] }] });
  assert.equal(output.status, 'ok');assert.equal(output.data.physicalConfirmation, 'not-reported');
  const stop = await h.command('stop', {});assert.equal(stop.status, 'ok');assert.equal(stop.data.cueId, output.data.cueId);
  assert.equal(h.api.controlState().outputOwned, false);
  await h.disconnect();assert.equal(h.api.lastCloseResult.workerExited, true);assert.equal(h.api.lastCloseResult.quarantine, null);
  for (let i = 0; i < 200 && !peer.writes.some(r => r.text === 'stopForce:LEFT:THUMB'); i++) await delay(5);
  assert.ok(peer.writes.some(r => r.text === 'force:0.2:0:0:LEFT:THUMB'));assert.ok(peer.writes.some(r => r.text === 'stopForce:LEFT:THUMB'));
  console.log(JSON.stringify({ controlledCommonWorkflow: true, guardedNativeOutput: true, explicitStopWritten: true, physicalConfirmation: 'not-reported', workerExited: true, simulator: true, physicalOutput: false }));
} finally { await api.close();await peer.close(); }
