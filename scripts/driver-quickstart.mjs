// The starter uses named arguments so copied JavaScript never relies on globals
// from the documentation checker. Keep factory-specific setup here.
const tick = (value) => '`' + value + '`';
export const metricOf = (call) =>
  call && call[3].toLowerCase() + call.slice(4, call.indexOf('('));
const labels = {
  nirs: 'Near-infrared measurements (NIRS)',
  ppg: 'Optical pulse (PPG)',
  ecg: 'Heart electrical signal (ECG)',
  eeg: 'Brain activity (EEG)',
  emg: 'Muscle activity (EMG)',
  eog: 'Eye movement (EOG)',
  eda: 'Skin conductance (EDA)',
  hrv: 'Beat intervals or variability (HRV)',
  profile: 'Profile or device status',
  accelerometer: 'Motion',
  gyroscope: 'Rotation',
  events: 'Events',
};
export function label(key) {
  if (!key) return 'Choose a reading';
  return (
    labels[key] ??
    key[0].toUpperCase() +
      key.slice(1).replace(/[A-Z]/g, (c) => ' ' + c.toLowerCase())
  );
}

const hint = {
  targetUserId: 'The ID your app uses for the person who owns these readings.',
  connectionId: 'A new ID for this connection. Use crypto.randomUUID().',
  deviceId: 'The ID of the device or store you selected.',
  libraryPath:
    'Full path to the native library on the computer that runs Node.',
  uid: 'The unique ID of the running EEG publisher. Get it from resolveLslStreams().',
  params:
    'The connection settings for this board, such as its serial port or IP address.',
  mapping: 'Match the channel names in your source to the readings you want.',
  bindings: 'Match your actual sensor IDs to the readings you want.',
  metrics: 'An array of the measurements you want to enable.',
  metric:
    'Leave this out on the first run to list readings. Then pass one name from that list.',
  client: 'The connected client for this device or account.',
  clientOptions: 'The connection and authorization settings for this account.',
  request:
    'The options for this reading. Pass undefined if this reading takes no options.',
  input: 'The data or connection your app gives the driver.',
  setup: 'The value passed to the connection function when the driver starts.',
  config: 'Choose the signals and settings supported by your model.',
  connect: 'A function that opens the connection when called.',
  open: 'A function that opens the data each time you read it.',
  files: 'Functions that open the files you have.',
  xml: 'The exported XML data.',
  selection: 'Choose the channels or sensors to use.',
  options: 'Settings for this driver.',
  settings: 'Settings for this device.',
  snapshot:
    'One decoded Zepp snapshot from your receiver or an authorized archive.',
  serialNumber: 'The serial number of the selected device.',
  channels: 'EEG row keys reported by BrainFlow for preset 0.',
  model: 'The exact model you are using.',
  selectedModel: 'The exact model printed on the device.',
  selected: 'Choose the signals to read from the selected Checkme recording.',
  channel: 'The channel number assigned to this sensor.',
  inputOptions: 'The recording source and the settings for opening its files.',
  format: 'Match the output format configured on your device.',
  kind: 'Choose the format or device type the driver should use.',
  layout: 'Column order and channel definitions for the incoming data.',
  profile: 'The model or data format that matches the source.',
  nodeId: 'The paired watch ID returned by the phone.',
  bridge: 'The phone connection to the native health store.',
  storeId: 'An ID for this phone’s health store.',
  date: 'The day to request in YYYY-MM-DD format.',
};

const setupBySource = {
  'AcqKnowledge snapshot':
    'Use the settings for the AcqKnowledge connection that supplies the recording.',
  'LabChart recording':
    'Choose the LabChart recording that your reader should open.',
  'File or network feed':
    'Pass the file or connection settings that your reader expects.',
  'LSL feed':
    'The input for your inlet opener. Pass an empty object if your opener already knows which publisher to use.',
  'App-supplied data':
    'The input needed by your data source. Pass an empty object if the app has already configured the source.',
  'Recording or file':
    'The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file.',
  'Network feed':
    'The connection settings your network reader needs to reach the sender.',
  'Serial feed':
    'Provide the source identity and the function that opens the selected port.',
  'Live SDK subscription':
    'Include the exact device ID as deviceId and an authenticate function that signs in through your SDK.',
  'Live Cortex subscription':
    'Include the source, headsetId, expectedUser and credentials function from the Cortex example.',
  'Bluetooth session':
    'The Bluetooth device or adapter selected for this connection.',
};

