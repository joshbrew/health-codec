import { performance } from 'node:perf_hooks';
import { nativeInteger } from '../../transports/process/native-validation.mjs';
import { snapshotWeartTcp, fields, failure, WeartTcpError, freezeStructure, weartTcpOptionKeys } from './options.mjs';
import { snapshotSelection, WeartInventoryGuard } from './selection.mjs';
import { openWeartWorker } from './client.mjs';
import { snapshotControls } from './control-input.mjs';

const extraKeys = ['model', 'macAddress', 'handSide', 'expectedDevices', 'endpointRawAccess', 'discoveryTimeoutMs', 'maxQueuedFrames', 'maxQueuedBytes', 'maxRetainedBytes', 'maxPendingReads', 'callbackTimeoutMs', 'onRecord', 'controls'];
export const weartDeviceOptionKeys = [...weartTcpOptionKeys, ...extraKeys];
const integer = (v, def, min, max) => nativeInteger(v === undefined ? def : v, min, max, WeartTcpError);
export function snapshotWeartDevice(input) {
  const o = fields(input, weartDeviceOptionKeys), rawTcp = {};
  for (const k of weartTcpOptionKeys) if (Object.hasOwn(o, k)) rawTcp[k] = o[k];
  const fixed = snapshotWeartTcp(rawTcp), { signal, ...tcp } = fixed;
  const selection = snapshotSelection({ selected: { model: o.model, macAddress: o.macAddress, handSide: o.handSide }, expectedDevices: o.expectedDevices === undefined ? [{ model: o.model, macAddress: o.macAddress, handSide: o.handSide }] : o.expectedDevices, endpointRawAccess: o.endpointRawAccess,
    ...Object.fromEntries(['discoveryTimeoutMs', 'maxQueuedFrames', 'maxQueuedBytes'].filter(k => Object.hasOwn(o, k)).map(k => [k, o[k]])) });
  if (o.onRecord !== undefined && typeof o.onRecord !== 'function') throw failure('input');
  return Object.freeze({ tcp: Object.freeze(tcp), signal, selection, onRecord: o.onRecord, controls: o.controls === undefined ? undefined : snapshotControls(o.controls),
    maxRetainedBytes: integer(o.maxRetainedBytes, 4194304, 1024, 67108864),
    maxPendingReads: integer(o.maxPendingReads, 16, 1, 64),
    callbackTimeoutMs: integer(o.callbackTimeoutMs, 5000, 1, 300000),
  });
}
function values(m, selected) {
  const out = [];
  if (!m.known) return out;
  if (m.format === 'csv' && m.type === 'Tracking' && selected.model === 'g1') out.push(['activity', { handSide: selected.handSide, tracking: m.data.tracking, marker: m.data.marker, ...m.data[selected.handSide] }]);
  if (m.format !== 'json' || !('data' in m) || m.data.handSide !== selected.handSide) return out;
  if (selected.model === 'pro' && m.type === 'TRACKING_BENDING_G2') out.push(['activity', m.data]);
  const rawType = selected.model === 'g1' ? 'RAW_DATA' : 'RAW_DATA_TD_PRO';
  if (m.type === rawType) {
    for (const field of ['accelerometer', 'gyroscope']) {
      const points = {};
      for (const name of selected.model === 'g1' ? ['thumb', 'index', 'middle', 'palm'] : ['thumb', 'index', 'middle', 'annular', 'pinky', 'palm']) {
        const sensor = m.data[name];
        if (sensor && Object.hasOwn(sensor, field)) points[name] = sensor[field];
      }
      if (Object.keys(points).length) out.push([field, { handSide: selected.handSide, points }]);
    }
  }
  if (selected.model === 'g1' && m.type === 'RAW_SENSOR_ON_MASK') {
    for (const [kind, keys] of [['temperature', ['ntcTemperatureRaw', 'ntcTemperatureConverted']], ['force', ['forceSensingRaw', 'forceSensingConverted']]]) {
      const points = {};
      for (const name of ['thumb', 'index', 'middle', 'palm']) {
        const sensor = m.data[name];
        if (!sensor) continue;
        const data = Object.fromEntries(keys.filter(k => Object.hasOwn(sensor, k)).map(k => [k, sensor[k]]));
        if (Object.keys(data).length) points[name] = data;
      }
      if (Object.keys(points).length) out.push([kind, { handSide: selected.handSide, points }]);
    }
  }
  return out;
}
export const weartMetrics = model => ['activity', 'accelerometer', 'gyroscope', 'events', ...(model === 'g1' ? ['temperature', 'force'] : [])];

/** Selected bounded cache plus complete awaited native observer. The worker independently checks
 * every inventory/hand report,including while the main thread or an observer is blocked.
 */
