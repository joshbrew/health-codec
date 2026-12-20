import type { SignalBlock } from '../processing/index.js';
import { validateBridgeBatch } from './protocol.js';
import type { BridgeBatch } from './types.js';
const minSafeBigInt = BigInt(Number.MIN_SAFE_INTEGER);
const maxSafeBigInt = BigInt(Number.MAX_SAFE_INTEGER);
/** Explicit conversion, with original timestamps retained. No clocksync, dejitter or unsafe int64 rounding. */
export function bridgeBatchToSignalBlock(
  batch: BridgeBatch,
  options: { channels: readonly string[]; sampleRateHz: number; toleranceMs: number; originSeconds: number },
  /** Borrow timestamps when both views intentionally share ownership. Waveform buffers remain independent. */
  ownership: { shareTimestamps?: boolean } = {},
): SignalBlock & { bridge: { timestamps: Float64Array; originSeconds: number; native: BridgeBatch['native'] } } {
  validateBridgeBatch(batch);
  const {sampleRateHz,toleranceMs,originSeconds} = options;
  if (!Number.isFinite(originSeconds) || !Number.isFinite(sampleRateHz) || sampleRateHz <= 0 || !Number.isFinite(toleranceMs) || toleranceMs < 0 || toleranceMs > 500/sampleRateHz || !options.channels.length || new Set(options.channels).size !== options.channels.length) throw new Error('Invalid explicit bridge timing policy');
  const startTimeMs = (batch.timestamps[0]-originSeconds)*1000;
  if(!Number.isFinite(startTimeMs))throw new Error('Invalid bridge clock origin range');
  for (let i=0;i<batch.timestamps.length;i++) if ((i && batch.timestamps[i] <= batch.timestamps[i-1]) || Math.abs((batch.timestamps[i]-batch.timestamps[0])*1000-i*1000/sampleRateHz)>toleranceMs) throw new Error('Irregular bridge times require explicit resampling');
  const channels = options.channels.map(key => {
    const c = batch.channels.find(c => c.key === key);
    if (!c || !ArrayBuffer.isView(c.values)) throw new Error('Select numeric waveform channels for DSP');
    const input = c.values;
    const values = new Float64Array(input.length);
    if (input instanceof BigInt64Array) {
      for (let i = 0; i < input.length; i++) {
        const value = input[i];
        if (value > maxSafeBigInt || value < minSafeBigInt) throw new Error('Unsafe bridge numeric conversion');
        values[i] = Number(value);
      }
    } else {
      values.set(input);
    }
    return { key: c.key, unit: c.unit, ...(c.label === undefined ? {} : { label: c.label }), values };
  });
  const timestamps = ownership.shareTimestamps ? batch.timestamps : batch.timestamps.slice();
  return {source:batch.source,streamId:batch.streamId,sequence:batch.sequence,sampleRateHz,startTimeMs,clockId:`${batch.clockId}:origin:${originSeconds}`,channels,bridge:{timestamps,originSeconds,native:{...batch.native}}};
}
