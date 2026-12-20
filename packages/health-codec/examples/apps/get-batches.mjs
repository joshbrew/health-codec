import { createHealthApi, healthReading, healthReady } from 'health-codec/api';

// Replace these two simulated drivers with the ones you use in your app.
const health = createHealthApi({
  board: {
    id: 'board',
    transport: 'file',
    setup: () => healthReady({}),
    streams: {
      async *eeg() {
        yield healthReading({
          clockId: 'board',
          startTimeMs: 0,
          sampleRateHz: 250,
          channels: [{ key: 'C3', unit: 'uV', values: [2, 4, 1, 3, 5, 7] }],
        });
      },
    },
  },
  strap: {
    id: 'strap',
    transport: 'file',
    setup: () => healthReady({}),
    streams: {
      async *heartRate() {
        const source = { service: 'heart_rate' };
        yield healthReading({ hr: 72, timestamp: 0, source });
        yield healthReading({ hr: 74, timestamp: 1000, source });
      },
    },
  },
});

try {
  const board = await health.start('board');
  const strap = await health.start('strap');
  const eeg = board.record('eeg', { batchSize: 3 });
  const pulse = strap.record('heartRate');

  try {
    for (let i = 0; i < 2; i++) {
      const [brain, heart] = await Promise.all([
        eeg.getBatch(),
        pulse.getBatch(1),
      ]);

      if (!brain || !heart) break;
      console.log('EEG', brain.timestampsMs, brain.channels[0].values);
      console.log('Heart rate', heart.timestampsMs, heart.channels[0].values);
    }
  } finally {
    await Promise.all([eeg.stop(), pulse.stop()]);
  }
} finally {
  await health.close();
}
