export type BitalinoChannel = 0 | 1 | 2 | 3 | 4 | 5;
export type BitalinoModel = 'bitalino-1' | 'bitalino-2' | 'bitalino-52';
export class BitalinoError extends Error {
  constructor(readonly code: 'input' | 'crc' | 'closed' | 'busy' | 'aborted' | 'deadline' | 'transport' | 'capacity' | 'unsupported' | 'discontinuity' | 'ownership') { super(`BITalino ${code}`);this.name = 'BitalinoError'; }
}
/** Hardware mask order, always ascending. Sensor labels/physical units are not inferred from connector IDs. */
export function bitalinoChannels(input: readonly BitalinoChannel[]): BitalinoChannel[] {
  if (!Array.isArray(input) || !input.length || input.length > 6 || new Set(input).size !== input.length || input.some(n => !Number.isInteger(n) || n < 0 || n > 5)) throw new BitalinoError('input');
  return [...input].sort((a, b) => a - b);
}
// Polynomial remainders for x^4+x+1. A nibble transition avoids per-bit work on the hot path.
const crcTransition = Uint8Array.from({ length: 16 }, (_, n) => { let word = n << 4;for (let bit = 7; bit >= 4; bit--) if (word & 1 << bit) word ^= 0x13 << (bit - 4);return word; });
/** BITalino CRC-4 with the final CRC nibble treated as zero. Entire payload is checked, including padding/digital/counter bits. */
export function bitalinoCrc(bytes: Uint8Array): number {
  if (!(bytes instanceof Uint8Array) || !bytes.length || bytes.length > 65536 || !(bytes.buffer instanceof ArrayBuffer)) throw new BitalinoError('input');
  let r = 0;for (let i = 0; i < bytes.length; i++) { r = crcTransition[r] ^ bytes[i] >> 4;r = crcTransition[r] ^ (i === bytes.length - 1 ? 0 : bytes[i] & 15); }return r;
}
export interface BitalinoFrame {
  readonly sequence: number;
  /** Four native digital bits in I/O order; do not infer that all are inputs on every model. */
  readonly digital: readonly [number, number, number, number];
  readonly analog: readonly { readonly channel: BitalinoChannel; readonly resolutionBits: 10 | 6; readonly count: number }[];
  readonly raw: Uint8Array;
}
/** Compile one selected wire layout. First four packed analog values are 10-bit; the fifth/sixth are 6-bit.
 * Sparse masks still follow the firmware's selected-channel order; connector number alone does not determine packed resolution.
 */
export function createBitalinoDecoder(input: readonly BitalinoChannel[]) {
  const channels = bitalinoChannels(input), bits = channels.map((_, i) => i < 4 ? 10 as const : 6 as const);
  const frameBytes = Math.ceil((12 + bits.reduce<number>((sum, value) => sum + value, 0)) / 8);
  const writeFrame = (frame: Uint8Array, analog: readonly Uint16Array[], digital: readonly Uint8Array[], sequences: Uint8Array, index: number) => {
    if (!(frame instanceof Uint8Array) || frame.length !== frameBytes || !(frame.buffer instanceof ArrayBuffer)) throw new BitalinoError('input');
    if (!Number.isInteger(index) || index < 0 || !(sequences instanceof Uint8Array) || !(sequences.buffer instanceof ArrayBuffer) || index >= sequences.length || !Array.isArray(analog) || analog.length !== channels.length || analog.some(v => !(v instanceof Uint16Array) || !(v.buffer instanceof ArrayBuffer) || index >= v.length) || !Array.isArray(digital) || digital.length !== 4 || digital.some(v => !(v instanceof Uint8Array) || !(v.buffer instanceof ArrayBuffer) || index >= v.length)) throw new BitalinoError('input');
    if (bitalinoCrc(frame) !== (frame[frameBytes - 1] & 15)) throw new BitalinoError('crc');
    const sequence = frame[frameBytes - 1] >> 4;sequences[index] = sequence;
    for (let i = 0; i < 4; i++) digital[i][index] = frame[frameBytes - 2] >> (7 - i) & 1;
    let byte = frameBytes - 2, bit = 3;
    for (let channel = 0; channel < channels.length; channel++) {
      let value = 0;
      for (let n = 0; n < bits[channel]; n++) { value = value * 2 + (frame[byte] >> bit & 1);if (--bit < 0) { byte--;bit = 7; } }
      analog[channel][index] = value;
    }
    return sequence;
  };
  return Object.freeze({ channels: Object.freeze(channels), resolutionBits: Object.freeze(bits), frameBytes,
    /** Internal/batch fast path: caller supplies correctly sized output arrays; no per-sample array/object allocation. */
    writeFrame,
    decodeFrame(frame: Uint8Array): BitalinoFrame {
      const analog = channels.map(() => new Uint16Array(1)), digital = Array.from({ length: 4 }, () => new Uint8Array(1)), sequences = new Uint8Array(1);
      const sequence = writeFrame(frame, analog, digital, sequences, 0);
      return { sequence, digital: digital.map(v => v[0]) as [number, number, number, number], analog: channels.map((channel, i) => ({ channel, resolutionBits: bits[i], count: analog[i][0] })), raw: frame.slice() };
    },
  });
}
export interface BitalinoState {
  readonly analogChannels: Uint16Array;
  readonly battery: number;
  readonly batteryThreshold: number;
  readonly digitalChannels: readonly [number, number, number, number];
  /** Preserved additional firmware byte on the 5.2 response; no undocumented meaning is invented. */
  readonly extra: Uint8Array;
  readonly raw: Uint8Array;
}
/** Idle state response: six little-endian ADC words, battery word, threshold and digital/CRC byte; 5.2 adds one byte before the final byte. */
export function decodeBitalinoState(bytes: Uint8Array, model: Exclude<BitalinoModel, 'bitalino-1'>): BitalinoState {
  const size = model === 'bitalino-52' ? 17 : model === 'bitalino-2' ? 16 : 0;
  if (!(bytes instanceof Uint8Array) || bytes.length !== size || !(bytes.buffer instanceof ArrayBuffer)) throw new BitalinoError('input');
  if (bitalinoCrc(bytes) !== (bytes[size - 1] & 15)) throw new BitalinoError('crc');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), analogChannels = Uint16Array.from({ length: 6 }, (_, i) => view.getUint16(i * 2, true));
  const battery = view.getUint16(12, true), batteryThreshold = bytes[14];
  if (analogChannels.some(v => v > 1023) || battery > 1023 || batteryThreshold > 63) throw new BitalinoError('input');
  return { analogChannels, battery, batteryThreshold, digitalChannels: [7, 6, 5, 4].map(bit => bytes[size - 1] >> bit & 1) as [number, number, number, number], extra: bytes.slice(15, size - 1), raw: bytes.slice() };
}
