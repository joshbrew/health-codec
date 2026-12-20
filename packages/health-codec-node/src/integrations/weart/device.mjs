import { callbackDevice } from 'health-codec/api/callback';
import { healthAction, healthReading, healthGetters } from 'health-codec/api';
import { snapshotWeartDevice, connectPinnedWeartDevice, weartMetrics, weartDeviceOptionKeys } from './selected.mjs';
import { fields, failure } from './options.mjs';

/** Inert common definition. Host pins endpoint/raw access/inventory;remote setup cannot retarget it. */
export function weartDevice(input) {
  const raw = fields(input, [...weartDeviceOptionKeys, 'maxBufferedReadings', 'maxBufferedBytes']),
    { maxBufferedReadings, maxBufferedBytes, ...native } = raw,
    o = snapshotWeartDevice(native), model = o.selection.selected.model;
  let lastCloseResult, activeMetric;
  const routes = Object.fromEntries(weartMetrics(model).map(kind => [kind, { select: sample => sample.kind === kind ? sample.data : undefined,
    start() { activeMetric = kind; }, stop() { activeMetric = undefined; },
  }]));
  const base = callbackDevice({
    id: 'weart', transport: 'native', bufferWhileIdle: false, routes,
    maxBufferedReadings, maxBufferedBytes: maxBufferedBytes === undefined ? 8388608 : maxBufferedBytes,
    retainedBytes: sample => sample.raw.frame.rawBytes.byteLength * 4 + 1024,
    async connect(_setup, cb, signal) {
      activeMetric = undefined; lastCloseResult = undefined;
      let c;
      try { c = await connectPinnedWeartDevice(o, { push: cb.push, filter: s => s.kind === activeMetric, fail: cb.fail }, signal); }
      catch (e) { lastCloseResult = e.closeResult;throw e; }
      return Object.freeze({ ...c,
        get closed() { return c.closed; }, get closeResult() { return c.closeResult; },
        async close() { lastCloseResult = await c.close(); return lastCloseResult; },
      });
    },
  });
  const signalRequest = (request, c) => {
    const q = fields(request === undefined ? {} : request, ['signal', 'timeoutMs', 'maxAgeMs', 'afterSequence']);
    if (q.signal !== undefined && !(q.signal instanceof AbortSignal)) throw failure('input');
    return { ...q, signal: q.signal ? AbortSignal.any([q.signal, c.signal]) : c.signal };
  };
  const readers = Object.fromEntries(weartMetrics(model).map(kind => [healthGetters[kind], async (request, c) => {
    const sample = await c.session.current(kind, signalRequest(request, c));
    return healthReading(sample.data, sample.raw);
  }]));
  const streams = Object.fromEntries(weartMetrics(model).map(kind => [kind, async function* (request, c) {
    const q = fields(request === undefined ? {} : request, ['signal']);
    if (q.signal !== undefined && !(q.signal instanceof AbortSignal)) throw failure('input');
    const context = q.signal ? { ...c, signal: AbortSignal.any([q.signal, c.signal]) } : c;
    for await (const reading of base.streams[kind](q, context)) yield healthReading(reading.data, reading.raw.raw);
  }]));
  return Object.freeze({ ...base, ...readers, streams,
    api: Object.freeze({ ...base.api,
      currentNative: (...args) => base.api.connection().api.currentNative(...args),
      sendQuery: (...args) => base.api.connection().api.sendQuery(...args),
      sendControl: (...args) => base.api.connection().api.sendControl(...args),
      controlState: () => base.api.connection().api.controlState(),
      get lastCloseResult() { return lastCloseResult; },
    }),
    commands: Object.freeze({
      output: (request, c) => c.session.output(request, c.signal),
      stop(request, c) { fields(request === undefined ? {} : request, []);return c.session.stop(c.signal); },
      sendControl: (request, c) => c.session.api.sendControl(request, c.signal),
    }),
    async setup(input, c) {
      const s = fields(input === undefined ? {} : input, ['middlewareReady']);
      if (s.middlewareReady !== undefined && typeof s.middlewareReady !== 'boolean') throw failure('input');
      if (s.middlewareReady === false) return healthAction({ kind: 'bridge', description: 'Start your authorized WEART Middleware/WEART App,connect the exact configured glove(s),and enable desired telemetry there. This adapter will check the expected inventory and raw endpoint access;it sends status queries only.' });
      return base.setup({}, c);
    },
    async getProfile(request, c) {
      fields(request === undefined ? {} : request, ['signal']);
      const q = signalRequest(request, c); if (q.signal.aborted) throw failure('aborted');
      const s = c.session.snapshot(); return healthReading(s.profile, s.raw);
    },
    async getDevices(request, c) {
      const s = await c.session.api.currentNative(model === 'g1' ? 'DEVICES_STATUS' : 'WEART_TD_PRO_STATUS', signalRequest(request, c));
      return healthReading(s.frame.message.data.devices, s);
    },
  });
}
