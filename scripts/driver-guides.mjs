import assert from 'node:assert/strict';
import { inputs, operations, decoderExample } from './driver-operations.mjs';
import { installation, routeSetup } from './driver-setup.mjs';

const tick = (text) => '`' + text + '`';

const accessTitles = {
  'access-gated': 'Access requirements',
  decoder: 'Supply the bytes to decode',
  pipeline: 'Run the import or sync job',
  protocol: 'Open the protocol session',
  'shared-family': 'Choose a hardware profile',
};

const preparations = {
  trignoDevice:
    'Supply a connection function that opens the primary and auxiliary ports. The [Node example](../../../docs/biofeedback/TRIGNO.md) supplies the TCP connection for you.',
  bitalinoDevice:
    'Use a BITalino 2 with ECG on A1 and EMG on A2 for this mapping. Pass your authorized serial port and source settings at startup.',
  neuroskyDevice:
    'Use a ThinkGear serial connection. Configure the raw EEG sample rate for your model. The raw and telemetry routes share the packet reader.',
  resmedEdfDevice:
    'Choose a BRP recording and verify the first signal matches Flow.40ms. Set the source and file opener in options.',
  samsungRunningDevice:
    'Start the authorized running session, feed cadence and finish the exercise before waiting for the sweat result. See the [running sequence](../../../docs/wearables/SAMSUNG-LIVE.md).',
  lslDevice:
    'Install liblsl on the Node host. Resolve one publisher, then use its UID as the selector. Only label the stream EEG if the publisher sends EEG.',
  brainFlowDevice:
    'Install BoardController on the Node host. Set channels to verified EEG row keys from the preset 0 descriptor. Board ID -1 selects the synthetic board.',
  brainFlowProfileDevice:
    'Match the exact board model below. Supply the BoardController path, source identity and the connection settings for that model.',
  profileSerialDevice:
    'Choose a serial port and match the firmware and baud rate in the profile. Enable a start command only when the board requires it. A metric label applies to the whole packet.',
  profileBleDevice:
    'Choose the device from a user action. The stream names in the mapping must match the notifications selected at startup. Supply the firmware settings from the profile.',
  nativeHealthDevice:
    'Configure the phone bridge for the correct platform. Ask for sleep access on the phone before reading a date range.',
  heartRateDevice:
    'Call from a Connect button in a browser with Web Bluetooth. Pass the signed-in user ID and select a strap that exposes Heart Rate Measurement.',
  polarDevice:
    'Use the settings advertised by the connected model. Include ppg in config for this example. Only the configured signals can stream.',
  wearDevice:
    'Connect the phone bridge to the paired watch. Use stream IDs reported by that watch for both the mapping and the startup request.',
  zeppSnapshotDevice:
    'Pass the configured snapshot client for the selected wearer. Read the latest available snapshot after the watch and companion have synced.',
};

