import { parentPort, workerData, threadId } from 'node:worker_threads';
import { Socket } from 'node:net';
import { performance } from 'node:perf_hooks';
import { WeartDecoder, encodeWeartCommand } from 'health-codec/local/weart';
import { snapshotWeartTcp, snapshotQuery, fields, failure } from './options.mjs';
import { WeartInventoryGuard } from './selection.mjs';
import { WeartControlOwner } from './control-owner.mjs';

const setup = fields(workerData, ['connection', 'selection', 'controls', 'lifetime']),
  o = snapshotWeartTcp(setup.connection),
  guard = setup.selection === undefined ? undefined : new WeartInventoryGuard(setup.selection),
  decoder = new WeartDecoder({ maxFrameBytes: o.maxFrameBytes, maxChunkBytes: o.maxChunkBytes, maxFramesPerPush: o.maxFramesPerRead }),
  // Readable mode gives TCP backpressure without a JS packet queue. The HWM
  // is a threshold; every readable notification also enforces the hard cap.
  socket = new Socket({ readableHighWaterMark: Math.min(o.maxChunkBytes, o.maxBufferedBytes), allowHalfOpen: !!guard });
if (!(setup.lifetime instanceof SharedArrayBuffer) || setup.lifetime.byteLength !== 4 || (setup.controls && !guard)) throw failure('input');
const lifetime = new Int32Array(setup.lifetime), writeWaiters = new Set();
let ready = false, closing = false, pendingRead, pendingQuery,
  connectTimer, readTimer, frameTimer, closeTimer, discoveryTimer, pollTimer,
  batchSequence = 0, queryWrites = 0, guardianPolls = 0, nativeWriteCalls = 0, nativeWriteBytes = 0, peakPendingWrites = 0, terminalCode, terminalSent = false, socketClosed = false, cleanupDone = false, parentGone = false, controlBusy = false, stopBusy = false;
const batches = [], queueStats = { frames: 0, bytes: 0 };
let batchHead = 0;
const send = (value, transfers = []) => { if (!parentGone) parentPort.postMessage(value, transfers); },
  reply = (id, value, transfers = [], control = true) => send({ type: 'reply', id, value, ...(controller && control ? { control: controller.state() } : {}) }, transfers);
const controller = setup.controls === undefined ? undefined : new WeartControlOwner({ policy: setup.controls, guard, write: writeNative,
  notify: control => { send({ type: 'control-state', control });if (!control.outputOwned && !control.globalOwned.length) { clearTimeout(pollTimer);pollTimer = undefined; } else schedulePoll(); }, fatal: close, cancelled: () => Atomics.load(lifetime, 0) !== 0 });
