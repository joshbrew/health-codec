import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { connectWeartTcp } from 'health-codec-node/weart';
const peers = new Set(), queries = [];
const pro = { type: 'RAW_DATA_TD_PRO', ts: 1700000000000, data: { handSide: 'RIGHT', pinky: { accelerometer: { x: 0.5, y: -1, z: 2 } }, future: { extra: 'retained' } } };
const server = createServer(s => {
  peers.add(s); s.on('error', () => {}); s.on('close', () => peers.delete(s));
  s.on('data', b => {
    queries.push(b.toString());
    const bytes = Buffer.from(JSON.stringify(pro) + '~');
    s.write(bytes.subarray(0, 19)); s.end(bytes.subarray(19));
  });
});
await new Promise((r, j) => { server.on('error', j); server.listen(0, '127.0.0.1', r); });
let c;
try {
  c = await connectWeartTcp({ port: server.address().port, source: { targetUserId: 'u', connectionId: 'c', deviceId: 'endpoint' } });
  const receipt = await c.sendQuery({ type: 'DEVICES_GET_STATUS', ts: 10 });
  assert.equal(receipt.acknowledgement, 'local-tcp-write-only');
  const frames = [];
  for await (const b of c) frames.push(...b.frames);
  assert.equal(frames.length, 1);
  assert.equal(frames[0].message.data.pinky.accelerometer.x, 0.5);
  assert.equal(frames[0].rawText, JSON.stringify(pro));
  assert.deepEqual(frames[0].message.native, pro);
  assert.equal(c.stats().workerExited, true);
  assert.deepEqual(queries, ['{"type":"DEVICES_GET_STATUS","ts":10}~']);
  console.log(JSON.stringify({ workerTcpWorkflow: true, rawPreserved: true, statusQueryOnly: true, workerExited: true, optionalBackendsInstalled: false, simulator: true, physicalOutput: false }));
} finally {
  await c?.close(); for (const s of peers) s.destroy(); await new Promise(r => server.close(r));
}
