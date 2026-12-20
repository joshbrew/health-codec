// The examples keep each factory's inferred type, including model and channel choices.
import assert from 'node:assert/strict';
import { orderedHandles } from './driver-guides.mjs';
import { routeTitle, metricOf, starter } from './driver-quickstart.mjs';
import { decoders, feedKey } from './driver-operations.mjs';

export const referenceMarker = '<!-- generated API reference -->';
const code = (value) => '`' + value + '`';
const types = (lines) => ['~~~ts', ...lines, '~~~'].join('\n');
const row = (call, reply) => '| ' + code(call) + ' | ' + reply + ' |';
const list = (values) => values.map(code).join(', ');

// Use the same parameter types in the guide and in the strict TypeScript check.
// Preserve the chosen driver's generics inside the function for the result types.
function inputTypes(m, h, plan) {
  const { inputs, lines } = plan;
  const { args = [], read } = h.example;
  const prefix = [];
  const fields = [];
  const notes = [];
  const driver = 'ReturnType<typeof ' + h.name + '>';
  if (
    ['setup', 'params', 'xml', 'files'].some((k) => inputs.has(k)) ||
    lines.includes('const setup = {')
  ) {
    let definition = driver;
    // Instantiate generic factories before taking their setup type. Otherwise some
    // declarations widen the setup input to unknown when the model is omitted.
    if (
      (h.import.startsWith('health-codec-node/') &&
        h.name === 'nirsitDevice') ||
      [
        'airthingsDevice',
        'aranetDevice',
        'brainFlowDevice',
        'emotivDevice',
        'esphomeWebDevice',
        'esphomeEventDevice',
        'esphomeNativeDevice',
        'iHealthSdkDevice',
        'lslDevice',
        'movesenseDevice',
        'neonDevice',
        'nirsitGatewayDevice',
      ].includes(h.name)
    ) {
      prefix.push('type Selection = Parameters<typeof ' + h.name + '>[0];');
      definition = 'ReturnType<typeof ' + h.name + '<Selection>>';
    } else if (h.name === 'brainFlowProfileDevice') {
      definition = 'ReturnType<typeof brainFlowProfileDevice<' + args[0] + '>>';
    } else if (['neuroskyDevice', 'bitalinoDevice'].includes(h.name)) {
      definition = 'ReturnType<typeof ' + h.name + '<' + args[0] + ', {}>>';
    }
    prefix.push(
      'type Definition = ' + definition + ';',
      "type Settings = Parameters<Definition['setup']>[0];",
    );
  }
  for (const key of inputs.keys()) {
    const index = args.indexOf(key);
    let type;
    let optional = false;
    if (index !== -1) type = 'Parameters<typeof ' + h.name + '>[' + index + ']';
    else if (['setup', 'xml', 'files'].includes(key)) type = 'Settings';
    else if (key === 'params')
      type = "NonNullable<Exclude<Settings, { playback: true }>['params']>";
    else if (key === 'allowDiscovery') type = 'true';
    else if (key === 'metric') {
      type = "import('health-codec/api').HealthMetric";
      optional = true;
    } else if (key === 'request') {
      if (read) {
        const method = read.split('(')[0];
        prefix.push('type Driver = ' + driver + ';');
        type = "Parameters<Driver['" + method + "']>[0]";
      } else {
        type = 'unknown';
        optional = true;
      }
    } else if (key === 'clientOptions')
      type = 'Parameters<typeof ' + h.usage.client.make + '>[0]';
    else if (key === 'snapshot') {
      prefix.push('type Client = Parameters<typeof zeppSnapshotDevice>[0];');
      type = "Awaited<ReturnType<Client['readSnapshot']>>";
    } else if (key === 'bridge')
      type =
        'Parameters<typeof ' +
        (m.id === 'apple-health' ? 'createHealthKit' : 'createHealthConnect') +
        ">[0]['bridge']";
    else {
      assert(
        [
          'targetUserId',
          'libraryPath',
          'deviceId',
          'uid',
          'storeId',
          'date',
        ].includes(key),
        h.name + ' needs a type for ' + key,
      );
      type = 'string';
    }
    fields.push('  ' + key + (optional ? '?' : '') + ': ' + type + ';');
  }
  if (lines.includes('const setup = {'))
    notes.push(
      'Change ' +
        code('const setup =') +
        ' to ' +
        code('const setup: Settings =') +
        '.',
    );
  if (h.name === 'brainFlowDevice')
    notes.push(
      'Declare the channel list as ' +
        '\u0060\u0060const channels: `row:${number}`[]\u0060\u0060' +
        '.',
    );
  if (h.name === 'viatomDevice')
    notes.push(
      'Include the Web Bluetooth types for your browser and end the ' +
        code('input') +
        ' object with ' +
        code('} as const;') +
        '.',
    );
  return [
    '**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.',
    [
      '~~~typescript',
      ...prefix,
      ...(prefix.length ? [''] : []),
      'type SensorInputs = {',
      ...fields,
      '};',
      '~~~',
    ].join('\n'),
    'The typed function starts with ' +
      code(
        'export async function runSensor(' + plan.params + ': SensorInputs) {',
      ) +
      '.',
    ...notes,
  ].join('\n\n');
}

