import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const { chromium } = await import(pathToFileURL(process.argv[2]));
const installed = new URL('./node_modules/health-codec/', import.meta.url);
const { exports } = JSON.parse(await readFile(new URL('package.json', installed), 'utf8'));
const clientEntries = ['/browser', '/files/cronometer-worker', '/files/myfitnesspal-worker', '/local/mediapipe'];
const publicPath = target => target.replace(/^\.\/dist\//, '/codec/');
const importMap = Object.fromEntries(clientEntries.map(entry => [
  'health-codec' + entry, publicPath(exports['.' + entry].import),
]));
const workerPaths = [
  '/codec/workers/signal-browser.js',
  ...['cronometer-browser', 'myfitnesspal-browser', 'mediapipe-browser']
    .map(name => publicPath(exports['./workers/' + name].import)),
];
const runtimePath = '/mediapipe-worker-runtime-fixture.mjs';
const requests = [];
const server = createServer(async (request, response) => {
  const path = request.url;
  requests.push(path);
  if (path === '/') {
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end('<!doctype html><title>Health Codec worker proof</title>' +
      '<script type="importmap">' + JSON.stringify({ imports: importMap }) + '</script>');
    return;
  }

  let file;
  if (path === runtimePath) file = new URL('.' + path, import.meta.url);
  else if (/^\/codec\/(?:[\w-][\w.-]*\/)*[\w-][\w.-]*\.js$/.test(path)) {
    file = new URL('dist/' + path.slice('/codec/'.length), installed);
  }
  try {
    if (!file) return response.writeHead(404).end();
    const source = await readFile(file);
    response.writeHead(200, { 'content-type': 'text/javascript' }).end(source);
  } catch {
    response.writeHead(404).end();
  }
});

server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
const channel = process.env.HEALTH_CODEC_BROWSER_CHANNEL ?? 'msedge';
let browser;
try {
  browser = await chromium.launch({ channel, headless: true, timeout: 20_000 });
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const external = [];
  await context.route('**/*', route => {
    const url = route.request().url();
    if (new URL(url).origin === origin) return route.continue();
    external.push(url);
    return route.abort();
  });

  const page = await context.newPage();
  const workers = [];
  const pageErrors = [];
  page.on('worker', worker => {
    workers.push({ path: new URL(worker.url()).pathname, closed: once(worker, 'close') });
  });
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto(origin, { timeout: 10_000 });
  const readings = await page.evaluate(async fixturePath => {
    const { createBrowserSignalProcessor } = await import('health-codec/browser');
    const { readCronometerCsvInWorker } = await import('health-codec/files/cronometer-worker');
    const { readMyFitnessPalCsvInWorker } = await import('health-codec/files/myfitnesspal-worker');
    const { createMediaPipe } = await import('health-codec/local/mediapipe');

    const source = { targetUserId: 'fixture-owner', deviceId: 'fixture-device', connectionId: 'browser-workers', transport: 'browser' };
    const timeoutMs = 5_000;
    const signal = createBrowserSignalProcessor({ channels: { ppg: [] } }, { timeoutMs });
    let processed;
    const values = Float32Array.of(0, 1.25, -2.5);
    try {
      await signal.ready;
      processed = await signal.process({
        source, streamId: 'ppg', sampleRateHz: 100, sequence: 0, startTimeMs: 20, clockId: 'fixture-ms',
        channels: [{ key: 'ppg', unit: 'count', values }],
      }, { transfer: true });
    } finally {
      signal.close();
    }

    const csvBatches = {};
    for (const [read, kind, csv] of [
      [readCronometerCsvInWorker, 'notes', 'Date,Note\n2026-11-14,"synthetic, note"'],
      [readMyFitnessPalCsvInWorker, 'nutrition', 'Date,Value\n2026-11-14,0'],
    ]) {
      const batches = [];
      await read(new TextEncoder().encode(csv), { kind, batchSize: 1, timeoutMs, async onBatch(batch) {
        batches.push(batch.map(({ type, kind, cells }) => ({ type, kind, ...(type === 'row' ? { cells } : {}) })));
      } });
      csvBatches[kind] = batches;
    }

    const moduleUrl = new URL(fixturePath, location.href);
    const vision = createMediaPipe({
      task: 'pose', source, timeoutMs, closeTimeoutMs: 2_000,
      runtime: {
        moduleUrl: moduleUrl.href,
        wasmRoot: new URL('./wasm', moduleUrl).href,
        modelAssetPath: new URL('./pose.task', moduleUrl).href,
      },
    });
    const data = Uint8ClampedArray.of(64, 0, 0, 255);
    let reading, shutdown;
    try {
      await vision.ready;
      reading = await vision.infer({ image: { width: 1, height: 1, data }, timestampMs: 12 });
    } finally {
      shutdown = await vision.close();
    }

    return {
      signal: {
        bufferTransferred: values.byteLength === 0, values: Array.from(processed.channels[0].values),
        clockId: processed.clockId, startTimeMs: processed.startTimeMs, source: processed.source,
      },
      csvBatches,
      vision: {
        bufferTransferred: data.byteLength === 0, landmarks: reading.result.landmarks, timestampMs: reading.input.timestampMs,
        taskClosed: shutdown.taskClosed, workerTerminated: shutdown.workerTerminated, forced: shutdown.forced,
      },
    };
  }, runtimePath);

  assert.deepEqual(workers.map(worker => worker.path), workerPaths);
  await Promise.race([
    Promise.all(workers.map(worker => worker.closed)),
    delay(5_000, undefined, { ref: false }).then(() => assert.fail('Browser workers did not all close')),
  ]);
  for (const path of [...workerPaths, runtimePath]) {
    assert.equal(requests.filter(request => request === path).length, 1, path);
  }
  assert.deepEqual(external, []);
  assert.deepEqual(pageErrors, []);
  assert.deepEqual(readings, {
    signal: {
      bufferTransferred: true, values: [0, 1.25, -2.5], clockId: 'fixture-ms', startTimeMs: 20,
      source: { targetUserId: 'fixture-owner', deviceId: 'fixture-device', connectionId: 'browser-workers', transport: 'browser' },
    },
    csvBatches: {
      notes: [
        [{ type: 'header', kind: 'notes' }],
        [{ type: 'row', kind: 'notes', cells: ['2026-11-14', 'synthetic, note'] }],
      ],
      nutrition: [
        [{ type: 'header', kind: 'nutrition' }],
        [{ type: 'row', kind: 'nutrition', cells: ['2026-11-14', '0'] }],
      ],
    },
    vision: {
      bufferTransferred: true, landmarks: [[{ x: 0.25, y: 0.5, z: 0 }]], timestampMs: 12,
      taskClosed: true, workerTerminated: true, forced: false,
    },
  });

  console.log(JSON.stringify({
    browser: { channel, version: browser.version() },
    publicClients: clientEntries.map(entry => 'health-codec' + entry),
    browserWorkersClosed: workers.length,
    signalBufferTransfer: true,
    nutritionCsvBatches: 4,
    mediaPipeRuntime: 'synthetic fixture',
    mediaPipeFrameTransfer: true,
    externalRequestsObserved: external.length,
  }));
} finally {
  try {
    await browser?.close();
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}
