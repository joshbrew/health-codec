const tick = (text) => '`' + text + '`';
const names = (list) => list.map(tick).join(', ');
const block = (lines) => '~~~js\n' + lines.join('\n') + '\n~~~';
const metric = (call) =>
  call.slice(3, 4).toLowerCase() + call.slice(4, call.indexOf('('));

export function inputs(h) {
  const { inputs = {}, query, client } = h.usage;
  const lines = [];
  if (client) {
    const fields = client.fields.slice();
    if (client.make === 'createOuraDataClient') fields.push('accessToken');
    lines.push(
      'Pass ' +
        names(fields) +
        ' in ' +
        tick('clientOptions') +
        '.' +
        (fields.includes('request')
          ? ' Supply the HTTP request function from your host.'
          : ''),
    );
  }
  for (const [key, value] of Object.entries(inputs))
    lines.push(tick(key) + ' uses ' + tick(value) + '.');
  if (query)
    lines.push('Use ' + tick(query) + ' for ' + tick('request') + '.');
  return lines.join(' ');
}

function subscription(key, request) {
  const callback = ['  console.log(data);', '  return ++count < 10;'];
  return [
    'let count = 0;',
    ...(request
      ? [
          'const live = device.subscribe(',
          "  '" + key + "',",
          '  (data) => {',
          ...callback.map((line) => '  ' + line),
          '  },',
          '  streamRequest,',
          ');',
        ]
      : [
          "const live = device.subscribe('" + key + "', (data) => {",
          ...callback,
          '});',
        ]),
    '',
    'const end = await live.done;',
    "if (end.reason === 'error') throw end.error;",
  ];
}
function playback() {
  return [
    'if (!device.capabilities().stream.includes(metric)) {',
    "  throw new Error('Choose a stream enabled in this configuration');",
    '}',
    '',
    'let count = 0;',
    'for await (const reading of device.stream(metric, request)) {',
    "  if (reading.status !== 'ok') {",
    '    console.error(reading.status);',
    '    break;',
    '  }',
    '',
    '  console.log(reading.data);',
    '  if (++count === 10) break;',
    '}',
  ];
}
function recording(key) {
  return [
    "const recording = device.record('" + key + "', {",
    '  batchSize: 100,',
    '  onBatch(batch) {',
    '    console.log(batch);',
    '  },',
    '});',
    '',
    'const timer = setTimeout(() => recording.stop(), 10_000);',
    'try {',
    '  const end = await recording.done;',
    "  if (end.reason === 'error') throw end.error;",
    '} finally {',
    '  clearTimeout(timer);',
    '}',
  ];
}
export function operations(h) {
  const { reads, streams, commands, api, connection, needsRequest } = h.usage;
  const table = [];
  const row = (label, list) => {
    if (list?.length) table.push('| ' + label + ' | ' + names(list) + ' |');
  };
  row('Metric choices by model', h.usage.mapping);
  if (reads === 'selected')
    table.push(
      '| Available readings | Choose from ' +
        tick('device.capabilities().read') +
        ' after setup |',
    );
  else row('Read once', reads ?? [h.example.read]);
  if (streams === 'selected')
    table.push(
      '| Stream names | Choose from ' +
        tick('device.capabilities().stream') +
        ' after setup |',
    );
  else if (streams) row('Stream names', streams);
  else
    table.push(
      '| Streaming | No stream on this handle. Request each update explicitly. |',
    );
  row(
    'Commands',
    commands?.map(
      (k) =>
        "device.command('" +
        k.split('(')[0] +
        "'" +
        (k.includes('(') ? ', input' : '') +
        ')',
    ),
  );
  row(tick('device.api'), api);
  row(tick('device.api.connection()'), connection);
  const parts = [
    '| While connected | ' +
      tick(h.name) +
      ' |\n| --- | --- |\n' +
      table.join('\n'),
  ];
  const choices = [];
  if (streams) {
    const selected = streams === 'selected';
    const key =
      !selected &&
      (streams.includes(metric(h.example.read))
        ? metric(h.example.read)
        : streams[0]);
    const note = selected
      ? 'Choose a metric and its request from the active configuration. This loop stops after ten readings or at the end of the stream.'
      : 'The callback stops after ten readings. To stop earlier, have your Stop button call ' +
        tick('await live.stop()') +
        '.' +
        (needsRequest
          ? ' Pass the options for ' +
            tick(key) +
            ' as ' +
            tick('streamRequest') +
            '.'
          : '');
    choices.push(
      note,
      block(selected ? playback() : subscription(key, needsRequest)),
    );
    if (
      [
        'brainFlowDevice',
        'brainFlowProfileDevice',
        'lslDevice',
        'heartRateDevice',
      ].includes(h.name) &&
      key &&
      (!h.name.startsWith('brainFlow') || key === 'eeg')
    ) {
      choices.push(
        'To receive batches of 100 samples for up to ten seconds, use this version with numeric data.',
        block(recording(key)),
      );
    }
  } else if (Array.isArray(reads)) {
    const pair = reads
      .filter((k) => k.endsWith('()'))
      .slice(0, 2)
      .map(metric);
    if (pair.length === 2)
      choices.push(
        'Read two metrics in sequence. Check the result for each metric separately.',
        block([
          'const batch = await device.getData({',
          ...pair.map((k) => '  ' + k + ': undefined,'),
          '});',
          '',
          ...pair.map((k) => 'console.log(batch.results.' + k + ');'),
        ]),
      );
  }
  const command = commands?.find((k) =>
    ['describe', 'snapshot', 'status', 'getDeviceSampleRate'].includes(k),
  );
  if (command)
    choices.push(
      'Request ' + tick(command) + ' through the shared command API.',
      block([
        "const response = await device.command('" + command + "');",
        'console.log(response);',
      ]),
    );
  const stats = api?.find((k) => k === 'bufferStats' || k === 'stats');
  if (choices.length) {
    parts.push(
      'Keep the imports and setup above. Inside ' +
        tick('try') +
        ', replace the read and its result check with one example below.',
      ...choices,
    );
  }
  if (stats)
    parts.push(
      'Inspect the reader with ' +
        tick('device.api.' + stats + '()') +
        ' before closing the connection.',
    );
  return parts.join('\n\n');
}

