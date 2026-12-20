import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { Worker } from 'node:worker_threads';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { connectWeartTcp } from '../src/weart.mjs';

const source = { targetUserId: 'test-user', connectionId: 'test-connection', deviceId: 'test-endpoint' };
const is = code => e => e?.code === code;
async function fixture(t, handle = () => {}) {
  const peers = new Set(), server = createServer(s => {
    peers.add(s); s.on('error', () => {}); s.on('close', () => peers.delete(s)); handle(s);
  });
  await new Promise((r, j) => { server.once('error', j); server.listen(0, '127.0.0.1', r); });
  t.after(async () => { for (const s of peers) s.destroy(); await new Promise(r => server.close(r)); });
  return { options: { host: '127.0.0.1', port: server.address().port, source, connectTimeoutMs: 2000, readTimeoutMs: 1000, closeTimeoutMs: 500 }, peers };
}
async function owner(t, options) { const c = await connectWeartTcp(options); t.after(() => c.close()); return c; }
test('worker preserves split UTF-8,unknown records,raw bytes and clean EOF without startup commands', async t => {
  let inbound = '';
  const raw = JSON.stringify({ type: 'FUTURE_VENDOR_EVENT', label: 'sensor 🧠', extra: { a: 4 } });
  const f = await fixture(t, s => { s.on('data', b => inbound += b); const b = Buffer.from(raw + '~StopFromClient~'); let at = 0; const timer = setInterval(() => { if (at >= b.length) { clearInterval(timer); s.end(); } else s.write(b.subarray(at, ++at)); }, 1); s.on('close', () => clearInterval(timer)); });
  const c = await owner(t, { ...f.options, readTimeoutMs: 5000 }), frames = [];
  for await (const batch of c) {
    assert.equal(batch.source.deviceId, source.deviceId);
    assert.ok(batch.receivedTimeMs > 0 && batch.receivedMonotonicMs >= 0);
    assert.ok(Object.isFrozen(batch) && Object.isFrozen(batch.frames));
    frames.push(...batch.frames);
  }
  assert.equal(frames.length, 2);
  assert.equal(frames[0].rawText, raw);
  assert.deepEqual(frames[0].rawBytes, new Uint8Array(Buffer.from(raw)));
  assert.equal(frames[0].message.known, false);
  assert.equal(frames[0].message.native.label, 'sensor 🧠');
  assert.equal(inbound, '');
  assert.equal(c.stats().workerExited, true);
  assert.ok(c.stats().workerThreadId > 0);
  assert.equal(c.stats().deliveredFrames, 2);
  assert.equal((await c.closedPromise).reason, 'eof');
  assert.equal((await c.closedPromise).forced, false);
  assert.equal(await c.read(), null);
});
test('status query receipt is only a write;native replies remain ordinary records', async t => {
  const writes = [];
  const f = await fixture(t, s => s.on('data', b => { writes.push(b.toString()); s.write('{"type":"MW_STATUS","ts":5,"data":{"status":"IDLE"}}~'); }));
  const c = await owner(t, f.options);
  const read = c.read(), receipt = await c.sendQuery({ type: 'MW_GET_STATUS', ts: 9 });
  assert.equal(receipt.acknowledgement, 'local-tcp-write-only');
  assert.equal(receipt.bytes, Buffer.byteLength('{"type":"MW_GET_STATUS","ts":9}~'));
  assert.equal((await read).frames[0].message.type, 'MW_STATUS');
  assert.deepEqual(writes, ['{"type":"MW_GET_STATUS","ts":9}~']);
  assert.equal((await c.close()).socketClosed, true);
});
test('all non-status command families reject before writing,owner remains usable', async t => {
  let bytes = 0;
  const f = await fixture(t, s => s.on('data', b => bytes += b.length)), c = await owner(t, f.options);
  for (const type of ['RAW_DATA_ON', 'RAW_DATA_OFF', 'StartFromClient', 'StopFromClient', 'StartCalibration', 'StopCalibration', 'temperature', 'force', 'texture', 'stopForce', 'exit', 'disconnect']) await assert.rejects(c.sendQuery({ type, ts: 1 }), is('input'));
  await delay(10);
  assert.equal(bytes, 0);
  assert.equal(c.closed, false);
  assert.equal('write' in c, false);
});
test('one pending read and one pending query,busy does not kill the owner', async t => {
  const f = await fixture(t), c = await owner(t, f.options), read = c.read();
  await assert.rejects(c.read(), is('busy'));
  const query = c.sendQuery({ type: 'WA_GET_STATUS', ts: 1 });
  await assert.rejects(c.sendQuery({ type: 'DEVICES_GET_STATUS', ts: 2 }), is('busy'));
  await query;
  assert.equal(c.stats().pendingReads, 1);
  const rejection = assert.rejects(read, is('closed'));
  const a = c.close(), b = c.close();
  assert.equal(a, b);
  await rejection;
  assert.deepEqual(await a, { reason: 'closed', forced: false, socketClosed: true, workerExited: true });
});
test('iterator break closes the worker and pending socket', async t => {
  const f = await fixture(t, s => s.write('Tracking:1:2:3:4:5:6:7:8~')), c = await owner(t, f.options);
  for await (const batch of c) { assert.equal(batch.frames.length, 1); break; }
  assert.equal(c.closed, true);
  assert.equal(c.stats().workerExited, true);
});
test('endpoint reservation lasts through cleanup and permits reconnect after exit', async t => {
  const f = await fixture(t), c = await owner(t, f.options);
  await assert.rejects(connectWeartTcp(f.options), is('busy'));
  await assert.rejects(connectWeartTcp({ ...f.options, host: '::ffff:127.0.0.1' }), is('busy'));
  const closing = c.close();
  await assert.rejects(connectWeartTcp(f.options), is('busy'));
  await closing;
  const next = await owner(t, f.options);
  assert.equal(next.closed, false);
});
test('already aborted startup never opens a peer', async t => {
  const f = await fixture(t), life = new AbortController(); life.abort();
  await assert.rejects(connectWeartTcp({ ...f.options, signal: life.signal }), is('aborted'));
  assert.equal(f.peers.size, 0);
});
test('abort interrupts pending read and waits for confirmed worker exit', async t => {
  const f = await fixture(t), life = new AbortController(), c = await owner(t, { ...f.options, signal: life.signal });
  const rejected = assert.rejects(c.read(), is('aborted'));
  life.abort(); await rejected;
  assert.equal((await c.closedPromise).reason, 'aborted');
  assert.equal(c.stats().workerExited, true);
});
for (const [name, payload, options, code] of [
  ['malformed known frame', 'force:NaN:0:0:LEFT:THUMB~', {}, 'format'],
  ['truncated EOF', 'Tracking:1:2', {}, 'truncated'],
  ['payload cap', 'x'.repeat(40) + '~', { maxFrameBytes: 8 }, 'capacity'],
  ['frame count cap', 'StopFromClient~StopFromClient~', { maxFramesPerRead: 1 }, 'capacity'],
  ['strict UTF-8', Buffer.from([0xc3, 0x28, 126]), {}, 'format'],
]) test(name + ' fails closed and releases ownership', async t => {
  const f = await fixture(t, s => s.end(payload)), c = await owner(t, { ...f.options, ...options });
  await assert.rejects(c.read(), is(code));
  const closed = await c.closedPromise;
  assert.equal(closed.reason, code);
  assert.equal(closed.workerExited, true);
});
test('worker enforces read deadline when the parent event loop is blocked', async t => {
  const f = await fixture(t), c = await owner(t, { ...f.options, readTimeoutMs: 60 });
  const read = assert.rejects(c.read(), is('deadline'));
  const end = performance.now() + 180;
  while (performance.now() < end) { /* intentional independent worker timer proof */ }
  await read;
  assert.equal((await c.closedPromise).reason, 'deadline');
  assert.equal(c.stats().workerExited, true);
});
test('partial frame trickle cannot extend worker frame deadline', async t => {
  const f = await fixture(t, s => { const timer = setInterval(() => s.write('a'), 10); s.on('close', () => clearInterval(timer)); });
  const c = await owner(t, { ...f.options, frameTimeoutMs: 65 });
  await assert.rejects(c.read(), is('deadline'));
  assert.equal((await c.closedPromise).reason, 'deadline');
});
test('paused consumer has bounded readable buffering without dropping records', async t => {
  const f = await fixture(t, s => s.write('StopFromClient~'.repeat(1000))), c = await owner(t, { ...f.options, maxBufferedBytes: 1024, maxChunkBytes: 512 });
  const closed = await c.closedPromise;
  assert.equal(closed.reason, 'capacity');
  assert.equal(c.stats().deliveredFrames, 0);
  assert.equal(closed.workerExited, true);
});
test('endpoint close before first read does not leave a hanging owner', async t => {
  const f = await fixture(t, s => s.end()), c = await owner(t, f.options);
  assert.equal(await c.read(), null);
  assert.equal((await c.closedPromise).reason, 'eof');
});
test('connection refusal rejects startup and releases reservation', async t => {
  const s = createServer(); await new Promise(r => s.listen(0, '127.0.0.1', r));
  const port = s.address().port; await new Promise(r => s.close(r));
  const options = { port, source, connectTimeoutMs: 1000, closeTimeoutMs: 500 };
  await assert.rejects(connectWeartTcp(options), is('transport'));
  await assert.rejects(connectWeartTcp(options), is('transport'));
});
test('strict host options reject getters,symbols,hidden keys,unknown fields and unsafe budgets before opening', async t => {
  const f = await fixture(t); let accessed = 0;
  const getter = { ...f.options }; Object.defineProperty(getter, 'readTimeoutMs', { enumerable: true, get() { accessed++; return 3; } });
  const hidden = { ...f.options }; Object.defineProperty(hidden, 'secret', { value: 1 });
  for (const options of [getter, hidden, { ...f.options, [Symbol('hidden')]: 1 }, { ...f.options, sdk: 'x' }, { ...f.options, host: 'localhost' }, { ...f.options, port: 0 }, { ...f.options, readTimeoutMs: 0 }, { ...f.options, maxFramesPerRead: 16385 }, { ...f.options, maxBufferedBytes: 1024, maxChunkBytes: 2048 }, { ...f.options, signal: {} }, { ...f.options, host: undefined }, { ...f.options, source: { ...source, hand: 'LEFT' } }, { ...f.options, source: { ...source, deviceId: '' } }]) await assert.rejects(connectWeartTcp(options), is('input'));
  assert.equal(accessed, 0); assert.equal(f.peers.size, 0);
});
test('query snapshots reject getters and symbol/undefined fields without execution', async t => {
  const f = await fixture(t), c = await owner(t, f.options); let accessed = 0;
  const query = { ts: 3 }; Object.defineProperty(query, 'type', { enumerable: true, get() { accessed++; return 'MW_GET_STATUS'; } });
  for (const q of [query, { type: 'MW_GET_STATUS', ts: 1, [Symbol()]: 4 }, { type: 'MW_GET_STATUS', ts: undefined }, { type: 'MW_GET_STATUS', ts: 1.5 }]) await assert.rejects(c.sendQuery(q), is('input'));
  assert.equal(accessed, 0); assert.equal(c.closed, false);
});
test('worker boundary independently refuses output and global controls', async t => {
  let writes = 0;
  const f = await fixture(t, s => s.on('data', b => writes += b.length)),
    worker = new Worker(new URL('../src/integrations/weart/worker.mjs', import.meta.url), { workerData: { connection: f.options, lifetime: new SharedArrayBuffer(4) } });
  t.after(() => worker.terminate());
  const [ready] = await once(worker, 'message');
  assert.equal(ready.type, 'ready');
  const done = once(worker, 'exit'), message = once(worker, 'message');
  worker.postMessage({ method: 'query', id: 1, query: { type: 'RAW_DATA_ON', ts: 2 } });
  const [terminal] = await message; await done;
  assert.equal(terminal.code, 'input');
  assert.equal(terminal.socketClosed, true);
  assert.equal(writes, 0);
});
test('all status queries serialize without timestamp correlation or automatic polling', async t => {
  const received = [];
  const f = await fixture(t, s => s.on('data', b => received.push(b.toString()))), c = await owner(t, f.options);
  for (const type of ['MW_GET_STATUS', 'WA_GET_STATUS', 'DEVICES_GET_STATUS']) {
    const r = await c.sendQuery({ type, ts: 123 });
    assert.equal(r.type, type);
  }
  await c.close();
  assert.equal(received.join(''), ['MW_GET_STATUS', 'WA_GET_STATUS', 'DEVICES_GET_STATUS'].map(type => JSON.stringify({ type, ts: 123 }) + '~').join(''));
  assert.equal(c.stats().decoder.queryWrites, 3);
});
test('consecutive batches retain independently owned bytes after transfer and consumer mutation', async t => {
  let peer;
  const f = await fixture(t, s => { peer = s; s.write('StopFromClient~'); }), c = await owner(t, f.options);
  const first = await c.read();
  first.frames[0].rawBytes.fill(0);
  peer.write('Tracking:255:254:253:252:251:250:249:248~');
  const next = await c.read();
  assert.equal(next.sequence, 2);
  assert.equal(next.frames[0].message.data.RIGHT.index, 254);
  assert.equal(next.frames[0].rawText, 'Tracking:255:254:253:252:251:250:249:248');
  assert.equal(next.frames[0].rawBytes[0], 84);
  assert.equal(c.stats().deliveredFrames, 2);
});
