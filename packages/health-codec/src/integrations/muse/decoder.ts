import type { MusePacket } from '../../local/devices/models.js';
import { bytes, exact, packet, uint24, view, type DeviceBytes, type DeviceDecoder, type DevicePacket } from '../../local/devices/types.js';

export type MuseStream = 'eeg0' | 'eeg1' | 'eeg2' | 'eeg3' | 'eeg4' | 'ppg0' | 'ppg1' | 'ppg2' | 'accelerometer' | 'gyroscope' | 'telemetry' | 'control';

export function decodeMuse<S extends MuseStream>(input:DeviceBytes,stream:S):MusePacket<S>[];

export function decodeMuse(input: DeviceBytes, stream: MuseStream): DevicePacket[] {
  const v = view(input);
  if (stream === 'control') {
    if (v.byteLength < 1 || v.getUint8(0) > v.byteLength - 1) throw new RangeError('Invalid Muse control fragment length');
    return [{ ...packet(input, 'muse-control'), kind: 'log', text: new TextDecoder('utf-8', { fatal: true }).decode(bytes(input).subarray(1, 1 + v.getUint8(0))), metadata: { fragment: true, padding: bytes(input).slice(1 + v.getUint8(0)) } }];
  }
  exact(input, stream === 'telemetry' ? 10 : 20);
  const samples: Record<string, Float64Array> = {}, units: Record<string, string> = {};
  if (stream.startsWith('eeg')) {
    const key = ['TP9', 'AF7', 'AF8', 'TP10', 'AUX'][Number(stream.slice(3))];
    if (!key) throw new TypeError('Invalid Muse electrode');
    samples[key] = new Float64Array(12); units[key] = 'count-offset2048';
    for (let i = 0; i < 6; i++) { const at = 2 + i * 3, n = uint24(v, at); samples[key][i * 2] = (n >> 12) - 2048; samples[key][i * 2 + 1] = (n & 4095) - 2048; }
  } else if (stream.startsWith('ppg')) {
    const key = ['ambient', 'infrared', 'red'][Number(stream.slice(3))];
    if (!key) throw new TypeError('Invalid Muse PPG channel');
    samples[key] = Float64Array.from({ length: 6 }, (_, i) => uint24(v, 2 + i * 3)); units[key] = 'count';
  } else if (stream === 'accelerometer' || stream === 'gyroscope') {
    for (let a = 0; a < 3; a++) { const key = ['x', 'y', 'z'][a]; samples[key] = Float64Array.from({ length: 3 }, (_, s) => v.getInt16(2 + s * 6 + a * 2)); units[key] = 'count'; }
  } else if (stream === 'telemetry') {
    return [{ ...packet(input, 'muse-telemetry'), counter: v.getUint16(0), metadata: { batteryRaw: v.getUint16(2), batteryPercent: v.getUint16(2) / 512, fuelGaugeRaw: v.getUint16(4), fuelGaugeMillivolts: v.getUint16(4) * 2.2, unknownWord: v.getUint16(6), temperatureRaw: v.getUint16(8) } }];
  } else throw new TypeError('Unsupported Muse stream');
  return [{ ...packet(input, `muse-${stream}`, samples, { calibration: stream.startsWith('eeg') ? { microvoltsPerCount: 0.48828125 } : stream === 'accelerometer' ? { gPerCount: 0.0000610352 } : stream === 'gyroscope' ? { degreesPerSecondPerCount: 0.0074768 } : undefined }), units, counter: v.getUint16(0), nominalSampleRateHz: stream.startsWith('eeg') ? 256 : stream.startsWith('ppg') ? 64 : 52 }];
}

export function encodeMuseCommand(command: string): Uint8Array {
  if (!/^[\x20-\x7e]{1,18}$/.test(command)) throw new TypeError('Muse command must be 1..18 printable ASCII characters');
  const result = new TextEncoder().encode(` ${command}\n`); result[0] = result.length - 1; return result;
}

/** Bounded JSON reassembly for Muse control fragments; braces inside strings are ordinary text. */
export function createMuseControlDecoder(): DeviceDecoder {
  let text = '', depth = 0, quoted = false, escaped = false;
  const reset = () => { text = ''; depth = 0; quoted = escaped = false; };
  return { reset, decode(input) {
    const result = decodeMuse(input, 'control')[0], messages: unknown[] = [];
    for (const character of result.text!) {
      if (!text && character !== '{') continue;
      text += character;
      if (text.length > 4096) { reset(); throw new RangeError('Muse control message exceeds 4096 characters'); }
      if (quoted) { if (escaped) escaped = false; else if (character === '\\') escaped = true; else if (character === '"') quoted = false; }
      else if (character === '"') quoted = true;
      else if (character === '{' || character === '[') { if (++depth > 32) { reset(); throw new RangeError('Muse control nesting exceeds limit'); } }
      else if (character === '}' || character === ']') {
        if (--depth === 0) {
          const complete = text; reset();
          try { messages.push(JSON.parse(complete)); } catch { messages.push({ malformedJson: complete }); }
        }
      }
    }
    result.metadata.messages = messages; result.metadata.bufferedCharacters = text.length;
    return [result];
  } };
}