function instructions(m, h) {
  const { args = [], start, fields, inputType, read } = h.example;
  const parts = [];
  if (preparations[h.name]) parts.push(preparations[h.name]);
  else if (h.usage.client)
    parts.push(
      'Use the authorized account and check the [provider guide](' +
        m.guide +
        ') for grants and query limits.',
    );
  else if (h.usage.mapping)
    parts.push(
      'This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](' +
        m.guide +
        ') to choose the transport and fill in the options.',
    );
  else if (args.includes('mapping') || args.includes('bindings'))
    parts.push(
      'Map the channels or records you need to metric names. The mapping determines which readings the handle offers.',
    );
  else if (args.length)
    parts.push(
      'Supply ' +
        args.map(tick).join(', ') +
        ' when creating the driver. See the [driver guide](' +
        m.guide +
        ') for the accepted values.',
    );
  if (start?.includes('targetUserId') && h.name !== 'heartRateDevice')
    parts.push(
      'Use the signed-in wearer’s ID for ' + tick('targetUserId') + '.',
    );
  if (args.includes('{ startOnSetup: true }')) {
    parts.push(
      'This sends the profile’s start command when you connect. Omit the third argument if your device is already sending samples.',
    );
    if (m.id === 'muse')
      parts.push(
        'This resumes the current preset on a classic Muse. [Choose a preset](../../../docs/sensors/DEVICE-PROFILES.md) first if needed. For Muse S Athena use the BrainFlow example below.',
      );
  }
  if (start?.includes('setup')) {
    const type = inputType ? ' (' + tick(inputType) + ')' : '';
    const required = fields?.filter((key) => !start.includes(key + ':'));
    parts.push(
      required?.length
        ? 'Include ' +
            required.map(tick).join(', ') +
            ' in ' +
            tick('setup') +
            type +
            '.'
        : 'Pass the [connection or input settings](' +
            m.guide +
            ') as ' +
            tick('setup') +
            type +
            '.',
    );
  }
  if (!read)
    parts.push(
      'Choose ' +
        tick('metric') +
        ' from ' +
        tick('device.capabilities().read') +
        ' and pass its query as ' +
        tick('request') +
        '. Use ' +
        tick('undefined') +
        ' for a read with no options.',
    );
  else if (read.includes('request') && !h.usage.query)
    parts.push(
      'Supply the query for ' +
        tick(read.split('(')[0]) +
        ' as ' +
        tick('request') +
        '.',
    );
  return parts.join(' ');
}

function example(m, h) {
  assert(h.example, 'Missing setup example for ' + m.id + '/' + h.name);
  const { args = [], start, read } = h.example;
  const key =
    read && read[3].toLowerCase() + read.slice(4, read.indexOf('('));
  const register = h.name + '(' + args.join(', ') + ')';
  const open = "health.start('sensor'" + (start ? ', ' + start : '') + ')';
  const declaration = 'const sensor = ' + register + ';';
  const client = h.usage.client;
  const startLine = '  const device = await ' + open + ';';
  const lines = [
    "import { createHealthApi } from 'health-codec/api';",
    (h.name.length + h.import.length > 56
      ? 'import {\n  ' + h.name + ',\n}'
      : 'import { ' + h.name + ' }') +
      " from '" +
      h.import +
      "';",
    ...(client
      ? [
          (client.make.length + client.from.length > 56
            ? 'import {\n  ' + client.make + ',\n}'
            : 'import { ' + client.make + ' }') +
            " from '" +
            client.from +
            "';",
          '',
          'const client = ' + client.make + '(clientOptions);',
        ]
      : ['']),
    ...(h.usage.delivery === 'Phone health history'
      ? [
          'const toTimeMs = Date.now();',
          'const request = { fromTimeMs: toTimeMs - 86_400_000, toTimeMs };',
          '',
        ]
      : []),
    declaration.length < 79
      ? declaration
      : 'const sensor = ' + h.name + '(\n  ' + args.join(',\n  ') + ',\n);',
    'const health = createHealthApi({ sensor });',
    '',
    'try {',
    startLine.length < 79
      ? startLine
      : "  const device = await health.start('sensor', {\n    " +
        start.slice(2, -2).split(', ').join(',\n    ') +
        ',\n  });',
    '',
  ];
  if (!read) {
    lines.push(
      '  if (!device.capabilities().read.includes(metric)) {',
      "    throw new Error('Choose a metric registered for this device');",
      '  }',
      '',
    );
  }
  lines.push(
    '  const result = await device.' +
      (read ?? 'read(metric, request)') +
      ';',
    '',
    "  if (result.status === 'ok') {",
    key
      ? '    console.log(result.data.' + key + ');'
      : '    console.log(result.data);',
    '  } else {',
    '    console.error(result.status);',
    '  }',
    '} finally {',
    '  await health.close();',
    '}',
  );
  return [
    '### ' + h.usage.delivery + ' · ' + tick(h.name),
    '#### Setup',
    routeSetup(h),
    instructions(m, h),
    inputs(h),
    '~~~js\n' +
      lines.slice(0, lines.indexOf('try {')).join('\n').trimEnd() +
      '\n~~~',
    '#### Connect and read once',
    '~~~js\n' + lines.slice(lines.indexOf('try {')).join('\n') + '\n~~~',
    operations(h),
    cleanup(h),
  ]
    .filter(Boolean)
    .join('\n\n');
}