const sourceSetup = (id, transport) => [
  '  source: {',
  '    targetUserId,',
  '    deviceId: ' + id + ',',
  '    connectionId: crypto.randomUUID(),',
  "    transport: '" + transport + "',",
  '  },',
];

export function starter(m, h) {
  const { args = [], read } = h.example;
  const { client, delivery, query } = h.usage;
  const inputs = new Map();
  const lines = [];
  const imports = [];
  let start = h.example.start;
  const add = (key, extra) => {
    const info = extra ?? h.usage.inputs?.[key];
    const fields = info?.match(/\{ (.+) \}$/)?.[1];
    const description =
      (key === 'metric' &&
        read &&
        'Pass the measurement name used to set up this device.') ||
      (key === 'setup' && !info && setupBySource[delivery]) ||
      hint[key] ||
      'Choose the value for your device in the linked settings guide.';
    inputs.set(
      key,
      description +
        (fields
          ? ' Include ' + fields.split(', ').map(tick).join(', ') + '.'
          : info
            ? ' ' + tick(info) + '.'
            : ''),
    );
  };
  const special = [
    'nativeHealthDevice',
    'zeppSnapshotDevice',
    'empaticaE4Device',
    'viatomDevice',
  ];
  if (!special.includes(h.name)) {
    for (const arg of args) {
      if (!/^\w+$/.test(arg)) continue;
      if (arg === 'client' && client) {
        const fields = [...client.fields];
        if (h.name === 'ouraDevice') fields.push('accessToken');
        add('clientOptions', '{ ' + fields.join(', ') + ' }');
      } else add(arg);
    }
  }
  if (client) {
    lines.push('const client = ' + client.make + '(clientOptions);');
  }
  if (start?.includes('targetUserId')) add('targetUserId');
  if (h.name === 'viatomDevice') {
    add('targetUserId');
    imports.push("import { viatomGatt } from 'health-codec/local/viatom';");
    lines.push(
      "const family = 'oxy2';",
      'const ring = await navigator.bluetooth.requestDevice({',
      "  filters: [{ namePrefix: 'O2' }],",
      '  optionalServices: [viatomGatt[family].service],',
      '});',
      'const input = {',
      '  family,',
      '  device: ring,',
      '  expectedDeviceId: ring.id,',
      '  source: {',
      '    targetUserId,',
      '    deviceId: ring.id,',
      '    connectionId: crypto.randomUUID(),',
      "    transport: 'web-bluetooth',",
      '  },',
      '};',
    );
  } else if (h.name === 'lslDevice') {
    add('libraryPath');
    add('uid');
    add('targetUserId');
    lines.push(
      'const setup = {',
      '  libraryPath,',
      "  selector: { property: 'uid', value: uid },",
      ...sourceSetup('uid', 'lsl'),
      '};',
    );
  } else if (['brainFlowDevice', 'brainFlowProfileDevice'].includes(h.name)) {
    const demo = h.name === 'brainFlowDevice';
    add('libraryPath');
    if (!demo) {
      add('targetUserId');
      add('deviceId');
      if (m.id !== 'oymotion') add('params');
      if (['biolistener', 'oymotion'].includes(m.id))
        inputs.set(
          'allowDiscovery',
          'Pass ' +
            tick('true') +
            ' only if you accept the first available device. Keep other devices disconnected.',
        );
    }
    lines.push(
      ...(demo
        ? ["const targetUserId = 'demo';", "const channels = ['row:1'];"]
        : []),
      'const setup = {',
      '  libraryPath,',
      ...(demo
        ? ['  boardId: -1,', '  presets: [0],']
        : m.id === 'oymotion'
          ? []
          : ['  params,']),
      ...(inputs.has('allowDiscovery') ? ['  allowDiscovery,'] : []),
      ...sourceSetup(demo ? "'synthetic-board'" : 'deviceId', 'brainflow'),
      '};',
    );
  } else if (h.name === 'zeppSnapshotDevice') {
    add('snapshot');
    lines.push('const client = { readSnapshot: () => snapshot };');
  } else if (h.name === 'empaticaE4Device') {
    add('files');
  } else if (h.name === 'nativeHealthDevice') {
    const make =
      m.id === 'apple-health' ? 'createHealthKit' : 'createHealthConnect';
    imports.push('import { ' + make + " } from 'health-codec/local/health';");
    add('bridge');
    add('targetUserId');
    add('storeId');
    lines.push(
      'const client = ' + make + '({',
      '  bridge,',
      '  targetUserId,',
      '  deviceId: storeId,',
      '  connectionId: crypto.randomUUID(),',
      '});',
    );
    start = "{ metrics: ['sleep'], requestPermissions: true }";
  } else if (delivery === 'Phone health history') {
    start = "{ metrics: ['sleep'], requestPermissions: true }";
  } else if (
    [
      'fhirDevice',
      'forceDimensionDevice',
      'novintFalconDevice',
      'openHapticsDevice',
      'sensoDevice',
      'ultraleapHapticsDevice',
      'nexusFileDevice',
    ].includes(h.name)
  ) {
    start = '{}';
  } else if (
    h.example.inputType === 'PolarSetup' ||
    h.example.inputType === 'XiaomiHeartRateSetup'
  ) {
    add('targetUserId');
    start = '{ targetUserId, connectionId: crypto.randomUUID() }';
  } else if (start?.includes('setup')) {
    const fields = h.example.fields?.filter(
      (key) => !start.includes(key + ':'),
    );
    add(
      'setup',
      fields?.length ? '{ ' + fields.join(', ') + ' }' : h.example.inputType,
    );
  } else if (['files', 'xml'].includes(start)) add(start);
  if (!read) {
    add('metric');
    add('request');
  } else if (delivery === 'Phone health history') {
    lines.push(
      'const toTimeMs = Date.now();',
      'const request = { fromTimeMs: toTimeMs - 86_400_000, toTimeMs };',
    );
  } else if (read.includes('request')) {
    if (query?.includes('{ date }')) {
      add('date');
      lines.push('const request = { date };');
    } else if (query?.includes('{ fromMs, toMs }')) {
      lines.push(
        'const toMs = Date.now();',
        'const request = { fromMs: toMs - 86_400_000, toMs };',
      );
    } else add('request', query);
  }
  const keys = [...inputs.keys()];
  const params = keys.length ? '{ ' + keys.join(', ') + ' }' : '';
  return { start, inputs, lines, imports, params };
}

