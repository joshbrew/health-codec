export type SensorContact = 'detected' | 'not-detected' | 'not-supported';

export interface HeartRateMeasurement {
  /** Beats per minute, as reported by the sensor. */
  hr: number;
  /** Host receipt time in Unix milliseconds, NOT a device/beat acquisition timestamp. */
  timestamp: number;
  /** Milliseconds, in the order supplied by the sensor; empty when absent. */
  rrIntervalsMs: Float64Array;
  sensorContact: SensorContact;
  /** Accumulated kilojoules; absent when this packet does not contain energy data. */
  energyExpendedKj?: number;
}

/**
 * Bluetooth Heart Rate Measurement (0x2A37). O(packet length), no history or raw
 * buffer retention. Usable in browsers, workers, Node and native bridges.
 */
export function decodeHeartRateMeasurement(data: DataView, timestamp = Date.now()): HeartRateMeasurement {
  if (!Number.isFinite(timestamp)) throw new RangeError('Invalid host receipt timestamp.');
  if (data.byteLength < 2) throw new RangeError('Truncated heart-rate measurement.');
  const flags = data.getUint8(0);
  let offset = flags & 1 ? 3 : 2;
  if (data.byteLength < offset) throw new RangeError('Truncated 16-bit heart rate.');
  const hr = flags & 1 ? data.getUint16(1, true) : data.getUint8(1);
  let energyExpendedKj: number | undefined;
  if (flags & 8) {
    if (data.byteLength < offset + 2) throw new RangeError('Truncated energy field.');
    energyExpendedKj = data.getUint16(offset, true);
    offset += 2;
  }
  const remaining = data.byteLength - offset;
  if (flags & 16) {
    if (remaining < 2 || remaining % 2) throw new RangeError('Invalid RR interval field.');
  } else if (remaining) {
    // RFU flags are ignored for forward compatibility; unflagged payload is not.
    throw new RangeError('Unexpected bytes without an RR interval flag.');
  }
  const rrIntervalsMs = new Float64Array(flags & 16 ? remaining / 2 : 0);
  for (let i = 0; i < rrIntervalsMs.length; i++, offset += 2) {
    rrIntervalsMs[i] = data.getUint16(offset, true) * (1000 / 1024);
  }
  return {
    hr, timestamp, rrIntervalsMs,
    sensorContact: flags & 4 ? flags & 2 ? 'detected' : 'not-detected' : 'not-supported',
    energyExpendedKj
  };
}