function cleanup(h) {
  const { delivery, streams, recording } = h.usage;
  const steps = [];
  if (streams) {
    steps.push(
      'To end a subscription early, call ' +
        tick('await live.stop()') +
        ' outside the callback. Inside the callback, return ' +
        tick('false') +
        '.',
    );
    if (recording)
      steps.push(
        'For a recording, call ' +
          tick('await recording.stop()') +
          ' and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.',
      );
    steps.push(
      'For the complete readings example, leave the loop with ' +
        tick('break') +
        ' and await the final write.',
    );
  }
  steps.push(
    'Keep ' +
      tick('await health.close()') +
      ' in ' +
      tick('finally') +
      ' as shown above. Use ' +
      tick('await device.disconnect()') +
      ' instead when other devices must stay connected.',
  );
  const extra = {
    'Cloud request':
      'Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.',
    'Phone health history':
      'Save the cursor only after storing its page. Closing the handle leaves the phone’s permission settings unchanged.',
    'Synced watch snapshot':
      'The watch uploader runs independently. Stop any refresh timer your app started.',
    'BrainFlow board session':
      'Stop the recorder before closing the board session. A reader finishing can leave acquisition active until disconnect.',
    'LSL feed':
      'Closing an inlet leaves an external publisher running. Stop any separate outlet you own.',
    'Recording or file':
      'Let the reader reach the end or stop it early. Release any file handles your app kept open.',
    'Paired watch session':
      'Disconnect the session to release watch sampling. Finish an active exercise first if you need its result.',
    'Device status and controls':
      'Stop active output using the control supported by this device before closing the app.',
  };
  if (extra[delivery]) steps.push(extra[delivery]);
  return (
    '#### Cleanup\n\n' +
    steps.map((line, i) => i + 1 + '. ' + line).join('\n')
  );
}

export function driverGuide(m) {
  const handles = [...(m.commonHandles ?? [])];
  if (!handles.length) {
    assert(accessTitles[m.access.kind], m.id);
    return [
      installation(m),
      (m.access.kind === 'access-gated' ? '## ' : '## Setup\n\n### ') +
        accessTitles[m.access.kind] +
        '\n\n' +
        m.access.description +
        '\n\n[Requirements and supported operations](' +
        m.guide +
        ')',
      decoderExample(m.id),
      !['access-gated', 'pipeline', 'protocol'].includes(m.access.kind) &&
        '## Cleanup\n\nDecoding a frame opens no connection. Stop your input loop and close the port or device you used to supply bytes.',
    ]
      .filter(Boolean)
      .join('\n\n');
  }
  if (m.id === 'bluetooth-standard')
    handles.sort(
      (a, b) =>
        Number(b.name === 'heartRateDevice') -
        Number(a.name === 'heartRateDevice'),
    );
  const [first, ...others] = handles;
  const parts = [
    installation(m),
    '## Device API',
    'Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check ' +
      tick('device.capabilities()') +
      ' for the metrics and commands registered for your setup. Permissions and firmware can further limit access.',
    ...(handles.length > 1
      ? [
          '**Choose a route** · ' +
            [...new Set(handles.map((h) => h.usage.delivery))].join(' · ') +
            '. Expand the other options below for their setup and examples.',
        ]
      : []),
    example(m, first),
    'The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use ' +
      tick('result.raw') +
      ' for the original payload and ' +
      tick('device.api') +
      ' for driver methods while connected.',
    'Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)',
  ];
  if (others.length) {
    parts.push('## Other ways to connect or read');
    for (const h of others) {
      parts.push(
        '<details>\n<summary>' +
          h.name +
          ' · ' +
          h.usage.delivery +
          ' · ' +
          h.import +
          '</summary>\n\n' +
          example(m, h) +
          '\n\n</details>',
      );
    }
  }
  return parts.join('\n\n');
}
