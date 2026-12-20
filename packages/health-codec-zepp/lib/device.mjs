import { defineHealthDevice, healthReady, healthReading } from 'health-codec/api';
import { canonicalJson, selectSnapshot, sensorMetrics, validateSnapshot } from './data.mjs';
import { defaultMetrics } from '../app/lib/metric-catalog.js';

/** Common access to the canonical watch envelope. The host owns acquisition, credentials and transport. */
export function zeppSnapshotDevice(client) {
  if (!client || typeof client.readSnapshot !== 'function') throw new TypeError('invalid-zepp-client');
  const failure = (context, operation, status, code) => ({ status, source: context.source, operation, code });
  function request(input) {
    if (input === undefined) return;
    if (!input || ![Object.prototype, null].includes(Object.getPrototypeOf(input))) throw new TypeError('invalid-zepp-request');
    for (const key of Reflect.ownKeys(input)) {
      const field = Object.getOwnPropertyDescriptor(input, key);
      if (key !== 'signal' || !field || !('value' in field) || field.value !== undefined && !(field.value instanceof AbortSignal)) throw new TypeError('invalid-zepp-request');
    }
  }
  async function snapshot(input, context) {
    request(input);
    if (context.signal.aborted) throw new Error('aborted');
    const value = await client.readSnapshot({ signal: context.signal, metrics: context.session.metrics });
    if (context.signal.aborted) throw new Error('aborted');
    if (value === null) return null;
    const checked = validateSnapshot(value);
    if (!context.session.metrics.some(key => checked[key] !== undefined)) return null;
    return selectSnapshot(checked, context.session.metrics);
  }
  const reader = (metric, operation = 'get' + metric[0].toUpperCase() + metric.slice(1)) => async (input, context) => {
    if (!context.session.metrics.includes(metric)) return failure(context, operation, 'unsupported', 'metric-not-selected');
    const raw = await snapshot(input, context);
    if (raw === null) return failure(context, operation, 'source-error', 'snapshot-unavailable');
    if (raw[metric] === undefined) return failure(context, operation, 'unsupported', 'metric-unavailable');
    return healthReading(raw[metric], raw);
  };
  return defineHealthDevice({
    id: 'zepp-snapshot', transport: 'native', api: client,
    setup(input) {
      const value = input === undefined ? {} : JSON.parse(canonicalJson(input));
      if (!value || Array.isArray(value) || typeof value !== 'object' || Object.keys(value).some(key => key !== 'metrics')) throw new TypeError('invalid-zepp-setup');
      const metrics = 'metrics' in value ? value.metrics : defaultMetrics;
      if (!Array.isArray(metrics) || !metrics.length || metrics.some(key => !sensorMetrics.includes(key)) || new Set(metrics).size !== metrics.length) throw new TypeError('invalid-zepp-metrics');
      return healthReady(Object.freeze({ metrics: Object.freeze([...metrics]) }));
    },
    getHeartRate: reader('heartRate'), getSteps: reader('steps'), getSleep: reader('sleep'),
    getOxygenSaturation: reader('bloodOxygen', 'getOxygenSaturation'),
    getTemperature: reader('skinTemperature', 'getTemperature'),
    getAccelerometer: reader('accelerometer'), getGyroscope: reader('gyroscope'),
    commands: {
      async snapshot(input, context) {
        const raw = await snapshot(input, context);
        if (raw === null) throw Object.assign(new Error('Snapshot unavailable'), { code: 'snapshot-unavailable' });
        return raw;
      },
    },
  });
}
