import { bytes, packet, view, type DeviceBytes, type DevicePacket } from '../../local/devices/types.js';
import { peanutFields } from './fields.js';
export { peanutFields } from './fields.js';

/** Peanut's custom protocol-3 uses code + fixed-width value, NOT ThinkGear TLV lengths. */
export function decodePeanut(input: DeviceBytes): DevicePacket[] {
  if (input.byteLength > 4096) throw new RangeError('Peanut payload exceeds limit');
  const data = bytes(input), v = view(input), fields: { code: number; key: string; values: number[] }[] = [];
  let at = 0;
  while (at < data.length) {
    const code = data[at++], field = peanutFields[code];
    if (!field) return [{ ...packet(input, 'peanut-unrecognized'), kind: 'unknown', metadata: { fields, unparsedOffset: at - 1, reason: 'Unknown code has no declared length; do not scan its payload for plausible codes' } }];
    if (at + field.bytes > data.length) throw new RangeError(`Truncated Peanut ${field.key}`);
    const values: number[] = [];
    if (field.bytes === 1) values.push(data[at]);
    else {
      let start = 0; if (code === 0xb6) { values.push(data[at]); start = 1; }
      for (let i = start; i < field.bytes; i += 4) values.push(v.getInt32(at + i, true));
    }
    fields.push({ code, key: field.key, values }); at += field.bytes;
  }
  const result = packet(input, 'peanut', undefined, { fields });
  result.kind = 'samples'; result.samples = {}; result.units = {};
  for (const f of fields) {
    // Repeated codes remain distinct in fields; values are never silently overwritten.
    if (fields.filter(other => other.key === f.key).length !== 1) continue;
    for (let i = 0; i < f.values.length; i++) { const key = f.values.length === 1 ? f.key : `${f.key}.${i}`; result.samples[key] = Float64Array.of(f.values[i]); result.units[key] = 'count'; }
  }
  return [result];
}