export function firstRun(m, h, plan) {
  const { inputs, params } = plan;
  const { delivery, client, payloads } = h.usage;
  const selected = metricOf(h.example.read);
  const fields = payloads?.[selected]?.slice(0, 3);
  const firstParams = selected
    ? params
    : '{ ' +
      [...inputs.keys()]
        .filter((key) => !['metric', 'request'].includes(key))
        .join(', ') +
      ' }';
  const call = 'await runSensor(' + firstParams + ')';
  const next =
    h.usage.reads instanceof Array &&
    h.usage.reads.find(
      (other) =>
        metricOf(other) !== selected &&
        (other.endsWith('()') ||
          (other.endsWith('(request)') &&
            h.example.read.endsWith('(request)'))),
    );
  const switchReading = !selected
    ? 'Pick a name from ' +
      tick('read') +
      ' for one reading' +
      (h.usage.streams
        ? ' or from ' + tick('stream') + ' for the subscription example'
        : '') +
      '. Set ' +
      tick('metric') +
      ' to that name. Set ' +
      tick('request') +
      ' to the options for that reading, or ' +
      tick('undefined') +
      ' if it takes none. Run ' +
      tick('await runSensor(' + params + ')') +
      '.'
    : next
      ? 'To try ' +
        label(metricOf(next)).toLowerCase() +
        ', change ' +
        tick('device.' + h.example.read) +
        ' to ' +
        tick('device.' + next) +
        ' in the task. ' +
        (delivery === 'Phone health history'
          ? 'Also request permission for ' +
            tick(metricOf(next)) +
            ' in ' +
            tick('metrics') +
            '. '
          : '') +
        (next.includes('request')
          ? 'Check the request options for this reading. '
          : '') +
        'Look under ' +
        tick('result.data.' + metricOf(next)) +
        '.'
      : '';
  const special = {
    viatomDevice:
      'For an O2Ring using the oxy2 protocol, turn on the ring and select it from the Bluetooth picker. Match the name prefix to the ring. For a different model, check the [model list](../../../docs/home-health/viatom/VIATOM.md) before connecting.',
    brainFlowProfileDevice:
      'Use this setup for ' +
      (h.example.args?.[0] || '') +
      '. ' +
      (['ironbci', 'neuropawn', 'pieeg', 'shimmer'].includes(m.id)
        ? 'Set ' + tick('params.serial_port') + ' to the port for your board.'
        : ['enophone', 'synchroni'].includes(m.id)
          ? 'Set ' +
            tick('params.mac_address') +
            ' to the paired device identifier.'
          : m.id === 'biolistener'
            ? 'Set ' +
              tick('params.ip_address') +
              ' to the local IPv4 address and ' +
              tick('params.ip_port') +
              ' to the starting port.'
            : 'Check the [board settings](../../../docs/reference/SUPPORT.md#brainflow-model-profiles) before starting.'),
    lslDevice:
      'Start the EEG publisher first. On the same computer, install liblsl and run ' +
      tick('npm install koffi@3.3.3') +
      '. [Find the publisher ID](../../../docs/start/RECIPES.md#native-lsl-inlet).',
    brainFlowDevice:
      'Try the synthetic board first. Install BoardController and run ' +
      tick('npm install koffi@3.3.3') +
      '. Board −1 generates test data. For hardware, set the board ID, connection settings and EEG channel rows for that model.',
    zeppSnapshotDevice:
      'This reads one saved watch update. Pass a fresh snapshot each time. [Set up watch uploads](../../../docs/start/RECIPES.md#zepp-watch-to-google-drive-and-sheets) if you need the data source.',
    empaticaE4Device:
      'Unzip an E4 export. Choose HR.csv in a file picker and use the selected File as ' +
      tick('hrFile') +
      '. Pass ' +
      tick('{ HR: () => hrFile }') +
      ' as ' +
      tick('files') +
      '. Add other files beside HR, such as ' +
      tick('ACC: () => motionFile') +
      ' and ' +
      tick('IBI: () => beatFile') +
      '.',
    nativeHealthDevice:
      'Call from a permission button in the mobile app. Use ' +
      tick('createCapacitorHealthBridge()') +
      ' from ' +
      tick('health-codec-native') +
      ' for the [phone bridge](../../../docs/start/RECIPES.md#healthkit-or-health-connect-history). This asks to read sleep from the past 24 hours.',
    wearDevice:
      'Pair the watch first. Get its node ID from ' +
      tick('client.devices()') +
      ' and check that the watch offers ' +
      tick('android.accelerometer') +
      '.',
  }[h.name];
  const heading =
    delivery === 'Phone health history'
      ? 'Sync the device to the phone’s health store first. Use the source app IDs from that store. Call from a permission button to request the last 24 hours of sleep. [Set up the phone bridge](' +
        m.guide +
        ').'
      : client
        ? 'Run on your server. Use an authorized account. ' +
          (client.fields.includes('request')
            ? tick('clientOptions.request') +
              ' is your HTTP function. It takes a request object and returns ' +
              tick('{ data, headers }') +
              '. '
            : '') +
          'Keep account tokens on the server. [Account setup](' +
          m.guide +
          ').'
        : '';
  const details = [];
  if (inputs.size)
    details.push(
      '| Pass in | Where it comes from |\n| --- | --- |\n' +
        [...inputs]
          .map(
            ([key, description]) =>
              '| ' +
              tick(key) +
              ' | ' +
              description.replaceAll('|', '&#124;') +
              ' |',
          )
          .join('\n'),
    );
  if ([...inputs.values()].some((v) => v.includes(tick('source'))))
    details.push(
      'For ' +
        tick('source') +
        ', use the person’s ID (' +
        tick('targetUserId') +
        '), the selected device ID (' +
        tick('deviceId') +
        '), a fresh ' +
        tick('connectionId') +
        ' from ' +
        tick('crypto.randomUUID()') +
        ' and the connection type (' +
        tick('transport') +
        ').',
    );
  const where =
    h.import.startsWith('health-codec-node/') || client
      ? 'Save this as ' + tick('sensor.mjs') + ' in your Node app.'
      : 'Copy the whole block into your app’s JavaScript module.';
  const gesture =
    ['Live Bluetooth', 'Live serial'].includes(delivery) ||
    h.name === 'viatomDevice';
  const action = gesture ? 'Call it from your Connect button' : 'Run it with';
  const show = selected
    ? 'the reading under ' + tick(selected)
    : 'the names your setup enabled';
  return {
    special: special || heading,
    details,
    run:
      where +
      (gesture && params === '{ targetUserId }'
        ? ''
        : ' ' + action + (gesture ? ' with ' : ' ') + tick(call) + '.'),
    output:
      '**What you should see** · The console shows ' +
      show +
      (fields?.length ? '. Look for ' + fields.map(tick).join(', ') : '') +
      (selected
        ? '. The connection closes after the read.'
        : '. This first call closes after listing the names.') +
      (switchReading ? '\n\n' + switchReading : ''),
  };
}

