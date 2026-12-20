import type { BlueberryPacket } from '../../local/devices/models.js';
import { bytes, exact, packet, type DeviceBytes, type DevicePacket } from '../../local/devices/types.js';

export function decodeBlueberry<S extends string='blueberry'>(input:DeviceBytes,stream?:S):BlueberryPacket<S>[];

export function decodeBlueberry(input: DeviceBytes, stream = 'blueberry'): DevicePacket[] {
  const v = exact(input, 14), red = v.getInt32(2), ir = v.getInt32(6), ir2 = v.getInt32(10), denominator = (ir + ir2) / 2;
  const result = packet(input, stream, { red: Float64Array.of(red), infrared: Float64Array.of(ir), infrared2: Float64Array.of(ir2) }, { prefix: bytes(input).slice(0, 2), ratio: denominator === 0 ? null : red / denominator, ratioValid: denominator !== 0 });
  return [{ ...result, nominalSampleRateHz: 40 }];
}
