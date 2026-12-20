import type {Ads131m08Packet,FreeEegPacket,CognixionPacket,Max3010xPacket,Mpu6050Packet,EnvironmentPacket,BlueberryPacket} from './models.js';
import { arrays, bytes, exact, int24, packet, uint24, view, type DecoderSettings, type DeviceBytes, type DevicePacket } from './types.js';
const eegKeys = (n: number) => Array.from({ length: n }, (_, i) => `eeg${i + 1}`);
const axes = ['ax', 'ay', 'az', 'gx', 'gy', 'gz'];

const numeric = (value: string) => value.trim() !== '' && Number.isFinite(Number(value));

export function decodeText(input: DeviceBytes, kind: 'hegduino' | 'statechanger' | 'arduino-ads' | 'espruino'): DevicePacket[] {
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes(input)).replace(/\r?\n$/, ''), parts = text.split(kind === 'arduino-ads' ? /[|,\t]/ : '|');
  const log = () => [{ ...packet(input, kind), kind: 'log' as const, text }];
  if (kind === 'espruino') return log();
  const count = parts.length, valid = parts.every(numeric);
  if (!valid || (kind === 'hegduino' ? ![3, 4, 5, 6].includes(count) : kind === 'statechanger' ? count !== 10 : count !== 8)) return log();
  const values = parts.map(Number), short = kind === 'hegduino' && count === 3;
  const keys = kind === 'arduino-ads' ? eegKeys(8) : kind === 'statechanger' ? ['left.red', 'left.infrared', 'left.heg', 'center.red', 'center.infrared', 'center.heg', 'right.red', 'right.infrared', 'right.heg'] : ['red', 'infrared', 'heg', 'ambient', 'temperature'].slice(0, short ? 3 : count - 1);
  const timed = kind !== 'arduino-ads' && !short;
  const result = packet(input, kind, Object.fromEntries(keys.map((k, i) => [k, Float64Array.of(values[i + (timed ? 1 : 0)])])), { format: short ? 'short-3-fields' : 'full' });
  if (timed) result.deviceTime = { value: values[0], unit: 'firmware-native' };
  return [result];
}