export async function connectWeartDevice(input) {
  return connectPinnedWeartDevice(snapshotWeartDevice(input));
}
export async function connectPinnedWeartDevice(o, callbacks = {}, signal) {
  const hooks = fields(callbacks, ['filter', 'push', 'fail']);
  for (const f of Object.values(hooks)) if (typeof f !== 'function') throw failure('input');
  if (signal !== undefined && !(signal instanceof AbortSignal)) throw failure('input');
  const life = new AbortController(), signals = [o.signal, signal, life.signal].filter(Boolean), lifetime = AbortSignal.any(signals);
  const guard = new WeartInventoryGuard(o.selection), selected = o.selection.selected,
    tcp = await openWeartWorker({ ...o.tcp, signal: lifetime }, o.selection, o.controls),
    latest = new Map(), native = new Map(), waiters = new Set();
  let owner, sequence = 0, ready = false, closed = false, closing, closeResult, reason,
    readyResolve, readyReject, callbackCount = 0, observedRecords = 0, preReadyRecordsSkipped = 0, retainedBytes = 0;
  const started = new Promise((r, j) => { readyResolve = r; readyReject = j; });
  void started.catch(() => {});
  function check() { if (closed) throw reason ?? failure('closed'); }
  function notify() { for (const w of [...waiters]) w.update(); }
  function close(error = failure('closed')) {
    if (closing) return closing;
    closed = true; reason = error; readyReject(error);
    for (const w of [...waiters]) w.reject(error);
    closing = tcp.close().then(r => (closeResult = freezeStructure({ ...r, transportReason: r.reason, reason: reason?.code && reason.code !== 'closed' ? reason.code : r.reason })));
    life.abort();
    latest.clear(); native.clear(); retainedBytes = 0;
    if (ready) failHook(error);
    return closing;
  }
  function retained() {
    const records = new Set([...native.values(), ...[...latest.values()].map(v => v.raw)]);
    retainedBytes = [...records].reduce((n, r) => n + r.frame.rawBytes.byteLength, 0);
    if (retainedBytes > o.maxRetainedBytes) throw failure('capacity');
  }
  function sample(kind, data, record) {
    const s = freezeStructure({ kind, data, raw: record });
    latest.set(kind, s); return s;
  }
  function request(input, get, supported = true) {
    if (!supported) return Promise.reject(failure('unsupported'));
    let q;
    try {
      q = fields(input === undefined ? {} : input, ['signal', 'timeoutMs', 'maxAgeMs', 'afterSequence']);
      if (q.signal !== undefined && !(q.signal instanceof AbortSignal)) throw failure('input');
      q.timeoutMs = integer(q.timeoutMs, o.tcp.readTimeoutMs, 1, 300000);
      if (q.maxAgeMs !== undefined) integer(q.maxAgeMs, 0, 0, 300000);
      if (q.afterSequence !== undefined) integer(q.afterSequence, 0, 0, Number.MAX_SAFE_INTEGER);
      check();
      if (q.signal?.aborted) throw failure('aborted');
    } catch (e) { return Promise.reject(e); }
    const zeroAgeAfter = q.maxAgeMs === 0 ? sequence : undefined;
    const current = () => {
      const v = get();
      const r = v?.raw ?? v;
      return v && (q.afterSequence === undefined || r.sequence > q.afterSequence) && (zeroAgeAfter === undefined || r.sequence > zeroAgeAfter) && (q.maxAgeMs === undefined || q.maxAgeMs === 0 || performance.now() - r.observedMonotonicMs <= q.maxAgeMs) ? v : undefined;
    };
    const hit = current(); if (hit) return Promise.resolve(hit);
    if (waiters.size >= o.maxPendingReads) return Promise.reject(failure('busy'));
    return new Promise((resolve, reject) => {
      let done = false;
      const finish = (e, value) => {
        if (done) return; done = true;
        clearTimeout(timer); q.signal?.removeEventListener('abort', abort); waiters.delete(w);
        e ? reject(e) : resolve(value);
      }, abort = () => finish(failure('aborted')),
        timer = setTimeout(() => finish(failure('deadline')), q.timeoutMs),
        w = { update() { const v = current(); if (v) finish(undefined, v); }, reject: e => finish(e) };
      waiters.add(w); q.signal?.addEventListener('abort', abort, { once: true });
      if (q.signal?.aborted) abort(); else w.update();
    });
  }
  function snapshot() {
    check();
    if (!ready) throw failure('identity');
    const statusType = selected.model === 'g1' ? 'DEVICES_STATUS' : 'WEART_TD_PRO_STATUS', deviceStatus = native.get(statusType), middleware = native.get(guard.middleware.message.type);
    return freezeStructure({ profile: { selected, expectedDevices: o.selection.expectedDevices, rawScope: 'endpoint', capabilities: [...weartMetrics(selected.model), 'profile', 'devices'], controlPolicy: o.controls ?? null, device: guard.selectedDevice() }, raw: { middleware, deviceStatus }, latest: Object.fromEntries(latest) });
  }
  async function callback(fn) {
    if (!fn) return;
    await new Promise((resolve, reject) => {
      let done = false;
      const finish = e => { if (done) return; done = true; clearTimeout(timer); lifetime.removeEventListener('abort', abort); e ? reject(e) : resolve(); },
        abort = () => finish(reason ?? failure('aborted')),
        timer = setTimeout(() => finish(failure('deadline')), o.callbackTimeoutMs);
      lifetime.addEventListener('abort', abort, { once: true });
      if (lifetime.aborted) abort();
      else { callbackCount++; void Promise.resolve().then(fn).then(() => finish(), e => finish(e)); }
    });
  }
  owner = Object.freeze({
    selected, source: o.tcp.source, endpoint: tcp.endpoint,
    get closed() { return closed; },
    get closeResult() { return closeResult; },
    close: () => close(), snapshot,
    output(value, s) { check();return tcp.output ? tcp.output(value, s) : Promise.reject(failure('unsupported')); },
    stop(s) { check();return tcp.stop ? tcp.stop(s) : Promise.reject(failure('unsupported')); },
    current(kind, q) { return request(q, () => latest.get(kind), weartMetrics(selected.model).includes(kind)); },
    api: Object.freeze({
      sendQuery: tcp.sendQuery,
      sendControl(value, s) { check();return tcp.sendControl ? tcp.sendControl(value, s) : Promise.reject(failure('unsupported')); },
      controlState: () => tcp.controlState?.() ?? null,
      currentNative(type, q) {
        if (typeof type !== 'string' || !knownTypes.has(type)) return Promise.reject(failure('input'));
        return request(q, () => native.get(type));
      },
    }),
    stats: () => Object.freeze({ observedRecords, preReadyRecordsSkipped, callbackCount, cachedNativeTypes: native.size, cachedMetrics: latest.size, retainedSourceBytes: retainedBytes, pendingReads: waiters.size, ready, tcp: tcp.stats() }),
  });
  function failHook(error) { try { hooks.fail?.(error); } catch { /* observer cannot prevent owned cleanup */ } }
  void tcp.closedPromise.then(r => {
    closeResult = freezeStructure({ ...r, transportReason: r.reason, reason: reason?.code && reason.code !== 'closed' ? reason.code : r.reason });
    // A final batch can still be in an awaited observer when the worker exits.
    // Drain checked EOF through the read loop;failures interrupt immediately.
    if (!closed && r.reason !== 'eof') { reason = failure(r.reason); void close(reason); }
  });
  void (async () => {
    try {
      while (!closed) {
        const batch = await tcp.read();
        if (batch === null) { void close(); break; }
        for (const frame of batch.frames) {
          check(); guard.observe(frame);
          if (sequence >= Number.MAX_SAFE_INTEGER) throw failure('capacity');
          sequence++; observedRecords++;
          const inventoryRecord = frame.message.known && frame.message.format === 'json' && ['MW_STATUS', 'WA_STATUS', 'DEVICES_STATUS', 'WEART_TD_PRO_STATUS'].includes(frame.message.type);
          if (!guard.ready && !inventoryRecord) { preReadyRecordsSkipped++; continue; }
          const record = freezeStructure({ sequence, batchSequence: batch.sequence, receivedTimeMs: batch.receivedTimeMs, receivedMonotonicMs: batch.receivedMonotonicMs, observedMonotonicMs: performance.now(), source: o.tcp.source, selected, rawScope: 'endpoint', frame });
          if (frame.message.known) native.set(frame.message.type, record);
          const samples = values(frame.message, selected).map(([kind, data]) => sample(kind, data, record));
          samples.push(sample('events', frame.message, record));
          retained(); notify();
          if (!ready && guard.ready) { ready = true; readyResolve(); }
          if (!ready) continue;
          await callback(o.onRecord ? () => o.onRecord(record, owner) : undefined);
          for (const s of samples) if (hooks.push) {
            const accept = hooks.filter ? hooks.filter(s) : true;
            if (typeof accept !== 'boolean') throw failure('input');
            if (accept) await callback(() => hooks.push(s));
          }
        }
      }
    } catch (e) {
      if (!closed) { reason = e instanceof WeartTcpError ? e : failure('transport'); void close(reason); }
    }
  })();
  try {
    // Status reports are inventory observations,not timestamp-correlated responses.
    for (const type of [...new Set(o.selection.expectedDevices.map(d => d.model === 'g1' ? 'MW_GET_STATUS' : 'WA_GET_STATUS')), 'DEVICES_GET_STATUS']) {
      await tcp.sendQuery({ type, ts: Date.now() });
    }
    await started; check(); return owner;
  } catch (e) {
    const receipt = await close(e), error = e instanceof WeartTcpError ? e : failure('transport');
    Object.defineProperty(error, 'closeResult', { value: receipt, enumerable: false });
    throw error;
  }
}
const knownTypes = new Set(['StartFromClient', 'StopFromClient', 'StartCalibration', 'StopCalibration', 'exit', 'disconnect', 'CalibrationStatus', 'CalibrationResult', 'Tracking', 'temperature', 'force', 'texture', 'stopTemperature', 'stopForce', 'stopTexture', 'RAW_DATA_ON', 'RAW_DATA_OFF', 'MW_GET_STATUS', 'WA_GET_STATUS', 'DEVICES_GET_STATUS', 'RAW_DATA', 'RAW_DATA_TD_PRO', 'RAW_SENSOR_ON_MASK', 'TRACKING_BENDING_G2', 'MW_STATUS', 'WA_STATUS', 'DEVICES_STATUS', 'WEART_TD_PRO_STATUS']);
