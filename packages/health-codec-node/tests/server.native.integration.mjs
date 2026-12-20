import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { encodeBridgeMessage } from 'health-codec/bridges';
import { connectHealthServer, healthHttpTransport, healthSocketTransport } from 'health-codec/api/remote';
import { startHealthDemoServer, startHealthDemoWorker } from '../src/server.mjs';
import { createLslOutlet, resolveLslStreams } from '../src/index.mjs';
const require = createRequire(import.meta.url),
  moduleUrl = new URL('./server-native-devices.mjs', import.meta.url);
const lsl =
  process.env.HEALTH_CODEC_LSL_LIBRARY ??
  fileURLToPath(
    new URL(
      '../../../.temp/health-codec-native-sdks/liblsl-1.17.7/liblsl-1.17.7-Win_amd64/bin/lsl.dll',
      import.meta.url,
    ),
  );
const brainflow =
  process.env.HEALTH_CODEC_BRAINFLOW_LIBRARY ??
  join(
    dirname(require.resolve('brainflow/package.json')),
    'brainflow/lib',
    process.platform === 'win32'
      ? 'BoardController.dll'
      : process.platform === 'darwin'
        ? 'libBoardController.dylib'
        : 'libBoardController.so',
  );
const source = {
  targetUserId: 'native-test',
  connectionId: 'server-test',
  deviceId: 'outlet',
  transport: 'lsl',
};
test(
  'actual BrainFlow synthetic board streams through isolated server worker and socket client',
  { skip: !existsSync(brainflow), timeout: 15000 },
  async () => {
    process.env.HEALTH_CODEC_TEST_BRAINFLOW = brainflow;
    const demo = await startHealthDemoServer({
      moduleUrl,
      sockets:true,
      deviceIds: ['board'],
      resourceKeys: { board: 'synthetic' },
    });
    let api;
    try {
      api = await connectHealthServer(
        healthSocketTransport(demo.url.replace('http:', 'ws:') + '/socket', { token: demo.token }),
      );
      const board = await api.start('board'),
        stream = board.stream('eeg');
      const description = await board.command('describe');
      assert.equal(description.status, 'ok');
      assert.equal(description.data.descriptors[0].channels.length, 32);
      assert.deepEqual((await board.command('insertMarker', { value: 12, preset: 0 })).data, {
        inserted: true,
      });
      const reading = (await stream.next()).value;
      assert.equal(reading.status, 'ok');
      assert.equal(reading.raw.channels.length, 32);
      assert.equal(reading.data.eeg.channels.length, 2);
      assert.ok(reading.raw.timestamps instanceof Float64Array);
      assert.strictEqual(reading.data.eeg.channels[0].values, reading.raw.channels[1].values);
      assert.equal(reading.raw.source.targetUserId, 'demo-owner');
      await stream.return();
      assert.equal((await board.getEeg()).status, 'ok');
      await board.disconnect();
    } finally {
      await api?.close();
      await demo.close();
      delete process.env.HEALTH_CODEC_TEST_BRAINFLOW;
    }
  },
);
test('worker-hosted HTTP and WebSocket hand off a BrainFlow board with paired data and fresh filter state', {
  skip: !existsSync(brainflow), timeout: 15000,
}, async () => {
  process.env.HEALTH_CODEC_TEST_BRAINFLOW = brainflow;
  let host, http, socket;
  try {
    host = await startHealthDemoWorker({
      moduleUrl, sockets: true, ownerId: 'paired-board-owner', deviceIds: ['filteredBoard'],
      resourceKeys: { filteredBoard: 'synthetic-board-lease' },
    });
    http = await connectHealthServer(healthHttpTransport(host.url, { token: host.token }));
    socket = await connectHealthServer(healthSocketTransport(host.url.replace('http:', 'ws:') + '/socket', {
      token: host.token,
    }));

    async function checkSession(board, marker) {
      const description = await board.command('describe');
      assert.equal(description.status, 'ok');
      const [descriptor] = description.data.descriptors;
      const { timestampRow, description: { marker_channel: markerRow } } = descriptor.metadata;
      assert.equal(descriptor.channels.length, 32);
      const inserted = await board.command('insertMarker', { value: marker, preset: 0 });
      assert.equal(inserted.status, 'ok');
      assert.deepEqual(inserted.data, { inserted: true });

      const stream = board.stream('eeg');
      const first = await board.getEeg();
      assert.equal(first.status, 'ok');
      const readings = [first];
      let observedMarker = first.raw.channels[markerRow].values[0] === marker;
      try {
        const deadline = performance.now() + 3000;
        do {
          const next = await stream.next();
          assert.equal(next.done, false);
          assert.equal(next.value.status, 'ok');
          observedMarker ||= next.value.raw.channels[markerRow].values[0] === marker;
          readings.push(next.value);
        } while (!observedMarker && performance.now() < deadline);
      } finally {
        await stream.return();
      }
      readings.push(await board.getEeg());
      const identity = first.raw.source;
      let previous;
      for (const [i, reading] of readings.entries()) {
        assert.equal(reading.status, 'ok');
        const { raw, data: { eeg } } = reading;
        assert.equal(raw.sequence, i);
        assert.equal(eeg.sequence, i);
        assert.deepEqual(raw.source, identity);
        assert.deepEqual(eeg.source, identity);
        assert.equal(raw.streamId, 'brainflow:0');
        assert.equal(raw.clockId, descriptor.clockId);
        assert.equal(eeg.clockId, descriptor.clockId);
        assert.strictEqual(raw.timestamps, eeg.timestamps);
        assert.deepEqual(raw.timestamps, raw.channels[timestampRow].values);
        assert.ok(raw.timestamps[0] > 1e9);
        assert.deepEqual(raw.channels.map(({ values, ...metadata }) => metadata), descriptor.channels);
        assert.ok(raw.channels.every(channel => channel.values instanceof Float64Array && channel.values.length === 1));
        assert.equal(raw.processing, undefined);
        assert.equal(eeg.channels.length, 1);
        const channel = eeg.channels[0];
        assert.deepEqual({ key: channel.key, label: channel.label, unit: channel.unit },
          { key: 'row:1', label: 'Synthetic EEG', unit: 'mV' });
        assert.ok(channel.values instanceof Float64Array);
        assert.notStrictEqual(channel.values, raw.channels[1].values);
        const current = raw.channels[1].values[0];
        const expected = (i ? (previous + current) / 2 : current) * 0.001;
        assert.ok(Math.abs(channel.values[0] - expected) < 1e-12);
        assert.equal(eeg.processing.resetReason, i ? undefined : 'initial');
        previous = current;
        const markerValue = raw.channels[markerRow].values[0];
        assert.ok(markerValue === 0 || markerValue === marker, 'Expected only the current session marker');
        observedMarker ||= markerValue === marker;
      }
      assert.ok(observedMarker, 'Expected the authorized marker in the native rows');
      assert.equal(identity.targetUserId, 'paired-board-owner');
      assert.equal(identity.deviceId, 'synthetic-board');
      return { clockId: descriptor.clockId, connectionId: identity.connectionId };
    }

    const first = await http.start('filteredBoard');
    await assert.rejects(socket.start('filteredBoard'), { code: 'busy' });
    const firstIdentity = await checkSession(first, 17);
    await first.disconnect();
    const second = await socket.start('filteredBoard');
    const secondIdentity = await checkSession(second, 23);
    assert.notEqual(firstIdentity.clockId, secondIdentity.clockId);
    assert.notEqual(firstIdentity.connectionId, secondIdentity.connectionId);
    await second.disconnect();
    await Promise.all([http.close(), socket.close()]);
    assert.equal((await host.stats()).quarantinedResources, 0);
    assert.deepEqual(await host.close(), { forced: false });
  } finally {
    try { await Promise.all([http?.close(), socket?.close()]); }
    finally {
      try { await host?.close(); }
      finally { delete process.env.HEALTH_CODEC_TEST_BRAINFLOW; }
    }
  }
});
for (const [format, Type, values, protocol] of [
  ['int64', BigInt64Array, [9223372036854775800n, -9223372036854775800n], 'http'],
  ['string', Array, ['embedded\0null', 'β marker'], 'socket'],
])
  test(
    `actual LSL ${format} native samples and clock survive ${protocol} request/response`,
    { skip: !existsSync(lsl), timeout: 15000 },
    async () => {
      const sourceId = `server-${randomUUID()}`,
        outlet = createLslOutlet({
          libraryPath: lsl,
          source,
          outlet: {
            name: 'Server test',
            type: 'HealthCodecTest',
            sourceId,
            format,
            sampleRateHz: 0,
            channels: [{ key: 'events', unit: 'native-code' }],
          },
        });
      let demo, api;
      try {
        const ready = await outlet.ready,
          found = await resolveLslStreams({
            libraryPath: lsl,
            selector: { property: 'source_id', value: sourceId },
          });
        process.env.HEALTH_CODEC_TEST_LSL = lsl;
        process.env.HEALTH_CODEC_TEST_UID = found[0].id;
        demo = await startHealthDemoServer({ moduleUrl, deviceIds: ['inlet'], sockets: protocol === 'socket' });
        api = await connectHealthServer(
          protocol === 'http'
            ? healthHttpTransport(demo.url, { token: demo.token })
            : healthSocketTransport(demo.url.replace('http:', 'ws:') + '/socket', { token: demo.token }),
        );
        const inlet = await api.start('inlet'),
          time = await outlet.clock(),
          timestamps = new Float64Array([time, time + 0.017]);
        await outlet.push({
          source,
          streamId: 'events',
          sequence: 0,
          sampleRateHz: 0,
          clockId: ready.descriptors[0].clockId,
          timestamps,
          channels: [
            { key: 'events', unit: 'native-code', values: format === 'string' ? values : new Type(values) },
          ],
          native: { bufferedSamples: 0, capacitySamples: 4096, atCapacity: false, droppedSamples: null },
        });
        const reading = await inlet.getEvents();
        const description = await inlet.command('describe');
        assert.equal(description.status, 'ok');
        assert.match(description.data.descriptors[0].metadata.xml, /<unit>native-code<\/unit>/);
        const correction = await inlet.command('clockCorrection');
        assert.equal(correction.status, 'ok');
        assert.ok(Number.isFinite(correction.data.offsetSeconds));
        assert.equal(correction.data.sourceClockId, reading.raw.clockId);
        assert.equal(reading.status, 'ok');
        assert.deepEqual([...reading.raw.timestamps], [...timestamps]);
        assert.deepEqual([...reading.raw.channels[0].values], values);
        assert.equal(reading.raw.channels[0].values.constructor, Type);
        assert.strictEqual(reading.data.events, reading.raw);
        assert.equal(reading.raw.sampleRateHz, 0);
        await inlet.disconnect();
      } finally {
        await api?.close();
        await demo?.close();
        await outlet.close();
        delete process.env.HEALTH_CODEC_TEST_LSL;
        delete process.env.HEALTH_CODEC_TEST_UID;
      }
    },
  );
