// Compile the examples on driver pages without connecting to a device.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { orderedHandles } from './driver-guides.mjs';
import { referenceMarker } from './driver-reference.mjs';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../', import.meta.url));
const core = resolve(root, 'packages/health-codec');
const temp = resolve(core, '.temp/driver-guides');
mkdirSync(temp, { recursive: true });
const read = (file) => readFileSync(file, 'utf8');
const json = (file) => JSON.parse(read(file));
const paths = {};
for (const name of ['health-codec', 'health-codec-node', 'health-codec-zepp']) {
  const folder = resolve(root, 'packages', name);
  for (const [key, value] of Object.entries(
    json(resolve(folder, 'package.json')).exports,
  )) {
    if (value.types)
      paths[name + key.slice(1)] = [resolve(folder, value.types)];
  }
}

const files = [];
let factories = 0,
  alternatives = 0,
  decoders = 0;
for (const { id } of json(resolve(core, 'integration-catalog.json'))
  .integrations) {
  const folder = resolve(core, 'src/integrations', id);
  const manifest = json(resolve(folder, 'integration.json'));
  const { access } = manifest;
  const commonHandles = orderedHandles(manifest);
  const page = read(resolve(folder, 'README.md'));
  const [, reference, duplicate] = page.split(referenceMarker);
  assert.equal(duplicate, undefined, id + ' duplicate reference');
  const examplesTs = [
    ...(reference ?? '').matchAll(/~~~ts\r?\n([\s\S]+?)\r?\n~~~/g),
  ].map((m) => m[1]);
  const inputExamples = [
    ...(reference ?? '').matchAll(/~~~typescript\r?\n([\s\S]+?)\r?\n~~~/g),
  ].map((m) => m[1]);
  assert.equal(inputExamples.length, commonHandles.length, id + ' input types');
  const gated = !commonHandles.length && access?.kind === 'access-gated';
  assert.equal(
    examplesTs.length,
    gated ? 0 : commonHandles.length || 1,
    id + ' missing type examples',
  );
  if (!gated)
    assert(
      page.includes('](#api-reference-and-types)') &&
        reference.trimStart().startsWith('## API reference and types'),
      id,
    );
  const overview = page.split('<!-- end overview -->')[0];
  if (!gated) {
    const sections = [...page.matchAll(/^#+ (Setup|Cleanup)\r?$/gm)];
    assert.deepEqual(
      sections.map((m) => m[1]),
      Array.from({ length: commonHandles.length || 1 }, () => [
        'Setup',
        'Cleanup',
      ]).flat(),
      id + ' needs setup before and cleanup after each route',
    );
  }
  const snippets = [...overview.matchAll(/~~~js\r?\n([\s\S]+?)\r?\n~~~/g)].map(
    (m) => m[1],
  );
  if (!commonHandles.length) {
    if (access.kind === 'access-gated') continue;
    assert(overview.includes('npm install '), id);
    const typesFile = id + '-reference.mts';
    files.push(typesFile);
    writeFileSync(resolve(temp, typesFile), examplesTs[0]);
    for (const code of snippets) {
      const file = id + '-decode.mts';
      files.push(file);
      writeFileSync(resolve(temp, file), code);
      decoders++;
    }
    continue;
  }
  const quick = overview
    .split('## Quick start')[1]
    ?.split('## What to install')[0];
  assert(
    quick?.includes('](#connect-and-read-once)'),
    id + ' needs a first read',
  );
  const headings = new Set(
    [...overview.matchAll(/^#{2,5} (.+)$/gm)].map(([, title]) =>
      title.trim().toLowerCase().replaceAll(' ', '-'),
    ),
  );
  for (const [, name] of overview.matchAll(/<a name="([^"]+)"><\/a>/g))
    headings.add(name);
  for (const [, anchor] of quick.matchAll(/\]\(#([^)]+)\)/g))
    assert(headings.has(anchor), id + ' missing quick start section ' + anchor);
  const examples = [];
  for (const snippet of snippets) {
    if (snippet.includes('const sensor = '))
      examples.push({ code: snippet, variants: [] });
    else examples.at(-1).variants.push(snippet);
  }
  assert.equal(examples.length, commonHandles.length, id);
  for (const section of ['Setup', 'Cleanup', 'Readings and data fields'])
    assert.equal(
      overview.replaceAll('\r', '').split('#### ' + section + '\n').length - 1,
      commonHandles.length,
      id + ' ' + section,
    );
  for (const [i, { code: starter, variants }] of examples.entries()) {
    const section = overview
      .split('#### Setup')
      [i + 1].split('#### Cleanup')[0];
    assert(section.includes('**What you should see**'), id);
    assert(section.includes('**No data?**'), id);
    assert(
      starter.includes('// Start task') && starter.includes('// End task'),
      id,
    );
    const signature = /^export async function runSensor\((.*)\) \{\r?$/m;
    const args = starter.match(signature)?.[1];
    assert.notEqual(args, undefined, id + ' needs a complete starter');
    const params = new Set(args.match(/\w+/g) ?? []);
    for (const param of params) {
      assert(
        section.includes('| `' + param + '` |'),
        id + ' needs instructions for ' + param,
      );
    }
    // Check the actual JS body with typed inputs for exactly the advertised arguments.
    const code = starter;
    const h = commonHandles[i];
    assert(
      code.includes("from '" + h.import + "';") &&
        code.includes('const sensor = ' + h.name + '('),
      id + ' needs a registered import',
    );
    assert(
      reference.includes(
        'export async function runSensor(' + args + ': SensorInputs) {',
      ),
      h.name,
    );
    assert(
      code.includes('await health.close();') && code.includes('} finally {'),
      h.name,
    );
    factories++;
    assert(overview.includes('npm install '), id);
    if (h.import.startsWith('health-codec-node/'))
      assert(overview.includes('health-codec-node-'), id);
    if (h.usage.streams) {
      for (const operation of [
        'device.subscribe(',
        'device.stream(',
        'saveBatch(',
        'onStop(',
        'onError(',
      ])
        assert(
          variants.some((v) => v.includes(operation)),
          h.name + ' missing ' + operation,
        );
    }
    if (h.usage.recording) {
      assert(
        variants.some(
          (v) => v.includes('device.record(') && v.includes('onBatch('),
        ),
        h.name + ' needs a numeric recording example',
      );
      assert(
        variants.some(
          (v) =>
            v.includes('device.record(') &&
            v.includes('await recording.getBatch('),
        ),
        h.name + ' needs a promise example',
      );
    }
    const inputs = [
      'declare function saveBatch(readings: readonly unknown[]): Promise<void>;',
      'declare function suppliedRequest<T>(): T;',
      inputExamples[i],
    ];
    if (h.name === 'viatomDevice')
      inputs.push(
        "declare const navigator: { bluetooth: { requestDevice(options: {filters: {namePrefix: string}[], optionalServices: string[]}): Promise<NonNullable<Parameters<typeof viatomDevice>[1]['device']>> } };",
      );

    const typed = starter
      .replaceAll('\r', '')
      .replace(signature, 'export async function runSensor($1: SensorInputs) {')
      .replace(
        "const channels = ['row:1'];",
        "const channels: `row:${number}`[] = ['row:1'];",
      )
      .replace('const setup = {', 'const setup: Settings = {')
      .replace(/(const input = \{[\s\S]*?\n  \});/, '$1 as const;');
    const anchor = 'api-' + (i + 1);
    assert(
      overview.includes('](#' + anchor + ')') &&
        reference.includes('<a name="' + anchor + '">'),
      id,
    );
    assert(examplesTs[i].includes('Parameters<typeof ' + h.name + '>'), id);
    const extra = [examplesTs[i]];
    assert(h.usage.delivery, h.name);
    assert(
      h.usage.layout || h.usage.payloads,
      h.name + ' needs packet fields or a layout description',
    );
    for (const [metric, fields] of Object.entries(h.usage.payloads ?? {})) {
      const getter = 'get' + metric[0].toUpperCase() + metric.slice(1);
      const call =
        Array.isArray(h.usage.streams) && h.usage.streams.includes(metric)
          ? 'ReturnType<NonNullable<typeof sensor.streams.' +
            metric +
            '>> extends AsyncIterable<infer Item> ? Item : never'
          : 'Awaited<ReturnType<NonNullable<typeof sensor.' + getter + '>>>';
      extra.push(
        '{',
        'type Item = ' + call + ';',
        'const value = suppliedRequest<Extract<Item, {readonly data: unknown}>["data"]>();',
        ...fields.map((field) => 'void value?.' + field + ';'),
        '}',
      );
    }
    for (const name of h.usage.api ?? [])
      extra.push('void device.api.' + name + ';');
    for (const name of h.usage.connection ?? [])
      extra.push('void device.api.connection().' + name + ';');
    for (const call of h.usage.reads === 'selected'
      ? []
      : (h.usage.reads ?? []))
      extra.push('void sensor.' + call.split('(')[0] + ';');
    for (const command of h.usage.commands ?? [])
      extra.push('void sensor.commands.' + command.split('(')[0] + ';');
    if (Array.isArray(h.usage.streams))
      for (const key of h.usage.streams)
        extra.push('void sensor.streams.' + key + ';');
    const checks = variants.map((v) => {
      let prefix = '';
      if (v.includes('streamRequest')) {
        const key = h.usage.streams[0];
        prefix =
          'const streamRequest = suppliedRequest<Parameters<typeof sensor.streams.' +
          key +
          '>[0]>();\n';
      }
      return '{\n' + prefix + v + '\n}';
    });
    alternatives += checks.length;
    const file = id + '-' + i + '.mts';
    files.push(file);
    writeFileSync(
      resolve(temp, file),
      inputs.join('\n') +
        '\n' +
        typed.replace(
          '} finally {',
          [...extra, ...checks, '} finally {'].join('\n'),
        ),
    );
  }
}
// Check the public handles alongside the snippets, including remote delivery.
files.push(
  resolve(
    root,
    'packages/health-codec-node/tests/generated/device-contracts.ts',
  ),
  resolve(core, 'tests/api-types.ts'),
);
writeFileSync(
  resolve(temp, 'tsconfig.json'),
  JSON.stringify({
    compilerOptions: {
      noEmit: true,
      module: 'NodeNext',
      target: 'ES2022',
      strict: true,
      skipLibCheck: true,
      types: [],
      paths,
    },
    files,
  }),
);
execFileSync(
  process.execPath,
  [resolve(core, 'node_modules/typescript/bin/tsc'), '-p', temp],
  { stdio: 'inherit' },
);
console.log(
  factories,
  'setup examples,',
  alternatives,
  'additional operations and',
  decoders,
  'decoder examples compiled with their API types',
);
