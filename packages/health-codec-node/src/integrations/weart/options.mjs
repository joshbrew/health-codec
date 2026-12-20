import { isIP } from 'node:net';
import { nativeObject, nativeInteger } from '../../transports/process/native-validation.mjs';

export class WeartTcpError extends Error {
  constructor(code) {
    super('WEART TCP: ' + code);
    this.name = 'WeartTcpError';
    this.code = code;
  }
}
export const codes = new Set(['input', 'busy', 'aborted', 'deadline', 'transport', 'closed', 'capacity', 'format', 'truncated', 'identity', 'unsupported', 'state', 'quarantined']);
export const failure = code => new WeartTcpError(codes.has(code) ? code : 'transport');
const integer = (n, fallback, min, max) => nativeInteger(n === undefined ? fallback : n, min, max, WeartTcpError);
export const fields = (v, keys) => nativeObject(v, keys, WeartTcpError);
export const weartTcpOptionKeys = ['host', 'port', 'source', 'signal', 'connectTimeoutMs', 'readTimeoutMs', 'frameTimeoutMs', 'writeTimeoutMs', 'closeTimeoutMs', 'maxFrameBytes', 'maxChunkBytes', 'maxBufferedBytes', 'maxFramesPerRead'];
export function snapshotWeartEndpoint(input) {
  const o = fields(input, ['host', 'port']);
  let host = o.host === undefined ? '127.0.0.1' : o.host;
  if (typeof host !== 'string' || !isIP(host) || host.includes('%')) throw failure('input');
  if (isIP(host) === 6) host = new URL('http://[' + host + ']/').hostname.slice(1, -1);
  const mapped = /^::ffff:([a-f\d]{1,4}):([a-f\d]{1,4})$/.exec(host);
  if (mapped) {
    const high = parseInt(mapped[1], 16), low = parseInt(mapped[2], 16);
    host = [high >>> 8, high & 255, low >>> 8, low & 255].join('.');
  }
  return Object.freeze({ host, port: integer(o.port, 13031, 1, 65535) });
}
export function snapshotWeartTcp(input) {
  const o = fields(input, weartTcpOptionKeys), endpoint = snapshotWeartEndpoint(Object.fromEntries(['host', 'port'].filter(k => Object.hasOwn(o, k)).map(k => [k, o[k]])));
  const source = fields(o.source, ['targetUserId', 'connectionId', 'deviceId']);
  for (const k of ['targetUserId', 'connectionId', 'deviceId']) {
    const v = source[k];
    if (typeof v !== 'string' || !v.trim() || v.length > 256 || /[\x00-\x1f\x7f]/.test(v)) throw failure('input');
  }
  if (o.signal !== undefined && !(o.signal instanceof AbortSignal)) throw failure('input');
  const maxFrameBytes = integer(o.maxFrameBytes, 1048576, 1, 16777216),
    maxChunkBytes = integer(o.maxChunkBytes, 65536, 1, 1048576),
    maxBufferedBytes = integer(o.maxBufferedBytes, 1048576, 1024, 16777216);
  if (maxChunkBytes > maxBufferedBytes) throw failure('input');
  return Object.freeze({
    ...endpoint,
    source: Object.freeze({ ...source }), signal: o.signal,
    connectTimeoutMs: integer(o.connectTimeoutMs, 10000, 1, 300000),
    readTimeoutMs: integer(o.readTimeoutMs, 15000, 1, 300000),
    frameTimeoutMs: integer(o.frameTimeoutMs, 15000, 1, 300000),
    writeTimeoutMs: integer(o.writeTimeoutMs, 5000, 1, 300000),
    closeTimeoutMs: integer(o.closeTimeoutMs, 2000, 1, 30000),
    maxFrameBytes, maxChunkBytes, maxBufferedBytes,
    maxFramesPerRead: integer(o.maxFramesPerRead, 1024, 1, 16384),
  });
}
/** Query allowlist checked independently on both sides of the worker boundary. */
export function snapshotQuery(input) {
  const o = fields(input, ['type', 'ts']);
  if (!['MW_GET_STATUS', 'WA_GET_STATUS', 'DEVICES_GET_STATUS'].includes(o.type) || !Number.isSafeInteger(o.ts)) throw failure('input');
  return Object.freeze({ type: o.type, ts: o.ts });
}
export function freezeStructure(value) {
  if (!value || typeof value !== 'object' || ArrayBuffer.isView(value) || Object.isFrozen(value)) return value;
  for (const v of Object.values(value)) freezeStructure(v);
  return Object.freeze(value);
}
