// Only select numeric channels when the source gives us a usable time basis.
// Each snippet runs inside the driver's try block and is checked as a consumer.
const layouts = {
  edf: {
    note: 'The recorder uses EDF onset times and the rate in the signal header. Choose channels with one rate and a known onset. Keep the full record for other channels.',
  },
  wear: {
    note: 'Use one watch stream. Subtract the first device timestamp before converting to milliseconds. Check the validity mask and keep the full data for dropped samples and original timestamps.',
    prelude: 'let origin;',
    select: `select(data) {
  if (!data.timestamps.length) return;
  origin ??= data.timestamps[0];
  const first = origin;
  const scale = data.clock === 'android-elapsed-realtime-ns' ? 1e6 : 1;

  return {
    clockId: data.clockId,
    timestampsMs: Float64Array.from(
      data.timestamps, t => Number(t - first) / scale,
    ),
    channels: data.channels,
  };
},`,
  },
  bitalino: {
    note: 'Connect ECG to A1 and EMG to A2 for this example. Keep the ADC counts from channel zero. The received index gives nominal elapsed time. Check sequence counters separately for gaps.',
    select: `select(data) {
  const lead = data.analog.find(a => a.channel === 0);
  if (!lead?.counts.length) return;

  return {
    clockId: 'received-samples',
    startTimeMs: data.firstReceivedSampleIndex * 1000 / data.sampleRateHz,
    sampleRateHz: data.sampleRateHz,
    channels: [{ key: 'A1', unit: 'count', values: lead.counts }],
  };
},`,
  },
  thinkgear: {
    note: 'Set the known nominal rate in setup. Only raw 16-bit values advance this counter. Read telemetry separately and inspect the native packets for quality.',
    select: `select(data) {
  if (!data.raw16.length) return;
  if (!data.sampleRateHz) throw new Error('Supply the EEG sample rate');

  return {
    clockId: 'received-samples',
    startTimeMs: data.firstReceivedRaw16Index * 1000 / data.sampleRateHz,
    sampleRateHz: data.sampleRateHz,
    channels: [{ key: 'eeg', unit: 'count', values: data.raw16 }],
  };
},`,
  },
  trigno: {
    note: 'Confirm the first primary column carries EMG and enable the mapped ports during setup. Extract one column from each row. The sample index gives nominal elapsed time.',
    select: `select(data) {
  const [rows, width] = data.samples.shape;
  if (!rows || !width) return;
  const values = data.samples.values.filter((_, i) => i % width === 0);

  return {
    clockId: data.clockId,
    startTimeMs: data.firstSampleIndex * 1000 / data.sampleRateHz,
    sampleRateHz: data.sampleRateHz,
    channels: [{ key: 'primary-0', values }],
  };
},`,
  },
  'heart-rate': {
    note: 'Each notification adds one BPM value at host receipt time. Keep the full reading for RR intervals, contact and energy.',
    size: 5,
  },
  bridge: {
    note: 'Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.',
  },
  milliseconds: {
    note: 'The watch supplies timestamps in milliseconds. Each channel keeps its own key, unit and values. Start a separate recording for a different sensor or clock.',
  },
  uniform: {
    note: 'Use the configured measurement’s start time and sample rate. Each batch keeps one array per channel. Start a new recording when switching measurements.',
  },
  pressure: {
    note: 'Keep systolic and diastolic together at host receipt time. Skip special decimal codes and preserve the cuff’s unit. Use complete readings for cuff status and calendar time.',
    size: 3,
    select: `select(data) {
  const high = data.systolic.value;
  const low = data.diastolic.value;
  if (high === null || low === null) return;

  return {
    clockId: 'host-receipt',
    timestampsMs: [data.receivedTimeMs],
    channels: [
      { key: 'systolic', unit: data.unit, values: [high] },
      { key: 'diastolic', unit: data.unit, values: [low] },
    ],
  };
},`,
  },
  gaze: {
    note: 'Skip frames without a prediction. Both screen coordinates use the same elapsed time. Restart the recording if the viewport changes.',
    select: `select(data) {
  if (!data.prediction) return;

  return {
    clockId: data.clockId,
    timestampsMs: [data.elapsedTimeMs],
    channels: [
      { key: 'x', unit: 'px', values: [data.prediction.x] },
      { key: 'y', unit: 'px', values: [data.prediction.y] },
    ],
  };
},`,
  },
  smo2: {
    note: 'Record a single sensor’s displayed oxygen percentage using the host receipt clock. Preserve the complete reading for the raw values and display range flags.',
    size: 10,
    select: `select(data, reading) {
  return {
    clockId: 'host-receipt',
    timeMs: reading.receivedTimeMs,
    key: 'smo2',
    unit: data.smo2.unit,
    value: data.smo2.value,
  };
},`,
  },
  indexed: {
    note: 'The first sample index and rate give elapsed milliseconds on this recording’s clock. Use channel indices as stable keys. Preserve original packets for calibration or loss information.',
    select: `select(data) {
  if (!data.sampleCount) return;

  return {
    clockId: data.clockId,
    startTimeMs: data.firstSample * 1000 / data.sampleRateHz,
    sampleRateHz: data.sampleRateHz,
    channels: data.channels.map(channel => ({
      key: String(channel.channelIndex),
      unit: data.unit,
      values: channel.values,
    })),
  };
},`,
  },
  easy: {
    note: 'Keep the file timestamps and use the column numbers as channel keys.',
    select: `select(data) {
  if (!data.timestampsMs.length) return;

  return {
    clockId: 'easy-file',
    timestampsMs: data.timestampsMs,
    channels: data.channels.map(channel => ({
      key: String(channel.column),
      unit: channel.unit,
      values: channel.values,
    })),
  };
},`,
  },
  snirf: {
    note: 'Choose one file and data block. Check the first measurement’s source, detector and wavelength. Extract column zero from each row and keep its file-relative times. This example accepts seconds or milliseconds.',
    select: `select(data) {
  const [rows, columns] = data.samples.shape;
  if (!rows || !columns) return;
  const scale = data.time.unit === 's' ? 1000 : 1;
  if (!['s', 'ms'].includes(data.time.unit)) {
    throw new Error('Check the SNIRF time unit');
  }

  const values = new Float64Array(rows);
  for (let i = 0; i < rows; i++) {
    values[i] = data.samples.values[i * columns];
  }

  return {
    clockId: 'snirf-file',
    timestampsMs: Float64Array.from(data.time.values, t => t * scale),
    channels: [{ key: 'measurement-1', values }],
  };
},`,
  },
  samsung: {
    note: 'Keep the Samsung millisecond clock separate from Android elapsed nanoseconds. Skip invalid points and keep the full packets for status and drop counters.',
    size: 5,
    select: `select(data) {
  if (data.clock !== 'samsung-sdk-ms') {
    throw new Error('Expected the Samsung millisecond clock');
  }

  const { key, unit, values } = data.channels[0];
  const mask = data.valid[0];
  const times = data.timestamps.filter((_, i) => mask[i] === 1);
  if (!times.length) return;

  return {
    clockId: data.clockId,
    timestampsMs: Float64Array.from(times, Number),
    channels: [{ key, unit, values: values.filter((_, i) => mask[i] === 1) }],
  };
},`,
  },
};

