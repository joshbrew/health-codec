import { nativeInteger, nativeList } from '../../transports/process/native-validation.mjs';
import { fields, failure, freezeStructure, WeartTcpError } from './options.mjs';

export const globalTypes = ['StartFromClient', 'StopFromClient', 'StartCalibration', 'StopCalibration', 'RAW_DATA_ON', 'RAW_DATA_OFF', 'exit', 'disconnect'];
export const enablingTypes = new Map([['StartFromClient', 'StopFromClient'], ['StartCalibration', 'StopCalibration'], ['RAW_DATA_ON', 'RAW_DATA_OFF']]);
const integer = (n, min, max) => nativeInteger(n, min, max, WeartTcpError);
function number(n, min = -Number.MAX_VALUE, max = Number.MAX_VALUE) {
  if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max) throw failure('input');
  return n;
}
function vector(v, min = -Number.MAX_VALUE) { return nativeList(v, 3, 3, WeartTcpError).map(n => number(n, min)); }
function textureId(n) { integer(n, 0, 255); if (n > 21 && n !== 255) throw failure('input');return n; }
/** Host permission/scale envelope,not a claim about physical units or exposure safety. */
export function snapshotControls(input) {
  const o = fields(input, ['exclusiveEndpoint', 'output', 'globalCommands', 'maxStatusAgeMs', 'statusPollMs', 'keepaliveTimeoutMs']);
  if (o.exclusiveEndpoint !== true) throw failure('input');
  const out = { exclusiveEndpoint: true,
    maxStatusAgeMs: integer(o.maxStatusAgeMs === undefined ? 2000 : o.maxStatusAgeMs, 100, 60000),
    statusPollMs: integer(o.statusPollMs === undefined ? 500 : o.statusPollMs, 25, 10000),
    keepaliveTimeoutMs: integer(o.keepaliveTimeoutMs === undefined ? 5000 : o.keepaliveTimeoutMs, 100, 60000),
    globalCommands: o.globalCommands === undefined ? [] : nativeList(o.globalCommands, 0, globalTypes.length, WeartTcpError),
  };
  if (out.statusPollMs * 2 > out.maxStatusAgeMs || new Set(out.globalCommands).size !== out.globalCommands.length || out.globalCommands.some(k => !globalTypes.includes(k))) throw failure('input');
  if (o.output !== undefined) {
    const p = fields(o.output, ['maxHoldMs', 'force', 'temperature', 'texture']), output = { maxHoldMs: integer(p.maxHoldMs, 1, 60000) };
    if (p.force !== undefined) { const f = fields(p.force, ['maxAbs']);output.force = { maxAbs: vector(f.maxAbs, 0) }; }
    if (p.temperature !== undefined) {
      const t = fields(p.temperature, ['minLevel', 'maxLevel']);number(t.minLevel, 0, 1);number(t.maxLevel, t.minLevel, 1);output.temperature = { ...t };
    }
    if (p.texture !== undefined) {
      const t = fields(p.texture, ['materials', 'maxAbsVelocity', 'maxVolume']), materials = nativeList(t.materials, 1, 23, WeartTcpError).map(textureId);
      if (new Set(materials).size !== materials.length) throw failure('input');
      output.texture = { materials, maxAbsVelocity: vector(t.maxAbsVelocity, 0), maxVolume: number(t.maxVolume, 0, 100) };
    }
    if (!output.force && !output.temperature && !output.texture) throw failure('input');
    out.output = output;
  }
  if (!out.output && !out.globalCommands.length) throw failure('input');
  return freezeStructure(out);
}
export function snapshotOutput(input, selected, policy) {
  const r = fields(input, ['holdMs', 'commands']);
  if (!policy?.output) throw failure('unsupported');
  const holdMs = integer(r.holdMs, 1, policy.output.maxHoldMs),
    points = selected.model === 'g1' ? ['THUMB', 'INDEX', 'MIDDLE', 'PALM'] : ['THUMB', 'INDEX', 'MIDDLE', 'ANNULAR', 'PINKY', 'PALM'],
    seen = new Set(), commands = nativeList(r.commands, 1, points.length * 3, WeartTcpError).map(command => {
      const c = fields(command, ['type', 'point', 'force', 'level', 'index', 'velocity', 'volume']);
      if (!points.includes(c.point) || !['force', 'temperature', 'texture'].includes(c.type)) throw failure('input');
      const key = c.type + '/' + c.point;if (seen.has(key)) throw failure('input');seen.add(key);
      const limits = policy.output[c.type];if (!limits) throw failure('unsupported');
      if (c.type === 'force') {
        fields(command, ['type', 'point', 'force']);const force = vector(c.force);
        if (force.some((n, i) => Math.abs(n) > limits.maxAbs[i])) throw failure('input');
        return { type: c.type, point: c.point, force };
      }
      if (c.type === 'temperature') {
        fields(command, ['type', 'point', 'level']);return { type: c.type, point: c.point, level: number(c.level, limits.minLevel, limits.maxLevel) };
      }
      fields(command, ['type', 'point', 'index', 'velocity', 'volume']);const index = textureId(c.index), velocity = vector(c.velocity);
      if (!limits.materials.includes(index) || velocity.some((n, i) => Math.abs(n) > limits.maxAbsVelocity[i])) throw failure('input');
      return { type: c.type, point: c.point, index, velocity, volume: number(c.volume, 0, limits.maxVolume) };
    });
  return freezeStructure({ holdMs, commands });
}
export function snapshotGlobal(input, policy) {
  const r = fields(input, ['type', 'tracking', 'clientType', 'clientVersion', 'ts']);
  if (!globalTypes.includes(r.type)) throw failure('input');
  if (r.type === 'StartFromClient') {
    if (r.tracking === 'DEFAULT') fields(input, ['type', 'tracking']);
    else {
      fields(input, ['type', 'tracking', 'clientType', 'clientVersion']);
      if (r.tracking !== 'WEART_HAND' || [r.clientType, r.clientVersion].some(v => typeof v !== 'string' || !/^[A-Za-z0-9_.-]{1,128}$/.test(v))) throw failure('input');
    }
  } else if (r.type === 'RAW_DATA_ON' || r.type === 'RAW_DATA_OFF') { fields(input, ['type', 'ts']);integer(r.ts, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER); }
  else fields(input, ['type']);
  const implicitStop = [...enablingTypes].some(([start, stop]) => r.type === stop && policy?.globalCommands.includes(start));
  if (!policy || (!policy.globalCommands.includes(r.type) && !implicitStop)) throw failure('unsupported');
  return freezeStructure({ ...r });
}