const decoders = {
  ads131m08: [
    'decodeAds131m08',
    225,
    'Each frame carries nine samples of eight signed 24-bit channels. The decoder accepts up to 31 trailing status bytes.',
  ],
  bme280: [
    'decodeEnvironment',
    74,
    'Use 74 bytes for BME280 with humidity or 50 for BMP280. Supply the firmware decimal widths and pressure factor in the optional second argument for converted values.',
  ],
  max3010x: [
    'decodeMax3010x',
    195,
    'Each frame holds 32 red and infrared pairs. Match adcBits to the firmware (18, 19 or 24). The default is 24.',
  ],
  mpu6050: [
    'decodeMpu6050',
    243,
    'Each frame carries a counter, 20 sets of acceleration and gyro counts and raw temperature. Use the configured sensor ranges for conversion.',
  ],
  freeeeg: [
    'decodeFreeEeg',
    109,
    'This frame has 32 channels. For acquisition choose [16](../freeeeg16/README.md), [32](../freeeeg32/README.md) or [128](../freeeeg128/README.md) channels.',
  ],
};
export function decoderExample(id) {
  if (!decoders[id]) return '';
  const [name, length, note] = decoders[id];
  return [
    note,
    'Replace the zero-filled test packet with one complete firmware frame.',
    block([
      'import { ' + name + " } from 'health-codec/local/devices';",
      '',
      'const frame = new Uint8Array(' + length + ');',
      'const packets = ' +
        name +
        '(frame' +
        (id === 'freeeeg' ? ', 32' : '') +
        ');',
      '',
      'console.log(packets);',
    ]),
  ].join('\n\n');
}
