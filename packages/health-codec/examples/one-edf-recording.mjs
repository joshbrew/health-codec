import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { edfDevice } from 'health-codec/files/edf-device';

/** Read an authorized EDF Blob or byte array with an explicitly selected EEG channel.
 * @param {{ input: Blob | Uint8Array, signalIndex: number, label: string,
 *   source: import('health-codec').SourceIdentity, signal?: AbortSignal,
 *   onReading: (data: import('health-codec/files/edf-device').EdfWaveform<'eeg'>, raw: import('health-codec/files/edf-device').EdfReading) => void | boolean | Promise<void | boolean> }} options
 */
export async function replayEdf({ input, signalIndex, label, source, signal, onReading }) {
  const health = createHealthApi({
    recording: edfDevice({ eeg: [{ signalIndex, label }] }, {
      source, format: 'edf', physical: false, open: () => ({ input }),
    }),
  });
  try {
    const recording = await health.start('recording', { signal });
    return await consumeHealthStream(recording.stream('eeg', { signal }), reading => {
      if (reading.status !== 'ok') throw Error(`EDF replay: ${reading.status}`);
      return onReading(reading.data.eeg, reading.raw);
    });
  } finally {
    await health.close();
  }
}
