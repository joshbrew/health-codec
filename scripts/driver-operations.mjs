import { numericCode, numericExamples } from './driver-recordings.mjs';
const tick = (text) => '`' + text + '`';
const names = (list) => list.map(tick).join(', ');
const block = (lines) => '~~~js\n' + lines.join('\n') + '\n~~~';
const metric = (call) =>
  call.slice(3, 4).toLowerCase() + call.slice(4, call.indexOf('('));

import { label } from './driver-quickstart.mjs';

export function feedKey(h) {
  const { streams } = h.usage;
  if (streams === 'selected') return null;
  return streams.includes(metric(h.example.read))
    ? metric(h.example.read)
    : streams[0];
}
function subscribeCode(h, key, events = false) {
  const dynamic = !key;
  const input = dynamic ? 'metric' : "'" + key + "'";
  const request = dynamic
    ? 'request'
    : h.usage.needsRequest
      ? 'streamRequest'
      : null;
  const fields = (h.usage.payloads?.[key] ?? []).slice(0, 2);
  const data = fields.length
    ? fields.map((k) => 'data?.' + k).join(', ')
    : 'data';
  const guard = dynamic
    ? [
        'if (!device.capabilities().stream.includes(metric)) {',
        "  throw new Error('Select an enabled stream');",
        '}',
        '',
      ]
    : [];
  const output = 'console.log(' + data + ');';
  const lines = ['let count = 0;'];
  if (events) {
    lines.push(
      'const live = device.subscribe(' + input + ', {',
      '  onData(data, reading) {',
      '    console.log(reading.receivedTimeMs, data);',
      '    return ++count < 10;',
      '  },',
      '  onError(error) {',
      '    console.error(error);',
      '  },',
      '  onStop(end) {',
      '    console.log(end.reason);',
      '  },',
      request ? '}, ' + request + ');' : '});',
    );
  } else if (request) {
    lines.push(
      'const live = device.subscribe(',
      '  ' + input + ',',
      '  (data) => {',
      '    ' + output,
      '    return ++count < 10;',
      '  },',
      '  ' + request + ',',
      ');',
    );
  } else {
    lines.push(
      'const live = device.subscribe(' + input + ', (data) => {',
      '  ' + output,
      '  return ++count < 10;',
      '});',
    );
  }
  return [
    ...guard,
    ...lines,
    '',
    'const end = await live.done;',
    "if (end.reason === 'error') throw end.error;",
  ];
}
function batchCode(h, key) {
  const call = key
    ? "'" + key + "'" + (h.usage.needsRequest ? ', streamRequest' : '')
    : 'metric, request';
  const size = ['imaging', 'video', 'audio'].includes(key) ? 1 : 4;
  return [
    ...(!key
      ? [
          'if (!device.capabilities().stream.includes(metric)) {',
          "  throw new Error('Select an enabled stream');",
          '}',
          '',
        ]
      : []),
    'const pending = [];',
    'let count = 0;',
    '',
    'try {',
    '  for await (const reading of device.stream(' + call + ')) {',
    "    if (reading.status !== 'ok') throw reading;",
    '    pending.push(reading);',
    '',
    '    if (pending.length === ' + size + ') {',
    '      await saveBatch(pending.splice(0));',
    '    }',
    '    if (++count === 10) break;',
    '  }',
    '} finally {',
    '  if (pending.length) await saveBatch(pending.splice(0));',
    '}',
  ];
}
function readings(h) {
  const { reads, streams, payloads, layout, mapping } = h.usage;
  const rows = [];
  const namesByKey = new Map();
  if (reads !== 'selected')
    for (const call of reads ?? [h.example.read])
      namesByKey.set(metric(call), call);
  if (Array.isArray(streams))
    for (const key of streams)
      if (!namesByKey.has(key)) namesByKey.set(key, null);
  if (namesByKey.size) {
    const table = [
      '| Reading | Read once |' +
        (streams ? ' Subscribe with |' : '') +
        ' Where to find it | Data fields |',
      '| --- | --- |' + (streams ? ' --- |' : '') + ' --- | --- |',
    ];
    for (const [key, call] of namesByKey) {
      const enabled = Array.isArray(streams) && streams.includes(key);
      const fields = payloads?.[key];
      table.push(
        '| ' +
          label(key) +
          ' | ' +
          (call ? tick('device.' + call) : '—') +
          ' | ' +
          (streams ? (enabled ? tick("'" + key + "'") : '—') + ' | ' : '') +
          (call ? tick('result.data.' + key) : tick('data') + ' in callback') +
          ' | ' +
          (fields?.length ? names(fields) : 'See format below') +
          ' |',
      );
    }
    rows.push(table.join('\n'));
  }
  if (reads === 'selected' || streams === 'selected')
    rows.push(
      'Your setup chooses the readings. Print ' +
        tick('device.capabilities()') +
        ' to see the available names. Choose a name from ' +
        tick('read') +
        ' for one value' +
        (streams ? ' or ' + tick('stream') + ' for updates' : '') +
        '.',
    );
  if (layout) rows.push(layout);
  if (mapping?.length)
    rows.push(
      'Your model may also support ' +
        names(mapping) +
        '. Enable the ones you need in the first argument to ' +
        tick(h.name) +
        '.',
    );
  if (!streams)
    rows.push(
      'Call a getter again to refresh the data. This connection has no live subscription.',
    );
  if (h.usage.delivery === 'Phone health history')
    rows.push(
      'When switching readings, request access to the new record type at startup. The sleep example uses the past 24 hours.',
    );
  if (h.name === 'zeppSnapshotDevice')
    rows.push(
      'The defaults are heart rate, steps and sleep. For oxygen, for example, pass ' +
        tick("{ metrics: ['bloodOxygen'] }") +
        ' to ' +
        tick('health.start') +
        ' as the second argument and use ' +
        tick('getOxygenSaturation()') +
        '. Temperature uses ' +
        tick('skinTemperature') +
        '. The watch must have uploaded that field.',
    );
  return rows;
}
function savePage(h) {
  const isPhone = h.usage.delivery === 'Phone health history';
  const cursor = {
    ouraDevice: 'nextToken',
    whoopDevice: 'nextToken',
    googleHealthDevice: 'pageToken',
  }[h.name];
  const call = h.example.read;
  if (isPhone) {
    return [
      '#### Save a page of changes',
      'Use the same time range, metric and source for the next page. Your app supplies ' +
        tick('saveBatch') +
        ' to apply upserts and deletions. Only advance the cursor after the write succeeds.',
      block([
        'const page = await device.getSleep(request);',
        "if (page.status !== 'ok') throw page;",
        '',
        'const sleep = page.data.sleep;',
        'await saveBatch(sleep.changes);',
        'if (sleep.hasMore) {',
        '  const nextRequest = { ...request, cursor: sleep.nextCursor };',
        '  console.log(nextRequest);',
        '}',
      ]),
    ];
  }
  if (cursor) {
    const next = cursor === 'pageToken' ? 'nextPageToken' : 'next_token';
    return [
      '#### Save up to two sleep pages',
      'Use your storage function ' +
        tick('saveBatch') +
        ' to store each response with its original payload. Follow the returned token only after a successful write. Keep the same filters across pages.',
      block([
        'const first = await device.getSleep();',
        "if (first.status !== 'ok') throw first;",
        'await saveBatch([first]);',
        '',
        'const token = first.data.sleep.' + next + ';',
        'if (token) {',
        '  const next = await device.getSleep({ ' + cursor + ': token });',
        "  if (next.status !== 'ok') throw next;",
        '  await saveBatch([next]);',
        '}',
      ]),
    ];
  }
  if (h.usage.delivery === 'Device status and controls') return [];
  return [
    '#### Save a response',
    'Call this from your sync job or Refresh button. Supply ' +
      tick('saveBatch') +
      ' to persist the decoded data, original response and receipt time. Use source record IDs and timestamps to handle repeated or late uploads.',
    block([
      'const page = await device.' + (call ?? 'read(metric, request)') + ';',
      "if (page.status !== 'ok') throw page;",
      'await saveBatch([page]);',
    ]),
  ];
}
function streamRecipes(h) {
  const key = feedKey(h);
  const { streams, needsRequest } = h.usage;
  const numeric = numericExamples(h, key);
  const parts = [
    '#### Subscribe to readings',
    (key
      ? ''
      : 'Choose ' +
        tick('metric') +
        ' from the active stream list. Use the driver’s query as ' +
        tick('request') +
        ', or ' +
        tick('undefined') +
        ' if none is required. ') +
      'The callback stops after ten readings. Remove the return line for continuous use and call ' +
      tick('await live.stop()') +
      ' from the Stop button.' +
      (needsRequest
        ? ' Pass the ' +
          tick(key) +
          ' stream options as ' +
          tick('streamRequest') +
          '.'
        : ''),
    block(subscribeCode(h, key)),
  ];
  if (Array.isArray(streams) && streams.length > 1)
    parts.push(
      'To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.',
    );
  if (numeric.length) {
    parts.push(
      '#### Wait for a batch',
      'Use this to collect one group of samples and stop. ' +
        tick('batchSize') +
        ' counts samples per channel. Once the first sample arrives, ' +
        tick('maxWaitMs') +
        ' allows up to one second for the rest. The last group can be shorter.',
    );
    for (const example of numeric)
      parts.push(
        '**' + label(example.key) + '** · ' + example.note,
        block(numericCode(example, true)),
      );
    parts.push(
      'Call ' +
        tick('await recording.getBatch()') +
        ' again before stopping to get the next unread group. After the last group it returns ' +
        tick('undefined') +
        '. [Set a deadline or read several devices](../../../docs/api/RECORDING.md#wait-for-a-batch).',
      '#### Record numeric samples in batches',
      'Use this for automatic updates. This example runs for up to ten seconds and keeps the latest 4,096 samples per channel in memory. Replace the log with your storage call to keep each group.',
    );
    for (const example of numeric)
      parts.push(
        ...(numeric.length > 1 ? ['**' + label(example.key) + '**'] : []),
        block(numericCode(example)),
      );
  }
  const large = ['imaging', 'video', 'audio'].includes(key);
  parts.push(
    '#### Record complete readings',
    'Supply an async ' +
      tick('saveBatch(readings)') +
      ' function that writes to your app’s storage. Each item keeps ' +
      tick('data') +
      ', ' +
      tick('raw') +
      ', source and receipt time. ' +
      (large
        ? 'Save large frames one at a time to limit memory.'
        : 'This saves groups of four readings and flushes the last two when ten arrive.') +
      ' The next read waits for each write.',
    block(batchCode(h, key)),
  );
  const ownEvents = Array.isArray(streams) && streams.includes('events');
  parts.push(
    '#### Handle events and stops',
    (ownEvents
      ? 'Select ' +
        tick("'events'") +
        ' to receive the driver’s event data when enabled. '
      : streams === 'selected'
        ? 'Check ' +
          tick("device.capabilities().stream.includes('events')") +
          ' before selecting a device event feed. '
        : '') +
      tick('onError') +
      ' reports a failure. ' +
      tick('onStop') +
      ' reports completion, a requested stop or an error. These callbacks belong to the reader.',
    block(subscribeCode(h, ownEvents ? 'events' : key, true)),
  );
  return parts;
}
export function operations(h) {
  const { reads, streams, commands, api, connection, needsRequest } = h.usage;
  const table = [];
  const row = (label, list) => {
    if (list?.length) table.push('| ' + label + ' | ' + names(list) + ' |');
  };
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
    '#### Readings and data fields',
    ...readings(h),
    'Use ' +
      tick('result.data') +
      ' for the decoded reading and ' +
      tick('result.raw') +
      ' for the original response.' +
      (streams
        ? ' The first argument to your callback is the decoded value.'
        : ''),
  ];
  if (table.length)
    parts.push(
      '<details>\n<summary>Commands and driver methods</summary>\n\n' +
        'Use these while connected. ' +
        tick('device.api') +
        ' gives you this driver’s own methods. Check ' +
        tick('device.capabilities()') +
        ' for commands enabled on your device.\n\n| Where to look | Available names |\n| --- | --- |\n' +
        table.join('\n') +
        '\n\n</details>',
    );
  const choices = [];
  if (reads === 'selected')
    choices.push(
      '#### Inspect the active mapping',
      'Use the returned names when choosing a metric. This prints the available operations and the fields in one successful response.',
      block([
        'console.log(device.capabilities());',
        'const item = await device.read(metric, request);',
        "if (item.status !== 'ok') throw item;",
        'const value = Object.values(item.data)[0];',
        "console.log(value && typeof value === 'object' ? Object.keys(value) : value);",
      ]),
    );
  if (!streams) choices.push(...savePage(h));
  if (streams) {
    choices.push(...streamRecipes(h));
  } else if (Array.isArray(reads)) {
    const pair = reads
      .filter((k) => k.endsWith('()'))
      .slice(0, 2)
      .map(metric);
    if (pair.length === 2)
      choices.push(
        '#### Read two metrics together',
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
      '#### Device commands',
      'Request ' + tick(command) + ' through the shared command API.',
      block([
        "const response = await device.command('" + command + "');",
        'console.log(response);',
      ]),
    );
  const stats = api?.find((k) => k === 'bufferStats' || k === 'stats');
  if (choices.length) {
    parts.push(
      '**Try another task** · Replace only the lines between ' +
        tick('// Start task') +
        ' and ' +
        tick('// End task') +
        ' with one example below. Run the same function again.',
      ...(choices.some((example) => example.includes('saveBatch('))
        ? [
            'For examples that call ' +
              tick('saveBatch') +
              ', add ' +
              tick('const saveBatch = async (rows) => console.log(rows);') +
              ' above the function to preview test data. Replace the log with your storage code to keep the readings.',
          ]
        : []),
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

export const decoders = {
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
  if (id === 'cephasonics')
    return [
      'Try one beam with one sample on each of 64 channels. The console should show the dimensions and 64 values. Use the beam and sample counts from your capture when replacing the test bytes.',
      block([
        "import { decodeCephasonicsChcap12 } from 'health-codec/local/cephasonics';",
        '',
        'const bytes = new Uint8Array(96);',
        'const frame = decodeCephasonicsChcap12(bytes, { beams: 1, samples: 1 });',
        '',
        'console.log(frame.shape, frame.samples);',
      ]),
    ].join('\n\n');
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
