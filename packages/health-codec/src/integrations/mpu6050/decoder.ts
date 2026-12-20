import type { Mpu6050Packet } from '../../local/devices/models.js';
import { arrays, exact, packet, type DeviceBytes, type DevicePacket } from '../../local/devices/types.js';

const axes = ['ax', 'ay', 'az', 'gx', 'gy', 'gz'];

export function decodeMpu6050(input: DeviceBytes): Mpu6050Packet[];

export function decodeMpu6050(input: DeviceBytes): DevicePacket[] {
  const v = exact(input, 243), samples = arrays(axes, 20);
  for (let s = 0; s < 20; s++) for (let a = 0; a < 6; a++) samples[axes[a]][s] = v.getInt16(1 + s * 12 + a * 2);
  return [{ ...packet(input, 'mpu6050', samples, { temperatureRaw: v.getInt16(241), rangeRequired: true }), counter: v.getUint8(0), nominalSampleRateHz: 100 }];
}
