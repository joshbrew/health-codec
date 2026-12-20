import type { FreeEegPacket } from '../../local/devices/models.js';
import { arrays, exact, int24, packet, type DeviceBytes, type DevicePacket } from '../../local/devices/types.js';
const eegKeys = (n: number) => Array.from({ length: n }, (_, i) => `eeg${i + 1}`);
const axes = ['ax', 'ay', 'az', 'gx', 'gy', 'gz'];

export function decodeFreeEeg<C extends 16|32|128>(input:DeviceBytes,channels:C):FreeEegPacket<C>[];

export function decodeFreeEeg(input: DeviceBytes, channels: 16 | 32 | 128): DevicePacket[] {
  const v = exact(input, 1 + channels * 3 + 12), samples = arrays([...eegKeys(channels), ...axes], 1);
  for (let c = 0; c < channels; c++) samples[`eeg${c + 1}`][0] = int24(v, 1 + c * 3);
  for (let a = 0; a < axes.length; a++) samples[axes[a]][0] = v.getInt16(1 + channels * 3 + a * 2);
  return [{ ...packet(input, `freeeeg${channels}`, samples, { imu: 'native-counts', calibrationRequired: true }), counter: v.getUint8(0), nominalSampleRateHz: channels === 32 ? 512 : 250 }];
}
