// src/processing/presets.ts
var filterPresets = {
  eeg: ({ lowHz = 0.5, highHz = 40, mainsHz } = {}) => [
    { type: "bandpass-range", lowHz, highHz, order: 4 },
    ...mainsHz ? [{ type: "mains", frequencyHz: mainsHz, q: 30 }] : []
  ],
  ppg: ({ lowHz = 0.5, highHz = 8 } = {}) => [{ type: "bandpass-range", lowHz, highHz, order: 2 }],
  emg: ({ lowHz = 20, highHz = 450, mainsHz } = {}) => [
    { type: "bandpass-range", lowHz, highHz, order: 4 },
    ...mainsHz ? [{ type: "mains", frequencyHz: mainsHz, q: 30 }] : []
  ],
  emgEnvelope: ({ windowSamples = 50 } = {}) => [{ type: "moving-rms", samples: windowSamples }],
  accelerometer: ({ cutoffHz = 20 } = {}) => [{ type: "butterworth-lowpass", frequencyHz: cutoffHz, order: 4 }]
};
export {
  filterPresets
};