function exampleTypes(h) {
  const { read } = h.example;
  const { streams, recording, api, connection, client, reads } = h.usage;
  const key = metricOf(read);
  const method = read?.split('(')[0];
  const lines = [
    'type DriverArgs = Parameters<typeof ' + h.name + '>;',
    ...(client
      ? ['type ClientOptions = Parameters<typeof ' + client.make + '>[0];']
      : []),
    'type Device = typeof device;',
    "type SetupArgs = Parameters<Device['start']>;",
    '',
    ...(method
      ? [
          "type ReadArgs = Parameters<Device['" + method + "']>;",
          "type Reply = Awaited<ReturnType<Device['" + method + "']>>;",
          'type ' + method.slice(3) + 'Data = typeof result.data.' + key + ';',
        ]
      : ['type SelectedData = typeof result.data;']),
    'type Original = typeof result.raw;',
  ];
  if (Array.isArray(reads) && reads.length > 1) {
    lines.push(
      '',
      "type Readings = import('health-codec/api').HealthBatchResult<",
      '  typeof sensor,',
      ...reads.map((call) => "  | '" + metricOf(call) + "'"),
      ">['data'];",
      '',
    );
  }
  if (api?.length) lines.push("type Native = Device['api'];");
  if (connection?.length)
    lines.push("type Connection = ReturnType<Native['connection']>;");
  if (streams) lines.push("type Listener = ReturnType<Device['subscribe']>;");
  if (recording)
    lines.push(
      "type Recorder = ReturnType<Device['record']>;",
      "type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;",
    );
  return types(lines);
}

