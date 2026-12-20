import { createHealthApi } from 'health-codec/api';

// Shared by the file, LSL and BrainFlow examples. Each source supplies
// its own connection options and chooses the channels that represent EEG.
export async function recordEeg(driver, setup, options) {
  const { onBatch, batchSize = 100, signal } = options;
  const health = createHealthApi({ sensor: driver });

  try {
    const sensor = await health.start('sensor', setup);

    const recording = sensor.record(
      'eeg',
      {
        batchSize,
        onBatch,
      },
      { signal },
    );

    const result = await recording.done;
    if (result.reason === 'error') throw result.error;

    return recording.stats();
  } finally {
    await health.close();
  }
}
