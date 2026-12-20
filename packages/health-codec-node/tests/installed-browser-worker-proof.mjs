import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

// The MediaPipe API requires an explicit HTTP(S) runtime URL. Resolve this one
// fixture URL inside the test worker to exercise inference without network or SDK assets.
const fixtureUrl = 'https://mediapipe-fixture.invalid/runtime.mjs';

if (!isMainThread) {
  globalThis.addEventListener = (type, listener) => {
    assert.equal(type, 'message');
    parentPort.on(type, data => listener({ data }));
  };
  globalThis.postMessage = (value, transfer) => parentPort.postMessage(value, transfer?.transfer ?? transfer);

  if (workerData.entry.endsWith('/serial-browser.js')) {
    const serialPort = {
      getInfo: () => ({ usbVendorId: 65535, usbProductId: 3 }),
      readable: null,
      async open() {
        this.readable = new ReadableStream({ start(controller) {
          controller.enqueue(Uint8Array.of(1));
          controller.enqueue(Uint8Array.of(0, 3, 0, 8, 0));
          controller.close();
        } });
      },
      async close() { this.readable = null; },
    };
    Object.defineProperty(globalThis, 'navigator', { value: { serial: { getPorts: async () => [serialPort] } } });
  }

  if (workerData.entry.endsWith('/mediapipe-browser.js')) {
    globalThis.OffscreenCanvas = class {};
    globalThis.ImageData = class {
      constructor(data, width, height) { Object.assign(this, { data, width, height }); }
    };
    const fixture = new URL('./mediapipe-worker-runtime-fixture.mjs', import.meta.url).href;
    registerHooks({
      resolve(specifier, context, next) {
        return next(specifier === fixtureUrl ? fixture : specifier, context);
      },
    });
  }
  await import(workerData.entry);
}

