import { createHaptxRosHost } from 'health-codec-node/haptx';
import { haptxRosDevice } from 'health-codec/local/haptx';
import { exposeHealthDevice } from 'health-codec-node/server';
import { encodeHealthWire, decodeHealthWire } from 'health-codec/rpc/wire';
import { checkedHaptxRosRequest } from './host.mjs';
const limits = { maxBytes: 65536, maxNodes: 4096, maxDepth: 32 };
function checked(config) {
  // Canonical snapshot rejects accessors/executable values;settings never come from a network request.
  const c = decodeHealthWire(encodeHealthWire(config, limits), limits);
  if (!c || typeof c !== 'object' || Array.isArray(c) || Object.keys(c).some(k => !['host', 'sourceId', 'bindings', 'device'].includes(k)) || !c.host || !Number.isSafeInteger(c.host.domainId)) throw Error('Pin host-owned ROS settings and an explicit domainId');
  const host = createHaptxRosHost(c.host), device = c.device ?? {};
  checkedHaptxRosRequest({ sourceId: c.sourceId, bindings: c.bindings }, host.api.runtime.bindingQos);
  if (!device || typeof device !== 'object' || Array.isArray(device) || Object.keys(device).some(k => !['decode', 'maxBufferedReadings', 'maxBufferedBytes', 'closeTimeoutMs'].includes(k))) throw Error('Invalid HaptX common-device bounds');
  const backendCloseMs = host.api.runtime.closeTimeoutMs;
  const commonCloseMs = device.closeTimeoutMs ?? backendCloseMs + 1000;
  if (backendCloseMs > 28000 || commonCloseMs < backendCloseMs + 500) throw Error('Common cleanup must exceed the backend budget');
  haptxRosDevice({ ...device, closeTimeoutMs: commonCloseMs, host, sourceId: c.sourceId, bindings: c.bindings });
  return { ...c, device: { ...device, closeTimeoutMs: commonCloseMs } };
}
/** Trusted server registry snapshot. Remote requests cannot retarget ROS or install/select native code. */
export function haptxRosServerModule(config) {
  const c = checked(config), moduleUrl = new URL(import.meta.url);
  moduleUrl.searchParams.set('config', new TextDecoder().decode(encodeHealthWire(c, limits)));
  return Object.freeze({
    moduleUrl,
    // Domain-wide:overlapping topic subsets/subjects cannot evade ownership through another label.
    resourceKeys: Object.freeze({ glove: `haptx:ros2:domain:${c.host.domainId}` }),
    cleanupTimeoutMs: c.device.closeTimeoutMs + 2000,
    timeoutMs: Math.min(300000, (c.host.startupTimeoutMs ?? 60000) + c.device.closeTimeoutMs + 1000),
  });
}
export function createDevices() {
  const text = new URL(import.meta.url).searchParams.get('config');
  if (!text) throw Error('Use haptxRosServerModule with trusted host configuration');
  const c = checked(decodeHealthWire(text, limits)), host = createHaptxRosHost(c.host);
  const device = haptxRosDevice({ ...c.device, host, sourceId: c.sourceId, bindings: c.bindings });
  const supervised = {
    ...device,
    async disconnect(context) {
      await device.disconnect(context);
      if (device.api.lastCloseResult?.forced === true || host.api.lastCloseResult?.forced === true || host.api.stats().owned) throw Object.assign(Error('HaptX cleanup unconfirmed'), { code: 'source' });
    },
  };
  return { glove: exposeHealthDevice(supervised, undefined) };
}
