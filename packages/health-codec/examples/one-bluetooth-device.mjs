import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { heartRateDevice } from 'health-codec/api/local';

/** Invoke from a browser connect action. The host supplies an authorized owner and an awaited callback.
 * @param {{ targetUserId: string, signal?: AbortSignal,
 *   device?: import('health-codec/local').HeartRateDevice,
 *   bluetooth?: import('health-codec/local').HeartRateBluetooth,
 *   onReading: (data: import('health-codec/local').HeartRateReading, raw: import('health-codec/local').HeartRateReading) => void | boolean | Promise<void | boolean> }} options
 */
export async function readHeartRate({ targetUserId, device, bluetooth, signal, onReading }) {
  const health = createHealthApi({ strap: heartRateDevice() });
  try {
    const strap = await health.start('strap', {
      targetUserId, connectionId: crypto.randomUUID(), device, bluetooth, signal,
    });
    return await consumeHealthStream(strap.stream('heartRate', { signal }), reading => {
      if (reading.status !== 'ok') throw Error(`Heart rate: ${reading.status}`);
      return onReading(reading.data.heartRate, reading.raw);
    });
  } finally {
    await health.close();
  }
}