for (const protocol of ['http', 'socket']) {
  test(`worker-hosted ${protocol} preserves paired native LSL data and filter state across getter and stream`, {
    skip: !existsSync(lsl), timeout: 15000,
  }, async () => {
    const sourceId = 'server-paired-' + randomUUID();
    const channels = [{ key: 'eeg', label: 'Synthetic EEG', unit: 'uV' }, { key: 'aux', unit: 'count' }];
    const outlet = createLslOutlet({ libraryPath: lsl, source, outlet: {
      name: 'Synthetic paired server test', type: 'HealthCodecTest', sourceId,
      format: 'float32', sampleRateHz: 250, channels,
    } });
    let host, api;
    try {
      const { descriptors: [publisher] } = await outlet.ready;
      const found = await resolveLslStreams({
        libraryPath: lsl, selector: { property: 'source_id', value: sourceId },
      });
      assert.equal(found.length, 1);
      process.env.HEALTH_CODEC_TEST_LSL = lsl;
      process.env.HEALTH_CODEC_TEST_UID = found[0].id;
      host = await startHealthDemoWorker({
        moduleUrl, ownerId: 'paired-test-owner', deviceIds: ['filteredInlet'], sockets: protocol === 'socket',
      });
      const transport = protocol === 'http'
        ? healthHttpTransport(host.url, { token: host.token })
        : healthSocketTransport(host.url.replace('http:', 'ws:') + '/socket', { token: host.token });
      api = await connectHealthServer(transport);
      const inlet = await api.start('filteredInlet');
      const time = await outlet.clock();
      const timestamps = Float64Array.of(time, time + 0.004, time + 0.008);
      await outlet.push({
        source, streamId: sourceId, sequence: 0, sampleRateHz: 250, clockId: publisher.clockId, timestamps,
        channels: [{ ...channels[0], values: Float32Array.of(2, 4, 8) },
          { ...channels[1], values: Float32Array.of(101, 102, 103) }],
        native: { bufferedSamples: 0, capacitySamples: 4096, atCapacity: false, droppedSamples: null },
      });
      const first = await inlet.getEeg();
      const stream = inlet.stream('eeg');
      let second;
      try { ({ value: second } = await stream.next()); }
      finally { await stream.return(); }
      const third = await inlet.getEeg();
      for (const [i, reading] of [first, second, third].entries()) {
        assert.equal(reading.status, 'ok');
        const { raw, data: { eeg } } = reading;
        assert.equal(raw.sequence, i);
        assert.equal(eeg.sequence, i);
        assert.equal(raw.streamId, found[0].id);
        assert.equal(eeg.clockId, raw.clockId);
        assert.equal(raw.source.targetUserId, 'paired-test-owner');
        assert.equal(raw.source.deviceId, 'selected-eeg');
        assert.deepEqual(eeg.source, raw.source);
        assert.deepEqual(raw.timestamps, Float64Array.of(timestamps[i]));
        assert.strictEqual(eeg.timestamps, raw.timestamps);
        assert.equal(raw.processing, undefined);
        assert.deepEqual(raw.channels.map(channel => channel.values),
          [Float32Array.of(2 ** (i + 1)), Float32Array.of(101 + i)]);
        assert.deepEqual(eeg.channels, [{
          key: 'channel:0', label: 'Synthetic EEG', unit: 'mV', values: Float64Array.of([0.002, 0.003, 0.006][i]),
        }]);
        assert.equal(eeg.processing.resetReason, i ? undefined : 'initial');
        assert.deepEqual(eeg.processing.transformedChannels, ['channel:0']);
      }
      await inlet.disconnect();
      await api.close();
      assert.deepEqual(await host.close(), { forced: false });
    } finally {
      try { await api?.close(); }
      finally {
        try { await host?.close(); }
        finally {
          delete process.env.HEALTH_CODEC_TEST_LSL;
          delete process.env.HEALTH_CODEC_TEST_UID;
          await outlet.close();
        }
      }
    }
  });
}
test(
  'independent native watchdog terminates a blocked SDK call without parent timeout machinery',
  { skip: !existsSync(lsl), timeout: 7000 },
  async () => {
    const child = spawn(
      process.execPath,
      [fileURLToPath(new URL('../src/native/host.mjs', import.meta.url))],
      { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true },
    );
    child.stdout.resume();
    child.stderr.resume();
    const started = Date.now();
    try {
      const exited = new Promise((resolve) =>
        child.once('exit', (code, signal) => resolve({ code, signal })),
      );
      child.stdin.write(
        new Uint8Array(
          encodeBridgeMessage({
            id: 1,
            op: 'init',
            options: {
              kind: 'resolve-lsl',
              libraryPath: lsl,
              timeoutMs: 100,
              selector: { property: 'source_id', value: `absent-${randomUUID()}` },
              resolveTimeoutMs: 5000,
            },
          }),
        ),
      );
      await exited;
      assert.ok(Date.now() - started < 4000, 'watchdog must preempt the five-second blocking resolve');
      assert.ok(Date.now() - started >= 900);
    } finally {
      child.kill();
    }
  },
);
