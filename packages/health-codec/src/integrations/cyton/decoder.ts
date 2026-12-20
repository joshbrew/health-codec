import type { CytonPacket } from '../../local/devices/models.js';
import { arrays, bytes, exact, int24, packet, type DeviceBytes, type DevicePacket } from '../../local/devices/types.js';

export function decodeCyton(input:DeviceBytes,daisy?:boolean):CytonPacket[];

export function decodeCyton(input: DeviceBytes, daisy = false): DevicePacket[] {
  const v = exact(input, 33), footer = v.getUint8(32), counter = v.getUint8(1);
  if (v.getUint8(0) !== 0xa0 || (footer & 0xf0) !== 0xc0) throw new RangeError('Invalid Cyton framing');
  const bank = daisy && counter % 2 === 0 ? 8 : 0;
  const samples = arrays(Array.from({ length: 8 }, (_, c) => `eeg${bank + c + 1}`), 1);
  for (let c = 0; c < 8; c++) samples[`eeg${bank + c + 1}`][0] = int24(v, 2 + c * 3);
  const result = packet(input, bank ? 'cyton-daisy-bank' : 'cyton-board-bank', samples, { packetType: footer & 15, aux: bytes(input).slice(26, 32), bank: bank / 8, firmwareAveraged: daisy, counterZeroMayBeStartupInvalid: daisy && counter === 0 });
  result.counter = counter; result.nominalSampleRateHz = daisy ? 125 : 250;
  if ((footer & 15) === 0) {
    for (let a = 0; a < 3; a++) { const key = ['ax', 'ay', 'az'][a]; result.samples![key] = Float64Array.of(v.getInt16(26 + a * 2)); result.units![key] = 'count'; }
  } else if ([3, 4, 5, 6].includes(footer & 15)) {
    result.deviceTime = { value: v.getUint32(28), unit: 'ms' };
    result.metadata.auxPrefix = bytes(input).slice(26, 28);
  }
  return [result];
}

/** Pair adjacent odd board / even Daisy banks; never interpolate or imply simultaneous sampling. */
export function createDaisyPairer() {
  let board: DevicePacket | undefined;
  return {
    reset() { board = undefined; },
    push(p: DevicePacket): DevicePacket | undefined {
      if (!p.samples || p.counter === undefined) throw new TypeError('Expected a Cyton bank packet');
      if (p.counter % 2) { board = p; return; }
      const first = board; board = undefined;
      if (!first || (first.counter! + 1) % 256 !== p.counter) return;
      return { ...packet(new Uint8Array([...first.raw, ...p.raw]), 'cyton-daisy-pair', Object.fromEntries([...Object.entries(first.samples!), ...Object.entries(p.samples)].filter(([k]) => k.startsWith('eeg')))), counter: p.counter, nominalSampleRateHz: 125,
        metadata: { bankCounters: [first.counter, p.counter], bankDeviceTimes: [first.deviceTime, p.deviceTime], timing: 'adjacent-firmware-averaged-banks', auxiliaryPackets: [first.metadata, p.metadata] } };
    }
  };
}