const jobs = {
  cronometer: [
    'Read a food diary export',
    'Export the servings CSV. Read the file into a Uint8Array named @bytes@. In the example, replace @consume@ with @console.log@ to inspect a test row.',
    'CSV API and data preservation',
    'One row per entry, including the original column values.',
  ],
  withings: [
    'Sync an authorized account',
    'On your Node server, set the two Withings environment variables and the callback URL registered for your app. Choose where to save sync progress. Connect one test account before scheduling regular updates.',
    'Access and setup',
    'The first sync stores the records that account has granted access to.',
  ],
  astm: [
    'Read a saved lab message',
    'Start with a test capture. Pass its incoming bytes as a Uint8Array named @capturedIncomingBytes@. The example processes the message locally and sends no replies.',
    'Three independent boundaries',
    'Decoded records when the last frame arrives.',
  ],
  epic: [
    'Read one report',
    'Get the site’s FHIR address, a function that returns the signed-in user’s authorized token and a test report ID. Pass them as @approvedSiteFhirUrl@, @getAccessToken@ and @selectedReportId@.',
    '',
    'The variable @report@ holds the response to the DiagnosticReport request.',
  ],
  'fhir-bulk': [
    'Export a group of records',
    'Use an approved test group, the site’s FHIR and status addresses, and its token provider. Set the polling interval to the value the site allows. The example starts an export job.',
    'Few-line workflow',
    'A list of files when the job finishes. Check each result category before saving.',
  ],
  'hl7-v2': [
    'Read a test message',
    'Use a test MLLP capture. Replace @hostQueue@ with @console.log@ for synthetic data and pass each chunk of bytes to @receive@ in order.',
    'Minimal receive path',
    'One parsed message per complete frame and the value in field 5 of the OBX segment, if present.',
  ],
  dicomweb: [
    'Find an imaging study',
    'Set the imaging server address, token provider and an authorized test patient ID. Run through @pacs.search.studies@ first. Choose identifiers from the server results before requesting images.',
    'Minimal native workflow',
    'Study search results. The next call fetches metadata for a selected image.',
  ],
  openigtlink: [
    'Receive an image',
    'Run the Node example on a computer that can reach the approved image sender. Set its address and port. Supply @consumeImage@ to handle incoming image bytes.',
    'Minimal image workflow',
    'Image bytes and dimensions as the sender produces frames.',
  ],
};

