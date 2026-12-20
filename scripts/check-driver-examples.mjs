// Compile the examples on driver pages without connecting to a device.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../', import.meta.url));
const core = resolve(root, 'packages/health-codec');
const temp = resolve(core, '.temp/driver-guides');
mkdirSync(temp, { recursive: true });
const read = (file) => readFileSync(file, 'utf8');
const json = (file) => JSON.parse(read(file));
const paths = {};
for (const name of [
  'health-codec',
  'health-codec-node',
  'health-codec-zepp',
]) {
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
  const { commonHandles = [], access } = json(
    resolve(folder, 'integration.json'),
  );
  const page = read(resolve(folder, 'README.md'));
  const overview = page.split('<!-- end overview -->')[0];
  if (access?.kind !== 'access-gated') {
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
  const snippets = [
    ...overview.matchAll(/~~~js\r?\n([\s\S]+?)\r?\n~~~/g),
  ].map((m) => m[1]);
  if (!commonHandles.length) {
    if (access.kind === 'access-gated') continue;
    assert(overview.includes('npm install '), id);
    for (const code of snippets) {
      const file = id + '-decode.mts';
      files.push(file);
      writeFileSync(resolve(temp, file), code);
      decoders++;
    }
    continue;
  }
  const examples = [];
  for (const snippet of snippets) {
    if (snippet.includes('const sensor = '))
      examples.push({ code: snippet, variants: [] });
    else if (snippet.includes("const device = await health.start('sensor'"))
      examples.at(-1).code += '\n\n' + snippet;
    else examples.at(-1).variants.push(snippet);
  }
  assert.equal(examples.length, commonHandles.length, id);
  for (const section of ['Setup', 'Cleanup', 'Readings and data fields'])
    assert.equal(
      overview.replaceAll('\r', '').split('#### ' + section + '\n').length -
        1,
      commonHandles.length,
      id + ' ' + section,
    );
  for (const [i, { code, variants }] of examples.entries()) {
    const h = commonHandles.find(
      ({ name, import: entry }) =>
        code.includes("from '" + entry + "';") &&
        code.includes('const sensor = ' + name + '('),
    );
    assert(h, id + ' needs a registered import');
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
        variants.some((v) => v.includes('device.record(') && v.includes('onBatch(')),
        h.name + ' needs a numeric recording example',
      );
    }
    const inputs = [
      'declare function saveBatch(readings: readonly unknown[]): Promise<void>;',
      'declare const targetUserId: string;',
      'type First<T> = T extends [infer Value, ...unknown[]] ? Value : undefined;',
      'declare const setup: First<Parameters<typeof sensor.setup>>;',
    ];
    if (h.usage.client)
      inputs.push(
        'declare const clientOptions: Parameters<typeof ' +
          h.usage.client.make +
          '>[0];',
      );
    if (h.name === 'brainFlowDevice')
      inputs.push('declare const channels: `row:${number}`[];');
    for (const [index, arg] of (h.example.args ?? []).entries()) {
      if (/^\w+$/.test(arg) && !(arg === 'client' && h.usage.client))
        inputs.push(
          'declare const ' +
            arg +
            ': Parameters<typeof ' +
            h.name +
            '>[' +
            index +
            '];',
        );
    }
    if (['files', 'xml'].includes(h.example.start))
      inputs.push('declare const ' + h.example.start + ': typeof setup;');
    if (!h.example.read && !h.example.args?.includes('metric'))
      inputs.push(
        "declare const metric: import('health-codec/api').HealthMetric;",
      );
    const request = h.example.read?.split('(')[0];
    const typed = code.replace(
      '  const result =',
      request &&
        code.includes('(request)') &&
        !code.includes('const request =')
        ? '  const request = suppliedRequest<Parameters<typeof device.' +
            request +
            '>[0]>();\n  const result ='
        : '  const result =',
    );
    if (!request) inputs.push('declare const request: unknown;');
    inputs.push('declare function suppliedRequest<T>(): T;');
    const extra = [];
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
        ) +
        '\n',
    );
  }
}
// Check the public handles alongside the snippets, including remote delivery.
files.push(
  resolve(root, 'packages/health-codec-node/tests/generated/device-contracts.ts'),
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
  'decoder examples compiled',
);