function e4(key) {
  const intervals = key === 'hrv';
  const xyz = key === 'accelerometer';
  return {
    note: intervals
      ? 'Each beat has its own offset from the file start. Keep the interval values in seconds.'
      : 'Use the file start and first sample index. ' +
        (xyz
          ? 'Separate each XYZ triplet into three arrays.'
          : 'Keep the signal’s original unit.'),
    select: intervals
      ? `select(data) {
  if (!data.detections.length) return;
  const start = data.header.timestampStartSeconds;

  return {
    clockId: 'unix',
    timestampsMs: data.detections.map(
      beat => (start + beat.offsetSeconds) * 1000,
    ),
    channels: [{
      key: 'ibi',
      unit: 's',
      values: data.detections.map(beat => beat.intervalSeconds),
    }],
  };
},`
      : `select(data) {
  if (!data.values.length) return;
  const rate = data.header.sampleRateHz;
  const start = data.header.timestampStartSeconds;

  return {
    clockId: 'unix',
    startTimeMs: (start + data.firstSampleIndex / rate) * 1000,
    sampleRateHz: rate,
    ${
      xyz
        ? `channels: data.channels.map((key, axis) => ({
      key,
      unit: data.unit,
      values: data.values.filter((_, i) => i % 3 === axis),
    })),`
        : `channels: [{ key: '${key}', unit: data.unit, values: data.values }],`
    }
  };
},`,
  };
}