export function otherStart(m) {
  if (m.access.kind === 'access-gated')
    return 'This page covers access requirements. There is no device connection to run yet.';
  const job = jobs[m.id];
  if (!job)
    return 'Try the example with the included test bytes first. Run it in a JavaScript module. The console shows how the decoder groups the fields. Use real device bytes for actual readings.';
  const [action, input, section, output] = job;
  const anchor = section
    ? '#' + section.toLowerCase().replaceAll(' ', '-')
    : '';
  return [
    '**' + action + '**',
    '1. ' + input,
    '2. Open the [code example](' +
      m.guide +
      anchor +
      ') and supply those inputs.',
    '3. Check the result. ' + output,
  ]
    .join('\n')
    .replaceAll('@', '`');
}

const choices = {
  polarAccessLinkDevice: 'Saved workouts and health records',
  polarDevice: 'Live electrical, optical or motion signals',
  polarPpiDevice: 'Time between detected pulses',
  samsungHealthDevice: 'Records synced to the phone',
  samsungRunningDevice: 'An exercise session on the paired watch',
  heartRateDevice: 'Heart rate from a strap',
  standardBleDevice: 'Other standard Bluetooth measurements',
  empaticaE4Device: 'E4 files, such as HR.csv or ACC.csv',
  empaticaRawDevice: 'EmbracePlus signal samples',
  empaticaBiomarkerDevice: 'EmbracePlus summary measurements',
  androidViewFeedbackDevice: 'Feedback on a screen interaction',
  androidVibratorDevice: 'One vibration motor',
  androidVibratorManagerDevice: 'Choose among vibration motors',
  uikitFeedbackDevice: 'iPhone interface feedback',
  appKitFeedbackDevice: 'Mac interface feedback',
  watchKitFeedbackDevice: 'Apple Watch feedback',
  gameControllerHapticsDevice: 'A connected game controller',
  appleHapticsDevice: 'Core Haptics patterns',
};

