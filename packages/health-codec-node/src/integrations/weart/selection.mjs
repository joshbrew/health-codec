import { nativeInteger, nativeList } from '../../transports/process/native-validation.mjs';
import { performance } from 'node:perf_hooks';
import { fields, failure, WeartTcpError, freezeStructure } from './options.mjs';
const integer = (v, min, max) => nativeInteger(v, min, max, WeartTcpError);
export function identity(input) {
  const o = fields(input, ['model', 'macAddress', 'handSide']);
  if (!['g1', 'pro'].includes(o.model) || !['LEFT', 'RIGHT'].includes(o.handSide) || typeof o.macAddress !== 'string' || !o.macAddress.trim() || o.macAddress.length > 256 || /[\x00-\x1f\x7f]/.test(o.macAddress)) throw failure('input');
  return Object.freeze({ ...o });
}
export function snapshotSelection(input) {
  const o = fields(input, ['selected', 'expectedDevices', 'endpointRawAccess', 'discoveryTimeoutMs', 'maxQueuedFrames', 'maxQueuedBytes']);
  if (o.endpointRawAccess !== true) throw failure('input');
  const selected = identity(o.selected), devices = nativeList(o.expectedDevices, 1, 2, WeartTcpError).map(identity);
  if (new Set(devices.map(d => d.handSide)).size !== devices.length || new Set(devices.map(d => d.macAddress)).size !== devices.length || !devices.some(d => d.model === selected.model && d.macAddress === selected.macAddress && d.handSide === selected.handSide)) throw failure('input');
  return freezeStructure({
    selected, expectedDevices: devices, endpointRawAccess: true,
    discoveryTimeoutMs: integer(o.discoveryTimeoutMs === undefined ? 10000 : o.discoveryTimeoutMs, 1, 300000),
    maxQueuedFrames: integer(o.maxQueuedFrames === undefined ? 256 : o.maxQueuedFrames, 1, 16384),
    maxQueuedBytes: integer(o.maxQueuedBytes === undefined ? 2097152 : o.maxQueuedBytes, 1024, 33554432),
  });
}
/** Exact inventory evidence,not cryptographic identity or a physical ownership assertion.
 * Used independently in both the acquisition worker and common owner.
 */
export class WeartInventoryGuard {
  constructor(input) {
    this.policy = snapshotSelection(input);
    this.reports = new Map();
    this.middleware = undefined;
    this.middlewareReceivedMs = -Infinity;this.reportReceivedMs = new Map();
  }
  match(list, expected) {
    if (!Array.isArray(list) || list.length !== expected.length) throw failure('identity');
    const seen = new Set();
    for (const d of list) {
      if (!d || typeof d.macAddress !== 'string' || !['LEFT', 'RIGHT'].includes(d.handSide) || seen.has(d.handSide) || !expected.some(e => e.macAddress === d.macAddress && e.handSide === d.handSide)) throw failure('identity');
      seen.add(d.handSide);
    }
  }
  observe(frame) {
    const m = frame.message, expected = this.policy.expectedDevices;
    if (!m.known) return;
    if (m.format === 'json' && (m.type === 'MW_STATUS' || m.type === 'WA_STATUS')) {
      this.match(m.data.connectedDevices, expected);
      this.middleware = frame;
      this.middlewareReceivedMs = performance.now();
    } else if (m.format === 'json' && (m.type === 'DEVICES_STATUS' || m.type === 'WEART_TD_PRO_STATUS')) {
      const model = m.type === 'DEVICES_STATUS' ? 'g1' : 'pro';
      this.match(m.data.devices, expected.filter(d => d.model === model));
      this.reports.set(model, frame);
      this.reportReceivedMs.set(model, performance.now());
    } else if (m.format === 'json' && ['RAW_DATA', 'RAW_DATA_TD_PRO', 'RAW_SENSOR_ON_MASK', 'TRACKING_BENDING_G2'].includes(m.type)) {
      const model = m.type === 'RAW_DATA_TD_PRO' || m.type === 'TRACKING_BENDING_G2' ? 'pro' : 'g1';
      if (!expected.some(d => d.handSide === m.data.handSide && d.model === model)) throw failure('identity');
    }
  }
  get ready() { return !!this.middleware && this.policy.expectedDevices.every(d => this.reports.has(d.model)); }
  fresh(maxAgeMs) { const now = performance.now();return this.ready && now - this.middlewareReceivedMs <= maxAgeMs && this.policy.expectedDevices.every(d => now - this.reportReceivedMs.get(d.model) <= maxAgeMs); }
  remaining(maxAgeMs) { return this.ready ? Math.max(0, Math.min(this.middlewareReceivedMs, ...this.policy.expectedDevices.map(d => this.reportReceivedMs.get(d.model))) + maxAgeMs - performance.now()) : 0; }
  selectedDevice() {
    if (!this.ready) throw failure('identity');
    const s = this.policy.selected;
    return this.reports.get(s.model).message.data.devices.find(d => d.macAddress === s.macAddress && d.handSide === s.handSide);
  }
}