function handleReference(m, h, index, link) {
  const {
    api,
    connection,
    commands,
    reads,
    streams,
    recording,
    needsRequest,
    client,
  } = h.usage;
  const { read, args = [], inputType } = h.example;
  const plan = starter(m, h);
  const { start } = plan;
  const { name, source, kind } = routeTitle(h);
  const title = name + ' · ' + source + ' · ' + kind + ' · ' + h.name;
  const table = [
    '| Call | What you get |',
    '| --- | --- |',
    ...(client
      ? [
          row(
            client.make + '(clientOptions)',
            'The client to pass to ' + code(h.name) + '.',
          ),
        ]
      : []),
    row(
      h.name + '(' + args.join(', ') + ')',
      'The driver to register as ' + code('sensor') + '.',
    ),
    row(
      "await health.start('sensor'" + (start ? ', ' + start : '') + ')',
      'The connected ' +
        code('device') +
        '.' +
        (inputType ? ' Settings use ' + code(inputType) + '.' : '') +
        ' Catch setup errors here.',
    ),
    row(
      'device.capabilities()',
      'Available names in ' +
        list(['read', 'stream', 'commands']) +
        ' and sign-in support in ' +
        list(['login', 'refresh']) +
        '.',
    ),
  ];
  if (!read)
    table.push(
      row(
        'await device.read(metric, request)',
        'Check ' +
          code('result.data[metric]') +
          ' against your channel settings. Its type depends on the selected name.',
      ),
    );
  else {
    for (const call of reads ?? [read]) {
      const key = metricOf(call);
      const shown =
        key === metricOf(read) &&
        read.includes('(request)') &&
        call.endsWith('()')
          ? [read, call]
          : [call];
      table.push(
        '| ' +
          shown.map((c) => code('await device.' + c)).join(' or ') +
          ' | ' +
          code('result.data.' + key) +
          ' |',
      );
    }
    if (reads?.length > 1)
      table.push(
        row(
          'await device.getData(requests)',
          'Pass one key per reading with its options or ' +
            code('undefined') +
            '. Check ' +
            code('results') +
            ' for each status if the overall status is ' +
            code('partial') +
            '.',
        ),
      );
  }
  if (streams) {
    const key = feedKey(h);
    const selection = key ? "'" + key + "'" : 'metric';
    const query = key ? (needsRequest ? ', streamRequest' : '') : ', request';
    table.push(
      row(
        'device.subscribe(' + selection + ', callback' + query + ')',
        'A ' +
          code('Subscription') +
          '. Your callback receives the value first and the full reading second. Return ' +
          code('false') +
          ' to finish.',
      ),
      row(
        'device.stream(' + selection + query + ')',
        'An async iterator. Use ' +
          code('for await') +
          ' to check each reading’s status yourself.',
      ),
      row(
        'await live.stop()',
        'The same end report as ' +
          code('await live.done') +
          '. Check ' +
          code('reason') +
          ' for ' +
          list(['done', 'stopped', 'error']) +
          '.',
      ),
    );
    if (recording)
      table.push(
        row(
          'device.record(' + selection + ', options' + query + ')',
          'A ' +
            code('Recording') +
            '. Set ' +
            code('batchSize') +
            ' in samples per channel. Use the example’s conversion settings for this format.',
        ),
        row(
          'await recording.getBatch(n)',
          'The next unread ' +
            code('SampleBatch') +
            '. A final batch can be short. After the recording drains, the next call returns ' +
            code('undefined') +
            ' or throws on failure.',
        ),
        row(
          'recording.batches(n)',
          'An async iterator with its own position. Each batch includes ' +
            list(['timestampsMs', 'channels', 'count', 'missed']) +
            '.',
        ),
        row(
          'await recording.stop()',
          'An end report after the last callback finishes.',
        ),
      );
  }
  if (commands?.length)
    for (const call of commands)
      table.push(
        row(
          "await device.command('" +
            call.split('(')[0] +
            "'" +
            (call.includes('(') ? ', input' : '') +
            ')',
          'Check ' +
            code('status') +
            ' before using the command’s ' +
            code('data') +
            '.',
        ),
      );
  if (api?.length)
    table.push(row('device.api', 'Driver members · ' + list(api)));
  if (connection?.length)
    table.push(
      row(
        'device.api.connection()',
        'Connection members · ' + list(connection),
      ),
    );
  table.push(
    row(
      'await device.disconnect()',
      'Close this device. Use ' +
        code('await health.close()') +
        ' to close all registered devices.',
    ),
  );
  const body = [
    code(h.import) +
      ' · ' +
      link(h.import) +
      (client ? ' · ' + link(client.from, 'Client types') : '') +
      ' · [Setup example](#' +
      (index ? 'option-' + index : 'setup') +
      ')',
    table.join('\n'),
    inputTypes(m, h, plan),
    '**Check the results** · Paste these lines just above ' +
      code('// End task') +
      '. Hover over a name to see its fields. ' +
      code('SetupArgs') +
      ' lists the arguments after ' +
      code("'sensor'") +
      '.' +
      (read
        ? ' ' + code('Reply') + ' includes failures.'
        : ' Validate the selected data before using it.') +
      (Array.isArray(reads) && reads.length > 1
        ? ' ' +
          code('Readings') +
          ' shows the possible fields in a group of results. Only requested readings that succeed appear there.'
        : ''),
    exampleTypes(h),
  ].join('\n\n');
  return (
    '<a name="api-' +
    (index + 1) +
    '"></a>\n\n' +
    (index
      ? '<details>\n<summary>' +
        title +
        '</summary>\n\n' +
        body +
        '\n\n</details>'
      : '### ' + title + '\n\n' + body)
  );
}

