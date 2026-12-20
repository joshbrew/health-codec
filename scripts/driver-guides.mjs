import assert from 'node:assert/strict';
import {
  firstRun,
  starter,
  metricOf,
  label,
  quickStart,
  routeTitle,
  otherStart,
  practice,
  tryNow,
  troubleshooting,
} from './driver-quickstart.mjs';
import { operations, decoderExample } from './driver-operations.mjs';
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
  bangleDevice:
    'Install the [watch app](../../../docs/wearables/BANGLE.md) and open it on the watch before connecting. Disconnect the Web IDE first.',
  neurosityDevice:
    'Set options.createClient and options.dispose to open and release the SDK. Use the authorized account and select the headset you own.',
  emotivDevice:
    "Sign in to EMOTIV Launcher and approve the app. For EEG, use { eeg: 'eeg' } as the mapping and 'eeg' as the metric. Set up the headset ID, account and credentials as shown in the [connection example](../../../docs/eeg/EMOTIV.md).",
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
  profileSerialDevice:
    'Choose a serial port and match the firmware and baud rate in the profile. Enable a start command only when the board requires it. A metric label applies to the whole packet.',
  profileBleDevice:
    'Choose the device from a user action. The stream names in the mapping must match the notifications selected at startup. Supply the firmware settings from the profile.',
  heartRateDevice:
    'Call from a Connect button in a browser with Web Bluetooth. Pass the signed-in user ID and select a strap that exposes Heart Rate Measurement.',
  polarDevice:
    'Use the settings advertised by the connected model. Include ppg in config for this example. Only the configured signals can stream.',
};

function example(m, h, index) {
  assert(h.example, 'Missing setup example for ' + m.id + '/' + h.name);
  const { args = [], read } = h.example;
  const plan = starter(m, h);
  const { start, params } = plan;
  const { special, details, run, output } = firstRun(m, h, plan);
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
        ]
      : []),
    ...plan.imports,
    '',
    'export async function runSensor(' + params + ') {',
    ...plan.lines,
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
      '  if (metric === undefined) {',
      '    console.log(device.capabilities());',
      '    return;',
      '  }',
      '',
    );
  }
  lines.push('  // Start task');
  if (!read) {
    lines.push(
      '  if (!device.capabilities().read.includes(metric)) {',
      "    throw new Error('Choose a metric registered for this device');",
      '  }',
      '',
    );
  }
  lines.push(
    '  const result = await device.' + (read ?? 'read(metric, request)') + ';',
    '',
    "  if (result.status !== 'ok') throw new Error(result.status);",
    practice[h.name]
      ? '  console.dir(result.data, { depth: 4 });'
      : '  console.log(result.data);',
    '  // End task',
    '} finally {',
    '  await health.close();',
    '}',
  );
  const first = lines.findIndex((line) => line.startsWith('export async'));
  const body = lines
    .slice(first + 1)
    .join('\n')
    .split('\n')
    .map((line) => (line ? '  ' + line : ''));
  const intro = [special || preparations[h.name] || routeSetup(h)].filter(
    Boolean,
  );
  if (h.name === 'brainFlowProfileDevice') intro.unshift(routeSetup(h));
  if (!special && details.length && params !== '{ targetUserId }')
    intro.push('[Find the connection settings and examples](' + m.guide + ').');
  if (args.includes('{ startOnSetup: true }'))
    intro.push(
      'Connecting sends the start command. Remove ' +
        tick('{ startOnSetup: true }') +
        ' if the device is already sending data.' +
        (m.id === 'muse'
          ? ' This uses the current classic Muse preset. For Muse S Athena see the BrainFlow option.'
          : ''),
    );
  const title =
    label(metricOf(read)) + ' · ' + h.usage.delivery + ' · ' + tick(h.name);
  return [
    '### ' + title,
    '#### Setup',
    ...intro,
    ...details,
    '#### Connect and read once',
    run,
    ['~~~js', ...lines.slice(0, first + 1), ...body, '}', '~~~'].join('\n'),
    output,
    tryNow(h, plan),
    troubleshooting(h),
    operations(h),
    cleanup(h),
    '[API reference and types for ' +
      tick(h.name) +
      '](#api-' +
      (index + 1) +
      ')',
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
    '#### Cleanup\n\n' + steps.map((line, i) => i + 1 + '. ' + line).join('\n')
  );
}

export function orderedHandles(m) {
  const handles = [...(m.commonHandles ?? [])];
  if (m.id === 'bluetooth-standard')
    handles.sort(
      (a, b) =>
        Number(b.name === 'heartRateDevice') -
        Number(a.name === 'heartRateDevice'),
    );
  return handles;
}

export function driverGuide(m) {
  const handles = orderedHandles(m);
  if (!handles.length) {
    assert(accessTitles[m.access.kind], m.id);
    return [
      installation(m),
      otherStart(m),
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
  const [first, ...others] = handles;
  const parts = [
    quickStart(m, handles),
    installation(m),
    example(m, first, 0),
    '[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)',
  ];
  if (others.length) {
    parts.push('## Other ways to connect or read');
    for (const [index, h] of others.entries()) {
      const { name, source, kind } = routeTitle(h);
      parts.push(
        '<a name="option-' +
          (index + 1) +
          '"></a>\n\n' +
          '<details>\n<summary>' +
          name +
          ' · ' +
          source +
          ' · ' +
          kind +
          ' · ' +
          h.name +
          '</summary>\n\n' +
          example(m, h, index + 1) +
          '\n\n</details>',
      );
    }
  }
  return parts.join('\n\n');
}
