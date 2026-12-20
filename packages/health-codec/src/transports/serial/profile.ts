import { integer, positive } from '../../processing/filters.js';
import { readInt24 } from '../../processing/tools.js';
export interface SerialFrameCodec {
  frameBytes: number;
  sampleRateHz: number;
  channels: readonly { key: string; unit: string }[];
  /** Decode one fixed-size frame directly into a batch; do not retain view/output references. */
  decodeFrame(view: DataView, offset: number, output: Float64Array[], sampleIndex: number): void;
}
export interface SerialProfile { create(settings: any): SerialFrameCodec }
export interface InterleavedSettings {
  sampleRateHz: number;
  channels: readonly { key: string; unit: string }[];
  format: 'int16' | 'int24' | 'float32';
  littleEndian: boolean;
}
/** Explicitly configured, headerless fixed-width frames. Does not pretend to decode vendor protocols. */
export const interleavedProfile: SerialProfile = {
  create(settings: InterleavedSettings) {
    positive(settings.sampleRateHz, 'sampleRateHz'); integer(settings.channels.length, 1, 256, 'channels');
    if (typeof settings.littleEndian !== 'boolean') throw new TypeError('littleEndian must be explicit');
    const bytes = settings.format === 'int16' ? 2 : settings.format === 'int24' ? 3 : settings.format === 'float32' ? 4 : 0;
    if (!bytes) throw new TypeError('Unsupported raw serial sample format');
    const little = settings.littleEndian, count = settings.channels.length, format = settings.format;
    const channels = settings.channels.map(c => ({ key: c.key, unit: c.unit }));
    return { frameBytes: bytes * count, sampleRateHz: settings.sampleRateHz, channels,
      decodeFrame(view, offset, output, index) {
        for (let ch = 0; ch < count; ch++) {
          const at = offset + ch * bytes;
          output[ch][index] = format === 'int16' ? view.getInt16(at, little) : format === 'int24' ? readInt24(view, at, little) : view.getFloat32(at, little);
        }
      }
    };
  }
};
export const serialProfiles: Readonly<Record<string, SerialProfile>> = Object.freeze({ interleaved: interleavedProfile });