export function routeTitle(h) {
  const key = metricOf(h.example.read);
  const source = h.usage.delivery;
  const model = h.example.args?.[0]?.match(/^'([^']+)'$/)?.[1];
  const kind = h.import.startsWith('health-codec-node/')
    ? 'Node'
    : h.import.startsWith('health-codec-zepp/')
      ? 'Zepp'
      : 'Core';
  const name =
    choices[h.name] ??
    (h.name.startsWith('viatom')
      ? h.name
          .replace(/^viatom|Device$/g, '')
          .replace(/([a-z])([A-Z])/g, '$1 $2') || 'O2Ring'
      : model && h.name === 'brainFlowProfileDevice'
        ? model
        : key
          ? label(key)
          : 'Your selected channels');
  return { name, source, kind };
}

function chooseRoute(handles) {
  const rows = handles.map((h, i) => {
    const { name, source, kind } = routeTitle(h);
    const target = i === 0 ? 'setup' : 'option-' + i;
    const action = h.usage.recording
      ? 'Read, subscribe, collect samples'
      : h.usage.streams
        ? 'Read, subscribe, save messages'
        : h.usage.delivery === 'Device status and controls'
          ? 'Check support, send commands'
          : 'Request records';
    return (
      '| [' +
      name +
      '](#' +
      target +
      ') | ' +
      source +
      ' · ' +
      kind +
      ' | ' +
      action +
      ' |'
    );
  });
  const table = [
    '| Choose an example | Connection and package | What it shows |',
    '| --- | --- | --- |',
    ...rows,
  ].join('\n');
  return rows.length <= 7
    ? table
    : '<details>\n<summary>Choose from ' +
        rows.length +
        ' examples by model or task</summary>\n\n' +
        table +
        '\n\n</details>';
}

export function quickStart(m, handles) {
  const [h] = handles;
  const { streams, recording, delivery, commands } = h.usage;
  const sections = ['## Quick start'];
  if (handles.length > 1)
    sections.push(
      chooseRoute(handles),
      'The first example is open below. For a different one, follow its link and expand the heading.',
    );
  const key = metricOf(h.example.read);
  const firstTask = !key
    ? 'See which readings you enabled'
    : delivery === 'Device status and controls'
      ? 'Check the device before sending feedback'
      : 'Read ' +
        label(key).replace(/^[A-Z][a-z]/, (a) => a.toLowerCase()) +
        ' once';
  const tasks = [
    '1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).',
    '2. [' +
      firstTask +
      '](#connect-and-read-once). Check the console for the result.',
    '3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.',
  ];
  const jobs = [];
  if (streams) jobs.push('[Show each reading](#subscribe-to-readings)');
  if (recording)
    jobs.push(
      '[Wait for one batch](#wait-for-a-batch)',
      '[Collect repeated batches](#record-numeric-samples-in-batches)',
    );
  if (streams)
    jobs.push(
      '[Save full messages](#record-complete-readings)',
      '[Handle errors and stops](#handle-events-and-stops)',
    );
  else if (delivery === 'Phone health history')
    jobs.push('[Save changes](#save-a-page-of-changes)');
  else if (['googleHealthDevice', 'ouraDevice', 'whoopDevice'].includes(h.name))
    jobs.push('[Save pages](#save-up-to-two-sleep-pages)');
  else if (delivery !== 'Device status and controls')
    jobs.push('[Save a response](#save-a-response)');
  if (
    commands?.some((name) =>
      ['describe', 'snapshot', 'status', 'getDeviceSampleRate'].includes(name),
    )
  )
    jobs.push('[Try a command](#device-commands)');
  if (practice[h.name])
    jobs.unshift('[Try sample data](#try-it-without-a-device-or-account)');
  sections.push(tasks.join('\n'));
  if (jobs.length) sections.push(jobs.join(' · '));
  return sections.join('\n\n');
}