/** Run the installed browser entry points, with Node supplying only the Worker interface. */
export async function verifyInstalledBrowserWorkers() {
  const { createBrowserSignalProcessor } = await import('health-codec/browser');
  const { connectSerial } = await import('health-codec/local/serial');
  const { readCronometerCsvInWorker } = await import('health-codec/files/cronometer-worker');
  const { readMyFitnessPalCsvInWorker } = await import('health-codec/files/myfitnesspal-worker');
  const { createMediaPipe } = await import('health-codec/local/mediapipe');
  const workers = [];
  const previousWorker = globalThis.Worker;
  globalThis.Worker = class extends EventTarget {
    constructor(url, options) {
      super();
      assert.equal(options.type, 'module');
      this.url = url.href;
      this.thread = new Worker(new URL(import.meta.url), { workerData: { entry: this.url } });
      this.thread.on('message', data => this.dispatchEvent(new MessageEvent('message', { data })));
      this.thread.on('messageerror', () => this.dispatchEvent(new Event('messageerror')));
      this.thread.on('error', error => {
        this.error = error;
        this.dispatchEvent(Object.assign(new Event('error', { cancelable: true }), { message: error.message }));
      });
      workers.push(this);
    }
    postMessage(value, transfer) { this.thread.postMessage(value, transfer); }
    terminate() { return this.termination ??= this.thread.terminate(); }
  };

  const source = { targetUserId: 'fixture-owner', deviceId: 'fixture-device', connectionId: 'offline-workers', transport: 'fixture' };
  const bytes = new TextEncoder();
  try {
    const signal = createBrowserSignalProcessor({ channels: { ppg: [] } }, { timeoutMs: 5_000 });
    try {
      await signal.ready;
      const values = Float32Array.of(0, 1.25, -2.5);
      const processed = await signal.process({
        source, streamId: 'ppg', sampleRateHz: 100, sequence: 0, startTimeMs: 20, clockId: 'fixture-ms',
        channels: [{ key: 'ppg', unit: 'count', values }],
      }, { transfer: true });
      assert.equal(values.byteLength, 0);
      assert.deepEqual(processed.channels[0].values, Float32Array.of(0, 1.25, -2.5));
      assert.equal(processed.clockId, 'fixture-ms');
    } finally {
      signal.close();
    }

    for (const [read, kind, csv, cells] of [
      [readCronometerCsvInWorker, 'notes', 'Date,Note\n2026-11-14,"synthetic, note"', ['2026-11-14', 'synthetic, note']],
      [readMyFitnessPalCsvInWorker, 'nutrition', 'Date,Value\n2026-11-14,0', ['2026-11-14', '0']],
    ]) {
      const events = [];
      await read(bytes.encode(csv), { kind, batchSize: 1, timeoutMs: 5_000, async onBatch(batch) {
        events.push(...batch);
      } });
      assert.deepEqual(events.map(event => [event.type, event.kind]), [['header', kind], ['row', kind]]);
      assert.deepEqual(events[1].cells, cells);
    }

    const vision = createMediaPipe({
      task: 'pose', source: { ...source, transport: 'browser' }, timeoutMs: 5_000, closeTimeoutMs: 2_000,
      runtime: {
        moduleUrl: fixtureUrl,
        wasmRoot: new URL('./wasm', fixtureUrl).href,
        modelAssetPath: new URL('./pose.task', fixtureUrl).href,
      },
    });
    try {
      await vision.ready;
      const data = Uint8ClampedArray.of(64, 0, 0, 255);
      const reading = await vision.infer({ image: { width: 1, height: 1, data }, timestampMs: 12 });
      assert.equal(data.byteLength, 0);
      assert.equal(reading.input.timestampMs, 12);
      assert.deepEqual(reading.result.landmarks, [[{ x: 0.25, y: 0.5, z: 0 }]]);
    } finally {
      assert.equal((await vision.close()).taskClosed, true);
    }

    const readings = [];
    const ended = Promise.withResolvers();
    void ended.promise.catch(() => {});
    const serial = await connectSerial({
      ...source, port: { getInfo: () => ({ usbVendorId: 65535, usbProductId: 3 }), readable: null },
      open: { baudRate: 115200 }, profile: 'interleaved',
      settings: { sampleRateHz: 100, channels: [{ key: 'ppg', unit: 'count' }], format: 'int16', littleEndian: true },
      batchSamples: 2, maxInFlight: 1, signal: AbortSignal.timeout(5_000),
      processing: { channels: { ppg: [{ type: 'moving-average', samples: 2 }] } },
      onBlock: block => { readings.push([...block.channels[0].values]); },
      onDisconnect: ended.resolve, onError: ended.reject,
    });
    try {
      assert.equal(await ended.promise, 'ended');
      assert.deepEqual(readings, [[1, 2], [5.5]]);
    } finally {
      await serial.close();
    }

    const modules = ['signal-browser.js', 'cronometer-browser.js', 'myfitnesspal-browser.js', 'mediapipe-browser.js', 'serial-browser.js'];
    const workerRoot = new URL('./node_modules/health-codec/dist/workers/', import.meta.url);
    assert.deepEqual(workers.map(worker => worker.url), modules.map(name => new URL(name, workerRoot).href));
    assert.equal(workers.every(worker => worker.termination), true, 'All browser clients must terminate their worker');
    return {
      publicEntries: ['health-codec/browser', 'health-codec/workers/cronometer-browser', 'health-codec/workers/mediapipe-browser', 'health-codec/workers/myfitnesspal-browser'],
      runtime: 'Node worker threads with browser messaging adapter',
      mediaPipeRuntime: 'synthetic fixture',
    };
  } catch (error) {
    throw workers.find(worker => worker.error)?.error ?? error;
  } finally {
    if (previousWorker === undefined) delete globalThis.Worker;
    else globalThis.Worker = previousWorker;
    await Promise.all(workers.map(worker => worker.terminate()));
  }
}