// Each row names a public export and gives its result a useful local type name.
const tools = {
  cronometer: [
    [
      'readCronometerCsv',
      'Events',
      'File bytes or text and export settings',
      'Iterate over headers and rows.',
    ],
    [
      'cronometerCells',
      'Cells',
      'Header, row and column name',
      'All cells matching that name, including duplicates.',
    ],
    [
      'readCronometerCsvStream',
      'Stream',
      'Async byte chunks and settings',
      'Read rows as chunks arrive.',
    ],
    [
      'readCronometerCsvInWorker',
      'WorkerResult',
      'Bytes and worker options',
      'Receive groups of events in your callback.',
      'health-codec/files/cronometer-worker',
    ],
  ],
  withings: [
    [
      'createWithingsProvider',
      'Provider',
      'Client ID, secret, redirect URI and history settings',
      'A provider for the cloud engine.',
    ],
    [
      'createCloudEngine',
      'Cloud',
      'Providers, storage and scheduler settings',
      'Use beginAuthorization and completeAuthorization before read or schedule.',
      'health-codec/cloud',
    ],
    [
      'createNodeCloudStore',
      'Store',
      'Database path and encryption key',
      'Persistent storage on the server.',
      'health-codec/cloud/node',
    ],
  ],
  astm: [
    [
      'createAstmWireDecoder',
      'Wire',
      'Frame limits',
      'Feed bytes to receive control events or frames.',
    ],
    [
      'createAstmReceiver',
      'Receiver',
      'Receiver settings',
      'Pass a wire event to receive to get the next action.',
    ],
    [
      'createAstmMessageDecoder',
      'Messages',
      'Message limits',
      'Feed frame text to get messages with records and raw text.',
    ],
    [
      'connectAstmStream',
      'Link',
      'Transport and receiver settings',
      'Read a batch with readFrame and close the link when finished.',
    ],
  ],
  epic: [
    [
      'createEpicFhirClient',
      'Client',
      'Site URL and token callback',
      'Use read with a resource type and ID. Access depends on the site.',
    ],
    [
      'fhirDevice',
      'Driver',
      'Client, patient ID and measurement settings',
      'Register the driver to use the shared device API.',
    ],
  ],
  'fhir-bulk': [
    [
      'createFhirBulkClient',
      'Client',
      'Server URL, token callback and site profile',
      'Call start for an export job. Use wait for the file list and read to iterate through a file.',
    ],
  ],
  'hl7-v2': [
    [
      'createMllpDecoder',
      'Decoder',
      'Framing options',
      'Call push with bytes to get frames. Check finish for a truncated frame.',
    ],
    [
      'parseHl7V2',
      'Message',
      'Message payload',
      'A parsed message with its original fields.',
    ],
    [
      'hl7Field',
      'Field',
      'Message, segment and field position',
      'The selected field.',
    ],
    [
      'connectHl7V2',
      'Link',
      'Connection settings',
      'Read messages and close the connection when finished.',
      'health-codec-node/hl7-v2',
    ],
  ],
  dicomweb: [
    [
      'createDicomWebClient',
      'Client',
      'Server and access settings',
      'Use search.studies, metadata.instance or retrieve.frames.',
    ],
    [
      'dicomAttribute',
      'Attribute',
      'Dataset, tag and expected value representation',
      'The matching attribute.',
    ],
  ],
  openigtlink: [
    [
      'connectOpenIgtLink',
      'Link',
      'Host and port',
      'Iterate over messages with their read times. Close the link when finished.',
      'health-codec-node/openigtlink',
    ],
    [
      'openIgtPixelValues',
      'Pixels',
      'A message whose kind is image',
      'A numeric copy of the pixel values.',
    ],
  ],
  cephasonics: [
    [
      'decodeCephasonicsChcap12',
      'Frame',
      'Capture bytes and the beam and sample counts',
      'The decoded shape and samples.',
    ],
  ],
};
const extraTypes = {
  withings: ["type Page = Awaited<ReturnType<Cloud['read']>>;"],
  'fhir-bulk': [
    "type Job = Awaited<ReturnType<Client['start']>>;",
    "type FileList = Awaited<ReturnType<Job['wait']>>;",
  ],
  dicomweb: [
    "type Metadata = Awaited<ReturnType<Client['metadata']['instance']>>;",
  ],
  epic: ["type ResourceReply = Awaited<ReturnType<Client['read']>>;"],
  openigtlink: ["type Messages = Link['messages'];"],
  astm: ["type Batch = Awaited<ReturnType<Link['readFrame']>>;"],
  'hl7-v2': ["type Batch = ReturnType<Decoder['push']>;"],
};
function toolReference(m, link) {
  const decoder = decoders[m.id];
  const items = decoder
    ? [
        [
          decoder[0],
          'Packets',
          'One complete ' +
            decoder[1] +
            '-byte example frame' +
            (m.id === 'freeeeg' ? ' and the channel count' : ''),
          decoder[2],
        ],
      ]
    : tools[m.id];
  assert(items, m.id);
  const groups = new Map();
  for (const [
    fn,
    alias,
    input,
    output,
    entry = m.routes[0].entrypoints[0],
  ] of items) {
    if (!groups.has(entry)) groups.set(entry, []);
    groups.get(entry).push({ fn, alias, input, output });
  }
  const table = [];
  const lines = [];
  for (const [entry, methods] of groups) {
    table.push(
      code(entry) + ' · ' + link(entry),
      [
        '| Function | Pass in | What you get |',
        '| --- | --- | --- |',
        ...methods.map(
          ({ fn, input, output }) =>
            '| ' + code(fn) + ' | ' + input + ' | ' + output + ' |',
        ),
      ].join('\n'),
    );
    lines.push(
      'import type {',
      ...methods.map(({ fn }) => '  ' + fn + ','),
      "} from '" + entry + "';",
    );
  }
  for (const [fn, alias] of items)
    lines.push(
      '',
      'type ' + alias + 'Args = Parameters<typeof ' + fn + '>;',
      'type ' + alias + ' = Awaited<ReturnType<typeof ' + fn + '>>;',
    );
  if (extraTypes[m.id]) lines.push('', ...extraTypes[m.id]);
  return [
    ...table,
    'Paste this block into a TypeScript file. Hover over a name ending in ' +
      code('Args') +
      ' to see the arguments in order. The next line names the result.',
    types(lines),
  ].join('\n\n');
}

export function driverReference(m, link) {
  if (!m.commonHandles?.length && m.access?.kind === 'access-gated') return '';
  const handles = orderedHandles(m);
  const sections = [referenceMarker, '## API reference and types'];
  if (!handles.length) sections.push(toolReference(m, link));
  else
    sections.push(
      'For a reading, check ' +
        code('result.status') +
        ' first. When it is ' +
        code("'ok'") +
        ', use the data path below. ' +
        code('result.raw') +
        ' holds the original response. ' +
        code('result.receivedTimeMs') +
        ' tells you when it arrived. Use the device timestamp for the measurement time when available.',
      'On failure, inspect ' +
        list(['status', 'operation']) +
        ' and the optional ' +
        code('code') +
        '. A failed read has no data. ' +
        link('health-codec/api', 'Shared API types'),
      ...handles.map((h, i) => handleReference(m, h, i, link)),
    );
  return sections.join('\n\n');
}
