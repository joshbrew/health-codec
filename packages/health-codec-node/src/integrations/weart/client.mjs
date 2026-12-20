import { Worker } from 'node:worker_threads';
import { snapshotWeartTcp, snapshotQuery, failure, freezeStructure } from './options.mjs';
import { snapshotSelection } from './selection.mjs';
import { snapshotControls, snapshotOutput, snapshotGlobal, enablingTypes } from './control-input.mjs';
import { reserveEndpoint, quarantineEndpoint } from './recovery.mjs';
import { trackWeartControl, settleWeartControl } from './lifecycle.mjs';

// Reservations are scoped to this module realm, not an OS lock or device attestation.
/** One passive endpoint owner. Only status queries can write in this stage. */
export async function connectWeartTcp(input) {
  return openWeartWorker(input);
}
/** Internal selected-mode entry. Only owned public session factories fix this policy. */
export async function openWeartWorker(input, selection, controls) {
  const o = snapshotWeartTcp(input);
  const policy = selection === undefined ? undefined : snapshotSelection(selection);
  const controlPolicy = controls === undefined ? undefined : snapshotControls(controls);
  if (controlPolicy && !policy) throw failure('input');
  if (o.signal?.aborted) throw failure('aborted');
  const release = reserveEndpoint(o, !!controlPolicy), lifetime = new Int32Array(new SharedArrayBuffer(4));
  const { signal, source, ...fixed } = o;
  let worker;
  try {
    worker = new Worker(new URL('./worker.mjs', import.meta.url), { workerData: { connection: { ...fixed, source }, lifetime: lifetime.buffer, ...(policy ? { selection: policy } : {}), ...(controlPolicy ? { controls: controlPolicy } : {}) }, resourceLimits: { maxOldGenerationSizeMb: 128 } });
  } catch {
    release();
    throw failure('transport');
  }
  const threadId = worker.threadId;
  let resolveReady, rejectReady, resolveClosed,
    endpoint, ready = false, closing = false, exited = false, forced = false,
    terminal, closeTimer, heartbeatTimer, controlState, lifecycleMarker, nextId = 0, deliveredBatches = 0, deliveredFrames = 0;
  const inFlightRisk = new Set();
  const pending = new Map(),
    readyPromise = new Promise((resolve, reject) => { resolveReady = resolve; rejectReady = reject; }),
    closedPromise = new Promise(resolve => { resolveClosed = resolve; });
  const startupTimer = setTimeout(() => stop('deadline'), o.connectTimeoutMs + o.closeTimeoutMs);
  const risk = () => !!controlState?.outputOwned || !!controlState?.globalOwned.length || inFlightRisk.size > 0;
  function armHeartbeat() {
    if (!controlPolicy || closing || !risk()) { clearTimeout(heartbeatTimer);heartbeatTimer = undefined;return; }
    if (heartbeatTimer) return;
    heartbeatTimer = setTimeout(() => {
      heartbeatTimer = undefined;
      if (closing) return;
      try { worker.postMessage({ method: 'heartbeat', id: 0 }); } catch { stop('transport');return; }
      armHeartbeat();
    }, Math.max(10, Math.floor(controlPolicy.keepaliveTimeoutMs / 3)));
  }
  function settlePending(code) {
    for (const p of pending.values()) {
      clearTimeout(p.timer);
      p.signal?.removeEventListener('abort', p.abort);
      if (code === 'eof' && p.method === 'read') p.resolve(null);
      else p.reject(failure(code));
    }
    pending.clear();
  }
  function beginClose() {
    if (closing) return;
    closing = true;
    Atomics.store(lifetime, 0, 1);
    clearTimeout(heartbeatTimer);
    clearTimeout(startupTimer);
    signal?.removeEventListener('abort', abort);
    closeTimer = setTimeout(() => {
      forced = true;
      void worker.terminate().catch(() => {});
    }, o.closeTimeoutMs);
  }
  function stop(code) {
    if (closing) return;
    beginClose();
    terminal = { code, socketClosed: false };
    rejectReady(failure(code));
    settlePending(code);
    try { worker.postMessage({ method: 'close', id: ++nextId, code }); }
    catch { forced = true; void worker.terminate().catch(() => {}); }
  }
  const abort = () => stop('aborted');
  signal?.addEventListener('abort', abort, { once: true });
  worker.on('message', m => {
    if (m?.control) { controlState = freezeStructure(m.control);armHeartbeat(); }
    if (m?.type === 'control-state') return;
    if (m?.type === 'terminal') {
      // Preserve the initiating cancellation/deadline if the close message was generic.
      const code = terminal?.code ?? m.code;
      terminal = { ...m, code };
      beginClose();
      rejectReady(failure(code));
      settlePending(code);
      return;
    }
    if (closing) return;
    if (m?.type === 'ready') {
      ready = true;
      endpoint = freezeStructure(m.endpoint);
      clearTimeout(startupTimer);
      resolveReady();
      return;
    }
    if (m?.type !== 'reply') return stop('transport');
    const p = pending.get(m.id);
    if (!p) return stop('transport');
    pending.delete(m.id);
    inFlightRisk.delete(m.id);
    clearTimeout(p.timer);
    p.signal?.removeEventListener('abort', p.abort);
    armHeartbeat();
    if (m.code) { p.reject(failure(m.code));return; }
    if (p.method === 'read') {
      deliveredBatches++;
      deliveredFrames += m.value.frames.length;
      p.resolve(freezeStructure({ ...m.value, source }));
    } else p.resolve(freezeStructure(m.value));
  });
  worker.on('error', () => stop('transport'));
  worker.on('exit', () => {
    exited = true;
    if (!closing) {
      terminal = { code: 'transport', socketClosed: false };
      beginClose();
      rejectReady(failure('transport'));
      settlePending('transport');
    }
    clearTimeout(closeTimer);
    let quarantine;
    if (controlPolicy && (forced || !terminal?.socketClosed || controlState?.uncertain || controlState?.outputOwned || controlState?.globalOwned.length || (!terminal?.control && inFlightRisk.size))) quarantine = quarantineEndpoint(o, terminal?.code ?? 'transport');
    release();
    signal?.removeEventListener('abort', abort);
    const receipt = Object.freeze({ reason: terminal?.code ?? 'transport', forced: forced || !!quarantine, socketClosed: !!terminal?.socketClosed, workerExited: true,
      ...(controlPolicy ? { transportForced: forced, control: controlState, quarantine: quarantine ?? null } : {}) });
    settleWeartControl(lifecycleMarker, o, receipt);
    resolveClosed(receipt);
  });
  function request(method, payload, operationSignal) {
    if (operationSignal !== undefined && !(operationSignal instanceof AbortSignal)) return Promise.reject(failure('input'));
    if (operationSignal?.aborted) return Promise.reject(failure('aborted'));
    if (closing || !ready) return Promise.reject(failure('closed'));
    const lane = method === 'output' || method === 'global' ? 'control' : method;
    if ([...pending.values()].some(p => p.lane === lane)) return Promise.reject(failure('busy'));
    if (nextId >= Number.MAX_SAFE_INTEGER) { stop('capacity'); return Promise.reject(failure('capacity')); }
    return new Promise((resolve, reject) => {
      const id = ++nextId,
        timeout = method === 'read' ? o.readTimeoutMs : o.writeTimeoutMs,
        timer = setTimeout(() => stop('deadline'), timeout + o.closeTimeoutMs);
      const abort = () => stop('aborted');
      pending.set(id, { method, lane, resolve, reject, timer, signal: operationSignal, abort });
      operationSignal?.addEventListener('abort', abort, { once: true });
      if (method === 'output' || (method === 'global' && enablingTypes.has(payload.type))) { inFlightRisk.add(id);armHeartbeat(); }
      try { worker.postMessage({ method, id, ...(payload ? method === 'query' ? { query: payload } : { request: payload, expiresAtMs: Date.now() + o.writeTimeoutMs } : {}) }); }
      catch { stop('transport'); }
    });
  }
  const close = () => { stop('closed'); return closedPromise; };
  if (controlPolicy && !exited) lifecycleMarker = trackWeartControl(close);
  if (signal?.aborted) abort();
  try { await readyPromise; }
  catch (e) { const receipt = await closedPromise;Object.defineProperty(e, 'closeResult', { value: receipt, enumerable: false });throw e; }
  const read = async () => {
    const value = terminal?.code === 'eof' ? null : await request('read');
    if (value === null) await closedPromise;
    return value;
  };
  return Object.freeze({
    source, endpoint,
    get closed() { return closing; },
    closedPromise,
    read,
    sendQuery(query) {
      let fixedQuery;
      try { fixedQuery = snapshotQuery(query); } catch (e) { return Promise.reject(e); }
      return request('query', fixedQuery);
    },
    ...(controlPolicy ? {
      output(value, s) { let r;try { r = snapshotOutput(value, policy.selected, controlPolicy); } catch (e) { return Promise.reject(e); }return request('output', r, s); },
      stop: s => request('stop', undefined, s),
      sendControl(value, s) { let r;try { r = snapshotGlobal(value, controlPolicy); } catch (e) { return Promise.reject(e); }return request('global', r, s); },
      controlState: () => controlState,
    } : {}),
    stats: () => Object.freeze({ workerThreadId: threadId, workerExited: exited, pendingReads: [...pending.values()].filter(p => p.method === 'read').length, pendingQueries: [...pending.values()].filter(p => p.method === 'query').length, deliveredBatches, deliveredFrames, ...(terminal?.stats ? { decoder: freezeStructure(terminal.stats) } : {}) }),
    close,
    [Symbol.asyncIterator]() {
      return { async next() { const value = await read(); return value === null ? { done: true, value: undefined } : { done: false, value }; }, async return() { await close(); return { done: true, value: undefined }; } };
    },
  });
}
