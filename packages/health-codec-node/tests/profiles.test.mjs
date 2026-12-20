import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfiles, bindBrainFlowProfile, groupBrainFlowProfileBatch, brainFlowProfileDevice } from '../src/profiles.mjs';
const audit = JSON.parse(await readFile(new URL('../../health-codec/evidence/coverage/brainflow-profiles-coverage.json', import.meta.url), 'utf8'));
const source = { targetUserId: 'synthetic-owner', connectionId: 'profiles', deviceId: 'synthetic-device', transport: 'fixture' };
export function descriptorFixture(profileId, presets, boardId = brainFlowProfiles[profileId].boardId) {
  return audit.models.find(m => m.id === profileId).descriptors.filter(d => presets.includes(d.preset)).map(description => ({ id: `brainflow:${description.preset}`, kind: 'brainflow', name: description.name, sampleRateHz: description.sampling_rate, clockId: `fixture:${description.preset}`,
    channels: Array.from({ length: description.num_rows }, (_, row) => ({ key: `row:${row}`, unit: 'unknown', label: `Row ${row}` })),
    metadata: { boardId, metadataBoard: brainFlowProfiles[profileId].boardId, preset: description.preset, timestampRow: description.timestamp_channel, libraryVersion: '5.19.0', description: structuredClone(description) } }));
}
function fixture(profileId, selected, change = value => value) {
  let opens = 0, closes = 0, calls = [], configuration;
  const descriptors = descriptorFixture(profileId, selected), native = { closed: false, ready: Promise.resolve({ descriptors: change(descriptors) }),
    async read(preset) { calls.push(preset);const d = descriptors.find(d => d.metadata.preset === preset);
      return { source, streamId: d.id, sequence: calls.length - 1, sampleRateHz: d.sampleRateHz, clockId: d.clockId, timestamps: new Float64Array([1700000000, 1700000000 + 1 / d.sampleRateHz]), channels: d.channels.map((c, row) => ({ ...c, values: new Float64Array([row, row + 0.5]) })), native: { bufferedSamples: 0, capacitySamples: 64, atCapacity: false, droppedSamples: null } };
    }, async insertMarker() { return { inserted: true }; }, async close() { closes++;this.closed = true;return { forced: false }; } };
  const createSession = options => { opens++;configuration = options;return native; };
  return { createSession, native, calls, get opens() { return opens; }, get closes() { return closes; }, get configuration() { return configuration; } };
}
test('every model binds actual audited native descriptor fields; channels/rates are not guessed', () => {
  assert.equal(Object.keys(brainFlowProfiles).length, 42);
  for (const model of audit.models) {
    const binding = bindBrainFlowProfile(model.id, descriptorFixture(model.id, model.descriptors.map(d => d.preset)));
    for (const [metric, route] of Object.entries(binding.metrics)) {
      const preset = model.descriptors.find(d => d.preset === route.preset);
      assert.deepEqual(route.channels, preset[brainFlowProfiles[model.id].metrics[metric].field].map(row => `row:${row}`));assert.equal(route.sampleRateHz, preset.sampling_rate);
    }
  }
});
test('EmotiBit PPG/EDA/temperature/motion remain on independent presets/rates with full native raw data', async () => {
  const f = fixture('emotibit', [0, 1, 2]), board = createHealthApi({ sensor: brainFlowProfileDevice('emotibit', { createSession: f.createSession }) }).device('sensor');
  assert.equal(f.opens, 0);await board.start({ libraryPath: 'fixture', source, params: { serial_number: 'explicit-device' } });
  const ppg = await board.getPpg();assert.equal(ppg.status, 'ok');assert.equal(ppg.data.ppg.sampleRateHz, 25);assert.equal(ppg.raw.channels.length, 6);assert.deepEqual(ppg.data.ppg.channels.map(c => c.key), ['row:1', 'row:2', 'row:3']);
  assert.strictEqual(ppg.data.ppg.timestamps, ppg.raw.timestamps);assert.strictEqual(ppg.data.ppg.channels[0].values, ppg.raw.channels[1].values);
  const eda = await board.getEda();assert.equal(eda.data.eda.sampleRateHz, 15);
  const grouped = groupBrainFlowProfileBatch(eda.raw, board.api.profile());assert.deepEqual(Object.keys(grouped.data).sort(), ['eda', 'temperature']);assert.strictEqual(grouped.data.temperature.channels[0].values, eda.raw.channels[2].values);assert.equal(grouped.data.ppg, undefined);
  const accel = await board.getAccelerometer();assert.equal(accel.raw.channels.length, 12);assert.deepEqual(f.calls, [1, 2, 0]);
  assert.equal((await board.getEeg()).status, 'unsupported');await board.disconnect();assert.equal(f.closes, 1);assert.deepEqual(board.api.lastCloseResult, { forced: false });
});
test('selecting one metric exposes/reads only its preset and does no idle draining', async () => {
  const f = fixture('emotibit', [1]), board = createHealthApi({ sensor: brainFlowProfileDevice('emotibit', { metrics: ['ppg'], createSession: f.createSession }) }).device('sensor');
  await board.start({ libraryPath: 'fixture', source, params: { serial_number: 'explicit' } });assert.deepEqual(f.configuration.presets, [1]);assert.equal(f.configuration.boardId, 47);
  assert.equal((await board.getEda()).status, 'unsupported');assert.equal(f.calls.length, 0);await board.getPpg();assert.equal(f.calls.length, 1);await new Promise(r => setTimeout(r, 20));assert.equal(f.calls.length, 1);await board.disconnect();
});
test('Callibri EEG/EMG/ECG select different native board modes; no unrelated getters are invented', async () => {
  for (const metric of ['eeg', 'emg', 'ecg']) {
    const id = `callibri-${metric}`, f = fixture(id, [0]), board = createHealthApi({ sensor: brainFlowProfileDevice(id, { createSession: f.createSession }) }).device('sensor');
    assert.equal((await board.setup({ libraryPath: 'fixture', source })).status, 'source-error');assert.equal(f.opens, 0);
    await board.start({ libraryPath: 'fixture', source, allowDiscovery: true });const result = await board[{ eeg: 'getEeg', emg: 'getEmg', ecg: 'getEcg' }[metric]]();
    assert.equal(result.status, 'ok');assert.equal(result.data[metric].channels.length, 1);assert.equal(result.data[metric].sampleRateHz, { eeg: 250, emg: 1000, ecg: 125 }[metric]);await board.disconnect();
  }
});
test('wrong-board/rate/row metadata is rejected before common readiness and native session is released', async () => {
  for (const change of [ds => { ds[0].metadata.metadataBoard = 13;return ds; }, ds => { ds[0].metadata.description.eeg_channels = [999];return ds; }, ds => { ds[0].sampleRateHz = 500;return ds; }]) {
    const f = fixture('neurosity-crown', [0], change), board = createHealthApi({ sensor: brainFlowProfileDevice('neurosity-crown', { createSession: f.createSession }) }).device('sensor');
    assert.equal((await board.setup({ libraryPath: 'fixture', source, params: { serial_number: 'explicit' } })).status, 'source-error');assert.equal(f.closes, 1);assert.equal(f.calls.length, 0);
  }
});
test('native selectors and board/preset ownership are explicit before starting an SDK', async () => {
  assert.throws(() => brainFlowProfileDevice('made-up'));assert.throws(() => brainFlowProfileDevice('emotibit', { metrics: ['eeg'] }));
  for (const input of [{}, { boardId: -1 }, { presets: [0] }, { params: { file: 'unexpected' } }]) {
    const f = fixture('emotibit', [0, 1, 2]), board = createHealthApi({ sensor: brainFlowProfileDevice('emotibit', { createSession: f.createSession }) }).device('sensor');
    assert.equal((await board.setup({ libraryPath: 'fixture', source, ...input })).status, 'source-error');assert.equal(f.opens, 0);
  }
});
test('playback uses exact model metadata and every selected preset requires its own file', async () => {
  const f = fixture('emotibit', [1, 2], ds => ds.map(d => ({ ...d, metadata: { ...d.metadata, boardId: -3 } })));
  const board = createHealthApi({ sensor: brainFlowProfileDevice('emotibit', { metrics: ['ppg', 'temperature'], createSession: f.createSession }) }).device('sensor');
  assert.equal((await board.setup({ libraryPath: 'fixture', source, playback: true, params: { file_aux: 'ppg.tsv' } })).status, 'source-error');assert.equal(f.opens, 0);
  await board.start({ libraryPath: 'fixture', source, playback: true, params: { file_aux: 'ppg.tsv', file_anc: 'slow.tsv' } });assert.equal(f.configuration.boardId, -3);assert.equal(f.configuration.params.master_board, 47);await board.disconnect();
});
test('batch format changes are rejected without projecting a row under the wrong clock/rate', async () => {
  const ds = descriptorFixture('emotibit', [1]), binding = bindBrainFlowProfile('emotibit', ds, ['ppg']), f = fixture('emotibit', [1]), raw = await f.native.read(1);
  assert.throws(() => groupBrainFlowProfileBatch({ ...raw, sampleRateHz: 100 }, binding));assert.throws(() => groupBrainFlowProfileBatch({ ...raw, clockId: 'other' }, binding));
});
