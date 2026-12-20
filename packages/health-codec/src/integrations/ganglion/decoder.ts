import { arrays, bytes, exact, int24, packet, view, type DecoderSettings, type DeviceDecoder } from '../../local/devices/types.js';

function unpack(v: DataView, width: number): number[] {
  const values: number[] = [];
  for (let i = 0; i < 8; i++) {
    let n = 0;
    for (let bit = 0; bit < width; bit++) { const at = i * width + bit; n = n * 2 + ((v.getUint8(1 + (at >> 3)) >> (7 - at % 8)) & 1); }
    values.push(n & 1 ? n - 2 ** width : n);
  }
  return values;
}

/** Firmware revisions use incompatible packing; callers must declare the observed firmware family. */
export function createGanglionDecoder(settings: DecoderSettings): DeviceDecoder {
  const mode = settings.ganglionMode;
  if (mode !== 'legacy-delta' && mode !== 'msb-absolute') throw new TypeError('ganglionMode is required; never auto-detect incompatible firmware');
  let reference: number[] | undefined, last: number | undefined, lastWidth: number | undefined;
  const reset = () => { reference = undefined; last = lastWidth = undefined; };
  return { reset, decode(input) {
    if (input.byteLength < 1 || input.byteLength > 20) { reset(); throw new RangeError('Ganglion packet must be 1..20 bytes'); }
    const v = view(input), id = v.getUint8(0);
    if (id >= 201) {
      reset(); const p = packet(input, id <= 205 ? 'ganglion-impedance' : 'ganglion-log');
      p.text = new TextDecoder().decode(bytes(input).subarray(1)).replace(/\0+$/, '');
      if (id <= 205) {
        p.metadata.channel = id === 205 ? 'reference' : id - 200;
        const match = /^\s*(\d+)Z?\s*$/.exec(p.text); p.metadata.ohms = match ? Number(match[1]) : null;
      } else { p.kind = id === 206 || id === 207 ? 'log' : 'unknown'; p.metadata.messageComplete = id === 207; }
      return [p];
    }
    exact(input, 20);
    const samples = arrays(['eeg1', 'eeg2', 'eeg3', 'eeg4'], mode === 'legacy-delta' && id === 0 ? 1 : 2);
    if (mode === 'legacy-delta' && id === 0) {
      reference = Array.from({ length: 4 }, (_, c) => int24(v, 1 + c * 3));
      for (let c = 0; c < 4; c++) samples[`eeg${c + 1}`][0] = reference[c];
      last = 0; lastWidth = undefined;
      return [{ ...packet(input, 'ganglion-eeg', samples, { mode, reference: true }), counter: id, nominalSampleRateHz: 200 }];
    }
    const width = mode === 'legacy-delta' ? id <= 100 ? 18 : 19 : id < 100 ? 18 : 19;
    if (mode === 'msb-absolute' && id === 200) throw new RangeError('ID 200 is not an absolute-MSB packet');
    const index = width === 19 ? id - 100 : id;
    const contiguous = last === undefined || (mode === 'legacy-delta' ? index === last + 1 : index === (last + 1) % 100);
    const gap = !contiguous || lastWidth !== undefined && lastWidth !== width;
    const values = unpack(v, width);
    if (mode === 'legacy-delta' && (!reference || gap)) {
      reset(); const p = packet(input, 'ganglion-resync-required'); p.metadata.reason = 'Missing reference, changed compression or lost packet; waiting for ID 0'; p.metadata.packetId = id; return [p];
    }
    for (let s = 0; s < 2; s++) for (let c = 0; c < 4; c++) {
      const n = values[s * 4 + c];
      samples[`eeg${c + 1}`][s] = mode === 'legacy-delta' ? (reference![c] -= n) : (n & ~1) * 2 ** (24 - width);
    }
    last = index; lastWidth = width;
    const result = packet(input, 'ganglion-eeg', samples, { mode, width, gap, precision: mode === 'msb-absolute' ? `quantized-to-${2 ** (25 - width)}-adc-counts` : 'firmware-delta-counts' });
    result.counter = id; result.nominalSampleRateHz = 200;
    if (width === 18 && [1, 2, 3].includes(index % 10)) result.metadata.auxiliary = { kind: settings.ganglionAux ?? 'user', axis: ['x', 'y', 'z'][index % 10 - 1], value: v.getInt8(19), unit: 'count', updatedAtPacket: id };
    return [result];
  } };
}
