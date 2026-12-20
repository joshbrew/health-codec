/** Optional real-browser check for the binary gateway, using BrainFlow's synthetic board. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { stat } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { decodeBridgeMessage, encodeBridgeMessage } from 'health-codec/bridges';
import { createBrainFlowSession } from 'health-codec-node/brainflow';
import { startNativeGateway } from 'health-codec-node/gateway';
import { withBrowserMediaPage } from '../../health-codec/scripts/browser-media-proof.mjs';

const libraryPath = process.env.HEALTH_CODEC_BRAINFLOW_LIBRARY;
if (!libraryPath || !isAbsolute(libraryPath) || !(await stat(libraryPath).catch(() => null))?.isFile()) {
  throw new Error('Set HEALTH_CODEC_BRAINFLOW_LIBRARY to an absolute path to BoardController.');
}

const sessions = [];
function stream(name, operations, batchSamples = 16, processing) {
  return { name, operations, create() {
    const source = {
      targetUserId: 'synthetic-owner', connectionId: randomUUID(), deviceId: 'synthetic-board', transport: 'brainflow',
    };
    const session = createBrainFlowSession({
      libraryPath, source, boardId: -1, batchSamples, capacitySamples: 256, processing,
      channels: { 0: { 1: { label: 'Synthetic EEG', unit: 'uV' } } },
    });
    sessions.push(session);
    return session;
  } };
}

async function verifyCleanup(gateway, session, workers) {
  const deadline = performance.now() + 5000;
  while (performance.now() < deadline && (gateway.activeClients !== 0 || !session.closed)) {
    await delay(25);
  }
  assert.equal(gateway.activeClients, 0);
  assert.equal(session.closed, true, 'Gateway must initiate native cleanup');
  assert.deepEqual(await session.close(), { forced: false });
  await Promise.race([
    Promise.all(workers.map(worker => worker.closed)),
    delay(5000, undefined, { ref: false }).then(() => assert.fail('Gateway workers did not close')),
  ]);
}

let gateway;
try {
  const result = await withBrowserMediaPage({
    title: 'Health Codec BrainFlow binary gateway',
    prepare: async ({ origin }) => {
      gateway = await startNativeGateway({
        allowedOrigins: [origin],
        streams: {
          readOnly: stream('Synthetic board with read access', ['read']),
          withMarker: stream('Synthetic board with software markers', ['read', 'insertMarker']),
          withProcessing: stream('Synthetic board for browser processing', ['read'], 1),
          hostProcessing: stream('Synthetic board for host processing', ['read', 'readWithRaw'], 1, {
            filters: { channels: { 'row:1': [{ type: 'affine', scale: 0.001, outputUnit: 'mV' }] } },
            timing: { 'brainflow:0': { channels: ['row:1'], sampleRateHz: 250, toleranceMs: 1, originSeconds: 0 } },
          }),
        },
      });
    },
  }, async (page, browser) => {
    const workers = [], sockets = [], pageErrors = [], processorRequests = [];
    page.context().on('request', request => {
      if (new URL(request.url()).pathname === '/core/processing/index.js') processorRequests.push(request);
    });
    page.on('worker', worker => workers.push({
      path: new URL(worker.url()).pathname, closed: once(worker, 'close'),
    }));
    page.on('websocket', socket => sockets.push(socket.url()));
    page.on('pageerror', error => pageErrors.push(error.message));
    const { url, token } = gateway;
    const readOnly = await page.evaluate(async ({ url, token }) => {
      const { createHealthApi } = await import('/core/api/index.js');
      const { gatewayDevice } = await import('/core/api/bridges.js');
      const options = { url, token, streamId: 'readOnly', timeoutMs: 5000 };
      const api = createHealthApi({ primary: gatewayDevice(['eeg'], { preserveRaw: true }), second: gatewayDevice(['eeg']) }, { timeoutMs: 6000 });
      const device = api.device('primary'), second = api.device('second');
      globalThis.fixtureBoard = device;
      if ((await device.setup(options)).status !== 'ready') throw new Error('Read-only setup failed');
      const connection = device.api.connection();
      const { operations, source } = await connection.ready;
      const occupied = (await second.setup(options)).status;
      const reading = await device.getEeg();
      let markerDenied;
      try { await connection.insertMarker(31, 0); }
      catch (error) { markerDenied = error.message; }
      await device.disconnect();
      return { operations, source, occupied, read: reading.status,
        sharedUnprocessedBatch: reading.data?.eeg === reading.raw, markerDenied };
    }, { url, token });
    assert.equal(sessions.length, 1, 'Concurrent setup must leave the original session as sole owner');
    assert.deepEqual(readOnly, {
      operations: ['read'], source: sessions[0].source, occupied: 'source-error',
      read: 'ok', sharedUnprocessedBatch: true, markerDenied: 'Gateway operation not authorized',
    });
    await verifyCleanup(gateway, sessions[0], workers);

    const marker = await page.evaluate(async ({ url, token }) => {
      const device = globalThis.fixtureBoard;
      const setup = await device.setup({ url, token, streamId: 'withMarker', timeoutMs: 5000 });
      if (setup.status !== 'ready') throw new Error('Marker setup failed: ' + JSON.stringify(setup));
      try {
        const native = device.api.connection();
        const { descriptors: [descriptor], operations, source } = await native.ready;
        const markerRow = descriptor.metadata.description.marker_channel;
        const timestampRow = descriptor.metadata.timestampRow;
        if (!Number.isInteger(markerRow) || !Number.isInteger(timestampRow)) throw new Error('Missing native row metadata');
        const receipt = await native.insertMarker(17, 0);
        const deadline = performance.now() + 4000;
        do {
          const reading = await device.getEeg();
          if (reading.status !== 'ok') throw new Error('Expected EEG: ' + JSON.stringify(reading));
          const { raw } = reading;
          if (!raw.channels[markerRow].values.includes(17)) continue;
          return {
            receipt, operations, source, batchSource: raw.source,
            sampleRateHz: raw.sampleRateHz, streamId: raw.streamId, clockMatches: raw.clockId === descriptor.clockId,
            sdk: descriptor.metadata.libraryVersion, rawChannelCount: raw.channels.length,
            eegLabel: raw.channels[1].label, eegUnit: raw.channels[1].unit,
            commonSharesRaw: reading.data.eeg === raw,
            exactTypedRows: raw.timestamps instanceof Float64Array && raw.channels.every(
              ({ values }) => values instanceof Float64Array && values.length === raw.timestamps.length,
            ),
            exactNativeTime: raw.timestamps.every((time, index) =>
              time > 1e9 && time === raw.channels[timestampRow].values[index]),
          };
        } while (performance.now() < deadline);
        throw new Error('Synthetic software marker did not arrive');
      } finally {
        await device.disconnect();
      }
    }, { url, token });
    assert.equal(sessions.length, 2);
    assert.notEqual(sessions[0].source.connectionId, sessions[1].source.connectionId);
    const { descriptors: [descriptor] } = await sessions[1].ready;
    assert.deepEqual(marker, {
      receipt: { inserted: true }, operations: ['read', 'insertMarker'], source: sessions[1].source,
      batchSource: sessions[1].source, sampleRateHz: 250, streamId: 'brainflow:0', clockMatches: true,
      sdk: descriptor.metadata.libraryVersion, rawChannelCount: descriptor.channels.length,
      eegLabel: 'Synthetic EEG', eegUnit: 'uV', commonSharesRaw: true, exactTypedRows: true, exactNativeTime: true,
    });
    await verifyCleanup(gateway, sessions[1], workers);
    assert.equal(processorRequests.length, 0, 'Raw browser streams must leave signal processing unloaded');

    // Compare browser output against the very same native batch observed on the socket.
    // Single-sample batches isolate filter state across reads from native clock jitter within a batch.
    const wireBatches = [];
    page.once('websocket', socket => socket.on('framereceived', ({ payload }) => {
      const { batch } = decodeBridgeMessage(Uint8Array.from(payload).buffer);
      if (batch) wireBatches.push(batch);
    }));
    const processed = await page.evaluate(async ({ url, token }) => {
      const device = globalThis.fixtureBoard;
      const setup = await device.setup({
        url, token, streamId: 'withProcessing', timeoutMs: 5000,
        processing: {
          filters: { gapToleranceMs: 500, channels: {
            'row:1': [{ type: 'moving-average', samples: 2 }, { type: 'affine', scale: 0.001, outputUnit: 'mV' }],
          } },
          timing: { 'brainflow:0': { channels: ['row:1'], sampleRateHz: 250, toleranceMs: 1, originSeconds: 0 } },
        },
      });
      if (setup.status !== 'ready') throw new Error('Processing setup failed: ' + JSON.stringify(setup));
      try {
        const batches = [];
        const summary = batch => ({
          ...batch, timestamps: [...batch.timestamps],
          channels: batch.channels.map(channel => ({ ...channel, values: [...channel.values] })),
          typed: batch.timestamps instanceof Float64Array && batch.channels.every(channel => channel.values instanceof Float64Array),
        });
        for (let i = 0; i < 4; i++) {
          let raw, filtered;
          if (i === 1) {
            // The native method and common getter share one cursor and DSP state.
            const native = device.api.connection();
            const deadline = performance.now() + 2000;
            let result;
            do {
              result = await native.readWithRaw(0);
              if (result) break;
              await new Promise(resolve => setTimeout(resolve, 10));
            } while (performance.now() < deadline);
            if (!result) throw new Error('Expected native dual-view read');
            raw = result.raw;
            filtered = result.processed;
          } else {
            const stream = i === 2 ? device.stream('eeg') : undefined;
            let reading;
            try {
              reading = stream ? (await stream.next()).value : await device.getEeg();
            } finally {
              await stream?.return();
            }
            if (reading.status !== 'ok') throw new Error('Expected processed EEG: ' + JSON.stringify(reading));
            raw = reading.raw;
            filtered = reading.data.eeg;
          }
          if (!filtered || raw.timestamps !== filtered.timestamps ||
              raw.channels.some(channel => channel.values.buffer === filtered.channels[0].values.buffer)) {
            throw new Error('Expected a shared clock and separate waveform buffers');
          }
          batches.push({ raw: summary(raw), filtered: summary(filtered) });
        }
        const native = device.api.connection();
        const deadline = performance.now() + 2000;
        let compact;
        do {
          compact = await native.read(0);
          if (compact) break;
          await new Promise(resolve => setTimeout(resolve, 10));
        } while (performance.now() < deadline);
        if (!compact || compact.timestamps.buffer.byteLength !== compact.timestamps.byteLength) {
          throw new Error('Processed-only read must transfer a compact timestamp buffer');
        }
        return { batches, compact: summary(compact) };
      } finally {
        await device.disconnect();
      }
    }, { url, token });
    assert.equal(sessions.length, 3);
    await verifyCleanup(gateway, sessions[2], workers);
    assert.equal(wireBatches.length, 5);
    let previous;
    for (const [index, original] of wireBatches.entries()) {
      const channel = original.channels.find(channel => channel.key === 'row:1');
      assert.equal(channel.unit, 'uV');
      assert.equal(channel.label, 'Synthetic EEG');
      assert.equal(channel.values.length, 1);
      assert.equal(original.sequence, index);
      assert.equal(original.processing, undefined);
      const value = channel.values[0], expected = (index ? (previous + value) / 2 : value) * 0.001;
      const expectedSource = {
        ...original, timestamps: [...original.timestamps],
        channels: original.channels.map(channel => ({ ...channel, values: [...channel.values] })),
        typed: true,
      };
      const paired = processed.batches[index];
      if (paired) assert.deepEqual(paired.raw, expectedSource);
      const filtered = paired?.filtered ?? processed.compact;
      const actual = filtered.channels[0].values[0];
      assert.ok(Math.abs(actual - expected) < 1e-12, 'Moving average and conversion must match the native input');
      assert.deepEqual(filtered, {
        ...expectedSource,
        channels: [{ ...channel, unit: 'mV', values: [actual] }],
        processing: { resetReason: index ? undefined : 'initial', invalidSamples: 0, overflowSamples: 0, transformedChannels: ['row:1'] },
        typed: true,
      });
      previous = value;
    }

    assert.equal(processorRequests.length, 1, 'Browser filtering loads the shared signal processor');
    const hostFrames = [];
    page.once('websocket', socket => socket.on('framereceived', ({ payload }) => {
      const frame = Uint8Array.from(payload).buffer;
      const message = decodeBridgeMessage(frame, hostFrames[0]?.message.batch);
      if (message.batch) hostFrames.push({ message, bytes: frame.byteLength });
    }));
    const hostPair = await page.evaluate(async ({ url, token }) => {
      const device = globalThis.fixtureBoard;
      if ((await device.setup({ url, token, streamId: 'hostProcessing', timeoutMs: 5000 })).status !== 'ready') {
        throw new Error('Host processing setup failed');
      }
      try {
        const reading = await device.getEeg();
        if (reading.status !== 'ok') throw new Error('Expected a host-processed reading');
        const { raw, data: { eeg } } = reading;
        const native = device.api.connection();
        const previous = await native.ready;
        return {
          operations: previous.operations,
          source: raw.source, sequence: raw.sequence, timestamps: [...raw.timestamps],
          sharedTimestamps: raw.timestamps === eeg.timestamps,
          typedRows: raw.channels.every(channel => channel.values instanceof Float64Array) &&
            eeg.channels[0].values instanceof Float64Array,
          rawRows: raw.channels.map(channel => channel.values[0]),
          filtered: { ...eeg.channels[0], values: [...eeg.channels[0].values] },
          processing: eeg.processing,
        };
      } finally {
        await device.disconnect();
      }
    }, { url, token });
    assert.equal(sessions.length, 4);
    await verifyCleanup(gateway, sessions[3], workers);
    assert.equal(hostFrames.length, 2);
    const [{ message: rawFrame }, { message: filteredFrame, bytes }] = hostFrames;
    assert.equal(rawFrame.id, filteredFrame.id);
    assert.equal(rawFrame.hasProcessed, true);
    assert.equal(filteredFrame.hasProcessed, undefined);
    const omittedTimestampBytes = encodeBridgeMessage(filteredFrame).byteLength - bytes;
    assert.equal(omittedTimestampBytes, rawFrame.batch.timestamps.byteLength);
    assert.strictEqual(filteredFrame.batch.timestamps, rawFrame.batch.timestamps);
    assert.equal(rawFrame.batch.channels.length, 32);
    assert.deepEqual(hostPair, {
      operations: ['read', 'readWithRaw'], source: sessions[3].source, sequence: 0,
      timestamps: [...rawFrame.batch.timestamps], sharedTimestamps: true, typedRows: true,
      rawRows: rawFrame.batch.channels.map(channel => channel.values[0]),
      filtered: { key: 'row:1', label: 'Synthetic EEG', unit: 'mV', values: [rawFrame.batch.channels[1].values[0] * 0.001] },
      processing: filteredFrame.batch.processing,
    });
    assert.deepEqual(filteredFrame.batch.channels[0].values, Float64Array.from(hostPair.filtered.values));
    assert.deepEqual(workers.map(worker => worker.path), Array(5).fill('/core/workers/gateway-browser.js'));
    assert.deepEqual(sockets, Array(5).fill(url));
    assert.deepEqual(pageErrors, []);
    assert.equal(processorRequests.length, 1, 'Host filtering needs no browser signal processor');
    return { browser: browser.version(), brainFlow: marker.sdk, rawChannelCount: marker.rawChannelCount,
      exclusiveStreamOwner: true, deniedReadOnlyMarker: true, authorizedMarkerReceived: true,
      originalTypedRowsAndTimestamps: true, browserProcessingMatchesNativeInput: true,
      processedBatches: wireBatches.length, compactProcessedTimestamps: true, processorRequests: processorRequests.length,
      rawAndFilteredFromOnePull: true, hostPairedBinaryFrames: hostFrames.length, omittedTimestampBytes,
      browserWorkersClosed: workers.length, nativeSessionsClosed: sessions.length };
  });
  console.log(JSON.stringify({ ...result, platform: process.platform, architecture: process.arch,
    source: 'BrainFlow synthetic board' }, null, 2));
} finally {
  await gateway?.close();
}
