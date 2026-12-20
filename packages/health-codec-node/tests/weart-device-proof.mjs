import assert from 'node:assert/strict';
import { createHealthApi } from 'health-codec/api';
import { weartDevice } from 'health-codec-node/weart/device';
import { startWeartPeer, json } from './fixture.mjs';
const peer = await startWeartPeer(), api = createHealthApi({ glove: weartDevice(peer.options) });
try {
  const glove = await api.start('glove', {}), activity = glove.getActivity();
  peer.send('Tracking:255:254:253:252:251:250:249:248~');
  const r = await activity;assert.equal(r.status, 'ok');assert.equal(r.data.activity.index, 250);
  assert.equal(r.raw.frame.message.data.RIGHT.index, 254);
  const acceleration = glove.getAccelerometer();
  peer.send(json('RAW_DATA', { handSide: 'LEFT', thumb: { accelerometer: { x: 1, y: 2, z: 3 }, timeOfFlight: { distance: 40 } } }));
  assert.equal((await acceleration).data.accelerometer.points.thumb.z, 3);
  const native = await glove.api.currentNative('RAW_DATA');
  assert.equal(native.frame.message.data.thumb.timeOfFlight.distance, 40);
  assert.equal(glove.api.connection().selected.macAddress, peer.options.macAddress);
  await glove.disconnect();
  assert.equal(glove.api.lastCloseResult.workerExited, true);
  console.log(JSON.stringify({ selectedCommonWorkflow: true, exactInventory: true, rawPreserved: true, canonicalApi: true, workerExited: true, optionalBackendsInstalled: false, simulator: true, controlPermissionGranted: false, physicalOutput: false }));
} finally { await api.close();await peer.close(); }
