import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, basename } from 'node:path';
import { createRequire } from 'node:module';
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice, groupBrainFlowProfileBatch } from '../src/profiles.mjs';
const require = createRequire(import.meta.url);
const { BoardShim, DataFilter } = require('brainflow');
const libraryPath = join(dirname(require.resolve('brainflow/package.json')), 'brainflow/lib', process.platform === 'win32' ? 'BoardController.dll' : process.platform === 'darwin' ? 'libBoardController.dylib' : 'libBoardController.so');
const source = { targetUserId: 'synthetic-only', connectionId: 'profile-playback', deviceId: 'synthetic-file', transport: 'file' };
test('all 11 profile audits match the installed native library without preparing devices', async () => {
  const audit = JSON.parse(await readFile(new URL('../../health-codec/evidence/coverage/brainflow-profiles-coverage.json', import.meta.url), 'utf8'));
  assert.equal(BoardShim.getVersion(), audit.libraryVersion);
  for (const model of audit.models) for (const expected of model.descriptors) {
    const { preset, ...descriptor } = expected;assert.deepEqual(BoardShim.getBoardDescr(model.boardId, preset), descriptor);
  }
});
async function withFiles(boardId, operation) {
  const directory = await mkdtemp(join(tmpdir(), 'health-codec-profile-playback-'));
  try {
    const params = {}, fields = ['file', 'file_aux', 'file_anc'];
    for (const preset of BoardShim.getBoardPresets(boardId)) {
      const description = BoardShim.getBoardDescr(boardId, preset), path = join(directory, `preset-${preset}.tsv`), count = 128;
      const data = Array.from({ length: description.num_rows }, (_, row) => Array.from({ length: count }, (_, i) => row === description.timestamp_channel ? 1700000000 + i / description.sampling_rate : row === description.marker_channel ? 0 : row + i / 1000));
      DataFilter.writeFile(data, path, 'w');params[fields[preset]] = path;
    }
    return await operation(params);
  } finally {
    const target = resolve(directory);assert.equal(dirname(target), resolve(tmpdir()));assert.ok(basename(target).startsWith('health-codec-profile-playback-'));await rm(target, { recursive: true, force: true });
  }
}
test('actual isolated BrainFlow playback preserves three EmotiBit rates/presets and groups slow channels', { timeout: 15000 }, async () => {
  await withFiles(47, async params => {
    const board = createHealthApi({ sensor: brainFlowProfileDevice('emotibit') }, { setupTimeoutMs: 8000, timeoutMs: 4000 }).device('sensor');
    try {
      await board.start({ libraryPath, source, playback: true, params, batchSamples: 8, capacitySamples: 256 });
      const ppg = await board.getPpg();assert.equal(ppg.status, 'ok');assert.equal(ppg.data.ppg.sampleRateHz, 25);assert.equal(ppg.raw.channels.length, 6);assert.equal(ppg.data.ppg.channels.length, 3);
      const slow = await board.getEda();assert.equal(slow.status, 'ok');assert.equal(slow.data.eda.sampleRateHz, 15);
      const both = groupBrainFlowProfileBatch(slow.raw, board.api.profile());assert.equal(both.data.temperature.channels.length, 1);assert.strictEqual(both.data.temperature.timestamps, slow.raw.timestamps);
      const motion = await board.getAccelerometer();assert.equal(motion.status, 'ok');assert.equal(motion.raw.channels.length, 12);
      assert.ok(ppg.raw.timestamps.every(t => t > 1e9));assert.equal(ppg.raw.native.droppedSamples, null);
      assert.equal((await board.command('describe')).data.descriptors.length, 3);
    } finally { await board.disconnect(); }
    assert.deepEqual(board.api.lastCloseResult, { forced: false });
  });
});
test('actual isolated Crown and Callibri EMG playback expose model-specific rows and sample rates', { timeout: 15000 }, async () => {
  for (const [profile, boardId, getter, metric, rate, channels] of [['neurosity-crown', 23, 'getEeg', 'eeg', 256, 8], ['callibri-emg', 10, 'getEmg', 'emg', 1000, 1]]) {
    await withFiles(boardId, async params => {
      const board = createHealthApi({ sensor: brainFlowProfileDevice(profile) }, { setupTimeoutMs: 8000, timeoutMs: 4000 }).device('sensor');
      try {
        await board.start({ libraryPath, source, playback: true, params, batchSamples: 8, capacitySamples: 256 });
        const result = await board[getter]();assert.equal(result.status, 'ok');assert.equal(result.data[metric].sampleRateHz, rate);assert.equal(result.data[metric].channels.length, channels);assert.ok(result.data[metric].channels.every(c => c.values instanceof Float64Array));
      } finally { await board.disconnect(); }
      assert.deepEqual(board.api.lastCloseResult, { forced: false });
    });
  }
});
