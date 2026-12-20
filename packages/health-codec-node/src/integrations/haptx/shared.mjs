export class HaptxRosBackendError extends Error {
  constructor(code) {
    super(`HaptX ROS backend: ${code}`);
    this.name = 'HaptxRosBackendError';
    this.code = code;
  }
}
export const fail = code => { throw new HaptxRosBackendError(code); };
export const integer = (value, min, max) => {
  if (!Number.isSafeInteger(value) || value < min || value > max) fail('input');
  return value;
};
export function fields(value, names) {
  if (!value || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail('input');
  const result = Object.create(null);
  for (const key of Reflect.ownKeys(value)) {
    const d = Object.getOwnPropertyDescriptor(value, key);
    if (typeof key !== 'string' || !names.includes(key) || !d.enumerable || !('value' in d)) fail('input');
    result[key] = d.value;
  }
  return result;
}
export function topics(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 32) fail('input');
  const result = [];
  for (let i = 0; i < value.length; i++) {
    const d = Object.getOwnPropertyDescriptor(value, String(i));
    const topic = d && 'value' in d ? d.value : undefined;
    if (typeof topic !== 'string' || topic.length > 256 || !/^\/(?:[A-Za-z_][A-Za-z_0-9]*)(?:\/[A-Za-z_][A-Za-z_0-9]*)*$/.test(topic) || result.includes(topic)) fail('input');
    result.push(topic);
  }
  return result;
}
/** Canonical ROS2 RMW GID,24 bytes;never a topic label or caller assertion of provenance. */
export function haptxRosPublisherId(value) {
  if (!(value instanceof Uint8Array) && !Array.isArray(value)) fail('identity');
  if (value.length !== 24 || (ArrayBuffer.isView(value) && !(value.buffer instanceof ArrayBuffer))) fail('identity');
  let hex = '';
  for (let i = 0; i < 24; i++) {
    const d = Array.isArray(value) ? Object.getOwnPropertyDescriptor(value, String(i)) : undefined;
    const n = Array.isArray(value) ? d && 'value' in d ? d.value : undefined : value[i];
    if (!Number.isInteger(n) || n < 0 || n > 255) fail('identity');
    hex += n.toString(16).padStart(2, '0');
  }
  if (/^0+$/.test(hex)) fail('identity');
  return 'gid:' + hex;
}