// Small, deterministic examples readers can append to the starter without credentials.
export const practice = {
  zeppSnapshotDevice: {
    lines: [
      'await runSensor({',
      '  snapshot: {',
      "    schema: 'health-codec.zepp.snapshot.v1',",
      '    observedAt: 0,',
      '    heartRate: { current: 72 },',
      '  },',
      '});',
    ],
    expected: 'current: 72',
  },
  ouraDevice: {
    lines: [
      'await runSensor({',
      '  clientOptions: {',
      '    sandbox: true,',
      '    async request() {',
      '      return {',
      '        headers: {},',
      "        data: { data: [{ id: 'demo-night' }], next_token: null },",
      '      };',
      '    },',
      '  },',
      '});',
    ],
    expected: 'demo-night',
  },
  empaticaE4Device: {
    lines: [
      '// Start time, sample rate and three heart rate readings.',
      "const csv = '1700000000\\n1\\n70\\n71\\n72\\n';",
      'await runSensor({ files: { HR: () => csv } });',
    ],
    expected: '70, 71, 72',
  },
};

export function tryNow(h, plan) {
  const demo = practice[h.name];
  if (demo)
    return [
      '##### Try it without a device or account',
      'Save the block above as ' +
        tick('sensor.mjs') +
        '. Add these lines at the bottom and run ' +
        tick('node sensor.mjs') +
        '. Look for ' +
        tick(demo.expected) +
        ' in the output. Remove these test lines when you connect your own data.',
      ['~~~javascript', ...demo.lines, '~~~'].join('\n'),
    ].join('\n\n');
  if (
    plan.params === '{ targetUserId }' &&
    (['Live Bluetooth', 'Live serial'].includes(h.usage.delivery) ||
      h.name === 'viatomDevice')
  )
    return [
      'Add ' +
        tick('<button id="connect">Connect</button>') +
        ' to your page. Put this below the function in the same module. Use your own user ID in place of ' +
        tick('demo') +
        ', click Connect and choose the device. Open the browser console to see the result.',
      [
        '~~~javascript',
        "document.querySelector('#connect').addEventListener('click', async () => {",
        "  await runSensor({ targetUserId: 'demo' });",
        '});',
        '~~~',
      ].join('\n'),
    ].join('\n\n');
  return '';
}

export function troubleshooting(h) {
  const { delivery, client, streams } = h.usage;
  const help = {
    'Live Bluetooth':
      'Wake the device, check that another app is not using it, then pair from a button on HTTPS or localhost.',
    'Live serial':
      'Check the port, baud rate and firmware. Close any serial monitor that is using this port.',
    'LSL feed':
      'Check that the publisher is sending data and that its ID still matches. Restarting a publisher can change its ID.',
    'BrainFlow board session':
      'Check the BoardController path and the model settings. Close any other app using the board.',
    'Recording or file':
      'Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.',
    'Phone health history':
      'Check the selected date range, the source app and the phone’s read permissions. An empty page can be valid.',
    'Synced watch snapshot':
      'Confirm the watch has synced and the chosen field is present in the snapshot.',
    'Cloud request':
      'Check the signed-in account, the permissions it granted and the requested dates.',
  }[client ? 'Cloud request' : delivery];
  return (
    '**No data?** ' +
    (help ||
      (streams
        ? 'Check that the source is sending data. Run ' +
          tick('console.log(device.capabilities())') +
          ' inside the task to see which readings your setup enabled.'
        : 'Check the selected source and permissions. Print ' +
          tick('device.capabilities()') +
          ' inside the task to see which requests are available.'))
  );
}
