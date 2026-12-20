/** Optional end-to-end check using a real browser and a synthetic liblsl publisher. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { stat } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { createLslOutlet, createLslSession, resolveLslStreams } from 'health-codec-node/lsl';
import { startNativeGateway } from 'health-codec-node/gateway';
import { withBrowserMediaPage } from '../../health-codec/scripts/browser-media-proof.mjs';

const libraryPath = process.env.HEALTH_CODEC_LSL_LIBRARY;
if (!libraryPath || !isAbsolute(libraryPath) || !(await stat(libraryPath).catch(() => null))?.isFile()) {
  throw new Error('Set HEALTH_CODEC_LSL_LIBRARY to an absolute path to liblsl.');
}

const sourceId = 'browser-recovery-' + randomUUID();
const sourceFor = () => ({
  targetUserId: 'synthetic-owner', connectionId: randomUUID(), deviceId: sourceId, transport: 'lsl',
});
const publish = source => createLslOutlet({
  libraryPath, source,
  outlet: { sourceId, name: 'Synthetic LSL restart test', type: 'HealthCodecTest', format: 'float32',
    sampleRateHz: 0, channels: [{ key: 'event', unit: 'code' }] },
});
const discover = (property, value, resolveTimeoutMs = 1000) =>
  resolveLslStreams({ libraryPath, selector: { property, value }, resolveTimeoutMs });
async function selectPublisher() {
  const found = await discover('source_id', sourceId);
  assert.equal(found.length, 1, 'Expected one synthetic publisher');
  return { uid: found[0].id, source: sourceFor() };
}
async function waitForWorkerClose(worker) {
  await Promise.race([
    worker.closed,
    delay(5000, undefined, { ref: false }).then(() => assert.fail('Gateway worker did not close')),
  ]);
}
async function waitFor(check, label) {
  const deadline = performance.now() + 4000;
  do {
    if (await check()) return;
    await delay(25);
  } while (performance.now() < deadline);
  assert.fail('Timed out waiting for ' + label);
}

const publisherSource = sourceFor();
let outlet, gateway, selected;
const inlets = [];
try {
  const report = await withBrowserMediaPage({
    title: 'Health Codec LSL publisher recovery',
    prepare: async ({ origin }) => {
      outlet = publish(publisherSource);
      await outlet.ready;
      selected = await selectPublisher();
      gateway = await startNativeGateway({
        allowedOrigins: [origin],
        streams: { events: { name: 'Approved synthetic publisher', operations: ['read'], create() {
          const inlet = createLslSession({
            libraryPath, source: selected.source, selector: { property: 'uid', value: selected.uid },
          });
          inlets.push(inlet);
          return inlet;
        } } },
      });
    },
  }, async (page, browser) => {
    const workers = [], sockets = [], pageErrors = [];
    page.on('worker', worker => workers.push({
      path: new URL(worker.url()).pathname, closed: once(worker, 'close'),
    }));
    page.on('websocket', socket => sockets.push(socket.url()));
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.evaluate(async () => {
      const { createHealthApi } = await import('/core/api/index.js');
      const { gatewayDevice } = await import('/core/api/bridges.js');
      globalThis.fixtureDevice = createHealthApi({ inlet: gatewayDevice(['events']) }, { timeoutMs: 6000 }).device('inlet');
    });
    const connect = () => page.evaluate(async ({ url, token }) => {
      const device = globalThis.fixtureDevice;
      const result = await device.setup({ url, token, streamId: 'events', timeoutMs: 6000 });
      return result.status;
    }, { url: gateway.url, token: gateway.token });

    async function verifySample(value) {
      const { descriptors: [publisher] } = await outlet.ready;
      await waitFor(() => outlet.hasConsumers(), 'the native inlet');
      const timestamp = await outlet.clock();
      assert.deepEqual(await outlet.push({
        source: publisherSource, streamId: sourceId, sequence: 0, sampleRateHz: 0, clockId: publisher.clockId,
        timestamps: Float64Array.of(timestamp), channels: [{ key: 'event', unit: 'code', values: Float32Array.of(value) }],
        native: { bufferedSamples: 0, capacitySamples: 4096, atCapacity: false, droppedSamples: null },
      }), { samples: 1 });
      const reading = await page.evaluate(async () => {
        const result = await globalThis.fixtureDevice.getEvents();
        if (result.status !== 'ok') throw new Error('Expected data: ' + JSON.stringify(result));
        const { timestamps, channels, source, streamId, clockId, sequence } = result.raw;
        return {
          exactTypes: timestamps instanceof Float64Array && channels[0].values instanceof Float32Array,
          sharesRaw: result.data.events === result.raw,
          timestamps: [...timestamps], values: [...channels[0].values], unit: channels[0].unit,
          source, streamId, clockId, sequence,
        };
      });
      assert.deepEqual(reading, {
        exactTypes: true, sharesRaw: true, timestamps: [timestamp], values: [value], unit: 'code',
        source: selected.source, streamId: selected.uid, clockId: 'lsl-source:' + selected.uid, sequence: 0,
      });
    }

    assert.equal(await connect(), 'ready');
    await verifySample(-1.25);
    const oldUid = selected.uid;
    assert.deepEqual(await outlet.close(), { forced: false });
    outlet = publish(publisherSource);
    await outlet.ready;
    const lost = await page.evaluate(async () => {
      const { status, code } = await globalThis.fixtureDevice.getEvents();
      return { status, code };
    });
    assert.deepEqual(lost, { status: 'source-error', code: 'LSL_-2' });
    assert.equal(workers.length, 1);
    await waitForWorkerClose(workers[0]);
    await page.evaluate(() => globalThis.fixtureDevice.disconnect());
    await waitFor(() => gateway.activeClients === 0 && inlets[0].closed, 'gateway cleanup after publisher loss');
    assert.deepEqual(await discover('uid', oldUid, 500), []);
    selected = await selectPublisher();
    assert.notEqual(selected.uid, oldUid);
    assert.equal(inlets.length, 1, 'The browser must not reopen without explicit setup');

    assert.equal(await connect(), 'ready');
    await verifySample(4.5);
    await page.evaluate(() => globalThis.fixtureDevice.disconnect());
    assert.deepEqual(workers.map(worker => worker.path), Array(2).fill('/core/workers/gateway-browser.js'));
    await waitForWorkerClose(workers[1]);
    await waitFor(() => gateway.activeClients === 0 && inlets[1].closed, 'gateway cleanup after disconnect');
    assert.deepEqual(sockets, [gateway.url, gateway.url]);
    assert.deepEqual(pageErrors, []);
    assert.equal(inlets.length, 2);
    return { browser: browser.version(), lossCode: lost.code, staleUidAbsent: true,
      explicitReopen: true, newSourceClock: true, exactTypedSamples: true, browserWorkersClosed: workers.length };
  });
  await gateway.close();
  assert.equal(inlets[0].closed, true);
  assert.deepEqual(await inlets[1].close(), { forced: false });
  assert.deepEqual(await outlet.close(), { forced: false });
  console.log(JSON.stringify({ ...report, platform: process.platform, architecture: process.arch,
    source: 'synthetic liblsl publisher', nativeInletsClosed: inlets.length }, null, 2));
} finally {
  try { await gateway?.close(); }
  finally { await outlet?.close(); }
}
