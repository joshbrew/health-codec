import { validateBlock, type SignalBlock } from '../../processing/block.js';
import type { DeviceReading } from './client.js';
export interface DeviceSignalTiming {
  /** Explicit per-signal sequence, configured actual rate, and caller-verified start time/clock domain. */
  sequence: number; sampleRateHz: number; startTimeMs: number; clockId: string;
  channels: readonly { key: string; unit?: string; scale?: number; offset?: number }[];
}
/** Selected uniformly sampled group only. Receipt time and a nominal rate are not clock synchronization. */
export function deviceReadingToSignalBlock(reading: DeviceReading, timing: DeviceSignalTiming): SignalBlock {
  if (reading.packet.kind !== 'samples' || !reading.packet.samples) throw new TypeError('Expected a decoded sample packet');
  const channels = timing.channels.map(({ key, unit, scale = 1, offset = 0 }) => {
    const input = reading.packet.samples![key]; if (!input) throw new TypeError(`Missing signal channel: ${key}`);
    if (!Number.isFinite(scale) || !Number.isFinite(offset)) throw new RangeError('Calibration must be finite');
    if ((scale !== 1 || offset !== 0) && !unit) throw new TypeError('Calibrated channels require an explicit output unit');
    return { key, unit: unit ?? reading.packet.units?.[key] ?? 'count', values: Float64Array.from(input, n => n * scale + offset) };
  });
  const block: SignalBlock = { source: reading.source, streamId: `${reading.profileId}/${reading.stream}/${reading.packet.stream}`, sequence: timing.sequence, sampleRateHz: timing.sampleRateHz, startTimeMs: timing.startTimeMs, clockId: timing.clockId, channels };
  validateBlock(block); return block;
}
