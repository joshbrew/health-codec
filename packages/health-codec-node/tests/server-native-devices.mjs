import { brainFlowDevice, lslDevice } from '../src/api.mjs';
export function createDevices(context) {
  return {
    board: {
      device: brainFlowDevice({ eeg: { preset: 0, channels: ['row:1', 'row:2'] } }),
      commands: ['describe', 'insertMarker'],
      setup: {
        libraryPath: process.env.HEALTH_CODEC_TEST_BRAINFLOW,
        boardId: -1,
        source: context.source('synthetic', 'brainflow'),
        batchSamples: 16,
        capacitySamples: 256,
      },
    },
    filteredBoard: {
      device: brainFlowDevice({ eeg: { preset: 0, channels: ['row:1'] } }, { preserveRaw: true }),
      commands: ['describe', 'insertMarker'],
      setup: {
        libraryPath: process.env.HEALTH_CODEC_TEST_BRAINFLOW,
        boardId: -1,
        source: context.source('synthetic-board', 'brainflow'),
        batchSamples: 1,
        capacitySamples: 256,
        channels: { 0: { 1: { label: 'Synthetic EEG', unit: 'uV' } } },
        processing: {
          filters: { gapToleranceMs: 500, channels: { 'row:1': [
            { type: 'moving-average', samples: 2 },
            { type: 'affine', scale: 0.001, outputUnit: 'mV' },
          ] } },
          timing: { 'brainflow:0': { channels: ['row:1'], sampleRateHz: 250, toleranceMs: 1, originSeconds: 0 } },
        },
      },
    },
    inlet: {
      device: lslDevice(['events']),
      commands: ['describe', 'clockCorrection'],
      setup: {
        libraryPath: process.env.HEALTH_CODEC_TEST_LSL,
        selector: { property: 'uid', value: process.env.HEALTH_CODEC_TEST_UID },
        source: context.source('selected', 'lsl'),
        includeXml: true,
      },
    },
    filteredInlet: {
      device: lslDevice(['eeg'], { preserveRaw: true }),
      setup: {
        libraryPath: process.env.HEALTH_CODEC_TEST_LSL,
        selector: { property: 'uid', value: process.env.HEALTH_CODEC_TEST_UID },
        source: context.source('selected-eeg', 'lsl'),
        batchSamples: 1,
        processing: {
          filters: { channels: { 'channel:0': [
            { type: 'moving-average', samples: 2 },
            { type: 'affine', scale: 0.001, outputUnit: 'mV' },
          ] } },
          timing: { '*': { channels: ['channel:0'], sampleRateHz: 250, toleranceMs: 0.1, originSeconds: 0 } },
        },
      },
    },
  };
}