function writeNative(bytes, timeoutMs = o.writeTimeoutMs, cleanup = false) {
  if (!cleanup && (closing || Atomics.load(lifetime, 0))) return Promise.reject(failure('closed'));
  if (socket.destroyed || !ready) return Promise.reject(failure('transport'));
  if (writeWaiters.size >= 3 || socket.writableLength + bytes.length > 16384) return Promise.reject(failure('capacity'));
  if (nativeWriteCalls >= Number.MAX_SAFE_INTEGER || nativeWriteBytes > Number.MAX_SAFE_INTEGER - bytes.length) return Promise.reject(failure('capacity'));
  nativeWriteCalls++;nativeWriteBytes += bytes.length;
  return new Promise((resolve, reject) => {
    let done = false;
    const finish = error => {
      if (done) return;done = true;clearTimeout(timer);writeWaiters.delete(entry);
      error ? reject(failure(error.code ?? error)) : resolve({ bytes: bytes.length, writtenTimeMs: Date.now(), acknowledgement: 'local-tcp-write-only' });
    }, entry = { finish }, timer = setTimeout(() => finish('deadline'), timeoutMs);
    writeWaiters.add(entry);
    peakPendingWrites = Math.max(peakPendingWrites, writeWaiters.size);
    try { socket.write(bytes, error => finish(error ? 'transport' : undefined)); } catch { finish('transport'); }
  });
}
function schedulePoll() {
  if (pollTimer || closing || !controller?.risk()) return;
  pollTimer = setTimeout(() => {
    pollTimer = undefined;
    if (closing || !controller.risk()) return;
    controller.inspect();if (closing) return;
    if (!pendingQuery) {
      pendingQuery = 'poll';
      const types = [...new Set(guard.policy.expectedDevices.map(d => d.model === 'g1' ? 'MW_GET_STATUS' : 'WA_GET_STATUS')), 'DEVICES_GET_STATUS'];
      void writeNative(controller.batch(types.map(type => ({ type, ts: Date.now() })))).then(() => { pendingQuery = undefined;guardianPolls++; }, e => close(e.code));
    }
    schedulePoll();
  }, controller.policy.statusPollMs);
}
function clearTimers() {
  for (const t of [connectTimer, readTimer, frameTimer, discoveryTimer, pollTimer]) clearTimeout(t);
}
function terminal() {
  if (terminalSent || !cleanupDone || !socketClosed) return;
  terminalSent = true;
  clearTimeout(closeTimer);
  send({ type: 'terminal', code: terminalCode, socketClosed, ...(controller ? { control: controller.state() } : {}), stats: { ...decoder.stats(), batches: batchSequence, queryWrites, guardianPolls, nativeWriteCalls, nativeWriteBytes, peakPendingWrites, workerThreadId: threadId } });
  parentPort.close();
}
function close(code = 'closed') {
  if (closing) return;
  closing = true;
  terminalCode = code;
  clearTimers();
  pendingRead = undefined;
  pendingQuery = undefined;
  batches.length = 0;
  closeTimer = setTimeout(() => {
    controller?.forceUncertain();cleanupDone = true;
    for (const w of [...writeWaiters]) w.finish('deadline');
    socket.destroy();terminal();
  }, o.closeTimeoutMs);
  void Promise.resolve(controller?.cleanup(code, Math.max(1, Math.floor(o.closeTimeoutMs / 3)))).catch(() => controller?.forceUncertain()).finally(() => {
    cleanupDone = true;socket.destroy();for (const w of [...writeWaiters]) w.finish('closed');terminal();
  });
}
function armFrameDeadline() {
  if (!decoder.stats().bufferedBytes) {
    clearTimeout(frameTimer);
    frameTimer = undefined;
  } else if (!frameTimer) {
    // A slow trickle cannot renew an incomplete frame indefinitely.
    frameTimer = setTimeout(() => close('deadline'), o.frameTimeoutMs);
  }
}
function pump() {
  if (closing || !ready) return;
  if (socket.readableLength > o.maxBufferedBytes) return close('capacity');
  while ((pendingRead || guard) && !closing) {
    const bytes = socket.read(Math.min(o.maxChunkBytes, socket.readableLength));
    if (!bytes?.length) break;
    const receivedTimeMs = Date.now(), receivedMonotonicMs = performance.now();
    let frames;
    try {
      const hadPartial = decoder.stats().bufferedBytes > 0;
      frames = decoder.push(bytes);
      if (guard) {
        for (const frame of frames) {
          guard.observe(frame);
          if (frame.message.known && frame.message.format === 'json' && ['MW_STATUS', 'WA_STATUS', 'DEVICES_STATUS', 'WEART_TD_PRO_STATUS'].includes(frame.message.type)) controller?.observed();
          if (closing) return;
        }
        if (guard.ready) clearTimeout(discoveryTimer);
      }
      if (hadPartial && frames.length) {
        clearTimeout(frameTimer);
        frameTimer = undefined;
      }
      armFrameDeadline();
    } catch (e) { close(e?.code); return; }
    if (frames.length) {
      if (guard) {
        const cost = frames.reduce((n, f) => n + f.rawBytes.byteLength, 0);
        // A credited result is in flight,not queued backlog. Its independent
        // bounds are maxChunkBytes/maxFrameBytes/maxFramesPerRead.
        if (pendingRead && !queueStats.frames) sendBatch({ receivedTimeMs, receivedMonotonicMs, frames });
        else {
          if (queueStats.frames + frames.length > guard.policy.maxQueuedFrames || queueStats.bytes + cost > guard.policy.maxQueuedBytes) return close('capacity');
          batches.push({ receivedTimeMs, receivedMonotonicMs, frames, cost });
          queueStats.frames += frames.length; queueStats.bytes += cost;
          deliver();
        }
      } else sendBatch({ receivedTimeMs, receivedMonotonicMs, frames });
    }
  }
  if (socket.readableEnded && !socket.readableLength && !queueStats.frames) {
    try { decoder.finish(); } catch (e) { return close(e?.code); }
    close('eof');
  }
}
function sendBatch(batch) {
  if (batchSequence >= Number.MAX_SAFE_INTEGER) return close('capacity');
  const id = pendingRead;
  pendingRead = undefined;
  clearTimeout(readTimer);
  const { cost, ...value } = batch;
  reply(id, { sequence: ++batchSequence, ...value }, value.frames.map(f => f.rawBytes.buffer), false);
}
function deliver() {
  if (!pendingRead || !queueStats.frames || closing) return;
  const batch = batches[batchHead]; batches[batchHead++] = undefined;
  queueStats.frames -= batch.frames.length; queueStats.bytes -= batch.cost;
  if (batchHead >= 64 && batchHead * 2 >= batches.length) { batches.splice(0, batchHead); batchHead = 0; }
  sendBatch(batch);
}
socket.on('readable', pump);
socket.on('end', pump);
socket.on('error', () => close('transport'));
socket.on('close', () => {
  socketClosed = true;
  if (!closing) {
    // A reset with unread bytes is not successful EOF.
    close('transport');
  }
  terminal();
});
parentPort.on('message', m => {
  if (m?.method === 'heartbeat' && m.id === 0) { if (!closing) controller?.heartbeat();return; }
  if (!m || !Number.isSafeInteger(m.id) || m.id < 1) return close('input');
  if (m.method === 'close') return close(m.code === 'aborted' ? 'aborted' : 'closed');
  if (closing || !ready) return;
  if (m.method === 'read') {
    if (pendingRead) return close('busy');
    pendingRead = m.id;
    readTimer = setTimeout(() => close('deadline'), o.readTimeoutMs);
    if (guard) deliver();
    pump();
  } else if (m.method === 'query') {
    if (pendingQuery) { send({ type: 'reply', id: m.id, code: 'busy', ...(controller ? { control: controller.state() } : {}) });return; }
    let bytes;
    try { bytes = encodeWeartCommand(snapshotQuery(m.query)); } catch { return close('input'); }
    pendingQuery = m.id;
    void writeNative(bytes).then(receipt => {
      if (closing) return;
      const id = pendingQuery;
      pendingQuery = undefined;
      if (queryWrites >= Number.MAX_SAFE_INTEGER) return close('capacity');
      queryWrites++;
      reply(id, { type: m.query.type, ...receipt });
    }, e => close(e.code));
  } else if (['output', 'global', 'stop'].includes(m.method)) {
    if (!controller) { send({ type: 'reply', id: m.id, code: 'unsupported' });return; }
    const stop = m.method === 'stop';
    if ((stop && stopBusy) || (!stop && controlBusy)) { send({ type: 'reply', id: m.id, code: 'busy', control: controller.state() });return; }
    if (!stop && (!Number.isSafeInteger(m.expiresAtMs) || m.expiresAtMs <= Date.now() || Atomics.load(lifetime, 0))) { send({ type: 'reply', id: m.id, code: 'deadline', control: controller.state() });return; }
    if (stop) stopBusy = true;else controlBusy = true;
    void Promise.resolve().then(() => stop ? controller.stop() : m.method === 'output' ? controller.output(m.request) : controller.global(m.request)).then(
      value => { if (!closing) reply(m.id, value); },
      e => { if (!closing) send({ type: 'reply', id: m.id, code: e.code ?? 'transport', control: controller.state() }); },
    ).finally(() => { if (stop) stopBusy = false;else controlBusy = false; });
  } else close('input');
});
// Losing the owner port must release the descriptor even if no read is pending.
parentPort.on('close', () => { parentGone = true;close('aborted'); });
connectTimer = setTimeout(() => close('deadline'), o.connectTimeoutMs);
socket.once('connect', () => {
  if (closing) return;
  ready = true;
  clearTimeout(connectTimer);
  socket.setNoDelay(true);
  if (guard) discoveryTimer = setTimeout(() => close('deadline'), guard.policy.discoveryTimeoutMs);
  send({ type: 'ready', endpoint: { host: o.host, port: o.port, remoteAddress: socket.remoteAddress, remotePort: socket.remotePort }, ...(controller ? { control: controller.state() } : {}), workerThreadId: threadId });
});
socket.connect({ host: o.host, port: o.port });
