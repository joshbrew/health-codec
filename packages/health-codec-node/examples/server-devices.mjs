import { defineHealthDevice, healthReading, healthReady } from 'health-codec/api';
import { brainFlowDevice, lslDevice } from '../src/api.mjs';
/** Add/remove registrations here. Environment/secret-store lookups run in this worker, not in browser code. */
export function createDevices(context) {
  const devices = {
    demo: {
      device: defineHealthDevice({
        id: 'synthetic-demo',
        transport: 'synthetic',
        setup: () => healthReady({}),
        getHeartRate: () => healthReading({ value: 60, unit: 'bpm', synthetic: true }),
        streams: {
          heartRate: async function* (_request, { signal }) {
            let n = 0;
            while (!signal.aborted) {
              const samples = new Float32Array([60 + (n++ % 5)]);
              yield healthReading({ samples, unit: 'bpm', synthetic: true });
            }
          },
        },
      }),
    },
  };
  if (process.env.HEALTH_CODEC_BRAINFLOW_LIBRARY)
    devices.board = {
      device: brainFlowDevice({ eeg: { preset: 0 } }),
      commands: ['describe'],
      setup: {
        libraryPath: process.env.HEALTH_CODEC_BRAINFLOW_LIBRARY,
        boardId: -1,
        source: context.source('synthetic-board', 'brainflow'),
        batchSamples: 128,
      },
    };
  if (process.env.HEALTH_CODEC_LSL_LIBRARY && process.env.HEALTH_CODEC_LSL_UID)
    devices.lsl = {
      device: lslDevice(['events']),
      commands: ['describe', 'clockCorrection'],
      setup: {
        libraryPath: process.env.HEALTH_CODEC_LSL_LIBRARY,
        selector: { property: 'uid', value: process.env.HEALTH_CODEC_LSL_UID },
        source: context.source('selected-inlet', 'lsl'),
      },
    };
  return devices;
}
