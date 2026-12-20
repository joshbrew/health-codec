import { createHash } from 'node:crypto';
import { decodeHealthWire, encodeHealthWire } from 'health-codec/rpc/wire';
import { exposeHealthDevice } from '../../server.mjs';
import { requiredHealthResources, withRequiredHealthResources } from '../../server/resource-policy.mjs';
import { nativeList, nativeObject } from '../../transports/process/native-validation.mjs';
import { ultraleapHapticsDevice } from './device.mjs';
import { snapshotUltraleapHapticsOptions } from './options.mjs';

const configLimits = { maxBytes: 65536, maxNodes: 4096, maxDepth: 20 };
const deviceFields = [
  'pythonExecutable', 'libraryPath', 'profile', 'selection', 'mode',
  'historyMode', 'historyCapacity', 'stringLimitBytes', 'timeoutMs',
  'closeTimeoutMs', 'leaseMs',
];
const invalid = () => new TypeError('Invalid trusted Ultraleap server configuration');
const fields = (value, keys) => nativeObject(value, keys, TypeError, true);
const validId = (value) =>
  typeof value === 'string' && value.length > 0 && value.length <= 256 &&
  !/[\x00-\x1f\x7f]/.test(value) && Buffer.from(value).toString('utf8') === value;

function snapshot(input) {
  try {
    const { device: supplied, audience: pairs, resourceId } = fields(input, ['device', 'audience', 'resourceId']);
    if (!validId(resourceId)) throw invalid();
    const { signal, ...device } = snapshotUltraleapHapticsOptions(fields(supplied, deviceFields));
    // Consume reads alter SDK history. All remote reads use the peek route.
    if (device.historyMode !== 'peek') throw invalid();
    const seen = new Set();
    const audience = nativeList(pairs, 1, 64, TypeError).map((pair) => {
      const { subject, targetUserId } = fields(pair, ['subject', 'targetUserId']);
      if (!validId(subject) || !validId(targetUserId)) throw invalid();
      const key = subject + '\0' + targetUserId;
      if (seen.has(key)) throw invalid();
      seen.add(key);
      return { subject, targetUserId };
    });
    const resourceKey = 'ultraleap-haptics:resource:' + createHash('sha256').update(resourceId).digest('hex');
    return { config: { device, audience, resourceId }, resourceKey };
  } catch {
    throw invalid();
  }
}

/** Create an inert, data-only registry for one host-selected monitor. */
export function ultraleapHapticsServerModule(input) {
  const { config, resourceKey } = snapshot(input);
  const resourceKeys = Object.freeze({ device: resourceKey });
  const url = new URL(import.meta.url);
  url.searchParams.set('config', new TextDecoder().decode(encodeHealthWire(config, configLimits)));
  return Object.freeze({
    moduleUrl: withRequiredHealthResources(url, resourceKeys),
    resourceKeys,
    cleanupTimeoutMs: config.device.closeTimeoutMs + 2000,
    timeoutMs: Math.min(300000, Math.max(30000, config.device.timeoutMs + 1000)),
  });
}

/** Worker entry for a trusted registry URL and the authenticated session grant. */
export function createDevices(context) {
  const url = new URL(import.meta.url);
  const values = url.searchParams.getAll('config');
  if (values.length !== 1) throw invalid();
  const { config, resourceKey } = snapshot(decodeHealthWire(values[0], configLimits));
  const required = requiredHealthResources(url);
  if (!required || Object.keys(required).length !== 1 || required.device !== resourceKey) throw invalid();
  if (!config.audience.some(({ subject, targetUserId }) =>
    subject === context.subject && targetUserId === context.targetUserId)) {
    return Object.create(null);
  }
  return {
    device: exposeHealthDevice(ultraleapHapticsDevice(config.device), undefined, { commands: ['status'] }),
  };
}