function relative(h, key) {
  const packet = h.usage.recording === 'packet';
  const channel = h.usage.channel ?? key;
  return {
    note: 'This example uses nominal elapsed time from the first retained sample. It assumes a continuous recording. Keep the full packets to check gaps and validity flags before using the time axis.',
    prelude: 'let elapsedMs = 0;',
    select: `select(data) {
  ${
    packet
      ? `const samples = data.packet.samples;
  if (!samples || !('${channel}' in samples)) return;
  const values = samples.${channel};
  const rate = data.packet.nominalSampleRateHz;
  const unit = data.packet.units?.${channel};`
      : `const { values, unit, sampleRateHz: rate } = data;`
  }
  if (!values?.length || !rate) return;

  const startTimeMs = elapsedMs;
  elapsedMs += values.length * 1000 / rate;

  return {
    clockId: 'nominal-elapsed',
    startTimeMs,
    sampleRateHz: rate,
    channels: [{ key: '${channel}', unit, values }],
  };
},`,
  };
}

export function numericExamples(h, key) {
  const mode = h.usage.recording;
  if (mode === 'empatica')
    return [key, 'accelerometer', 'hrv'].map((k) => ({ key: k, ...e4(k) }));
  if (mode === 'viatom' && h.name === 'viatomDevice')
    return [
      {
        key,
        size: 5,
        note: 'Each live packet has a host receipt time. Values from the same packet share it. Keep the invalid flags in the original reading for review.',
        select: `select(data, reading) {
  const values = data.values.filter((_, i) => !data.invalid[i]);
  if (!values.length) return;

  return {
    clockId: 'host-receipt',
    timestampsMs: new Float64Array(values.length).fill(reading.receivedTimeMs),
    channels: [{ key: '${key}', unit: data.unit, values }],
  };
},`,
      },
    ];
  if (mode === 'viatom')
    return [
      {
        key,
        size: 10,
        note: 'Use the stored sample indices and nominal interval from the file header. Keep the gaps when excluding invalid samples.',
        prelude: `const { timing } = device.api.connection().metadata();
const step = timing.kind === 'device-wall-word'
  ? timing.intervalSeconds
  : timing.nominalInterval
    ? timing.nominalInterval.numerator / timing.nominalInterval.denominator
    : null;
if (!step) throw new Error('Missing sample interval');`,
        select: `select(data) {
  const indices = data.sampleIndices?.filter((_, i) => !data.invalid[i]);
  if (!indices?.length) return;
  const values = data.values.filter((_, i) => !data.invalid[i]);

  return {
    clockId: 'file-elapsed',
    timestampsMs: Float64Array.from(indices, i => i * step * 1000),
    channels: [{ key: '${key}', unit: data.unit, values }],
  };
},`,
      },
    ];
  if (!mode) return [];
  const layout = ['packet', 'continuous'].includes(mode)
    ? relative(h, key)
    : layouts[mode];
  if (!layout) throw Error(mode);
  return [{ key, ...layout }];
}

export function numericCode(
  { key, select, prelude, size = 100 },
  once = false,
) {
  return [
    ...(prelude ? [prelude, ''] : []),
    "const recording = device.record('" + key + "', {",
    '  capacity: 4096,',
    '  batchSize: ' + size + ',',
    '  maxWaitMs: 1000,',
    ...(select
      ? ['', ...select.split('\n').map((s) => (s ? '  ' + s : ''))]
      : []),
    ...(once
      ? [
          '});',
          '',
          'try {',
          '  const batch = await recording.getBatch();',
          '  if (batch) {',
          "    if (batch.missed) console.warn('Overwritten samples', batch.missed);",
          '    console.log(batch.timestampsMs, batch.channels);',
          '  }',
          '} finally {',
          '  await recording.stop();',
          '}',
        ]
      : [
          '',
          '  onBatch(batch) {',
          "    if (batch.missed) console.warn('Overwritten samples', batch.missed);",
          '    console.log(batch.timestampsMs, batch.channels);',
          '  },',
          '});',
          '',
          'const timer = setTimeout(() => recording.stop(), 10_000);',
          'try {',
          '  const end = await recording.done;',
          "  if (end.reason === 'error') throw end.error;",
          '  console.log(recording.latest(10));',
          '} finally {',
          '  clearTimeout(timer);',
          '}',
        ]),
  ];
}
