import { createHealthApi } from 'health-codec/api';
import { heartRateDevice } from 'health-codec/api/local/heart-rate';

// Call from a button click. The caller supplies the authorized user ID
// and a function that updates its display.
export async function watchHeartRate(targetUserId, showBpm) {
  const health = createHealthApi({ strap: heartRateDevice() });

  try {
    const strap = await health.start('strap', {
      targetUserId,
      connectionId: crypto.randomUUID(),
    });

    const live = strap.subscribe('heartRate', (measurement) => {
      return showBpm(measurement.hr);
    });

    const done = live.done.finally(() => health.close());

    return { done, stop: live.stop };
  } catch (error) {
    await health.close();
    throw error;
  }
}
