import test from 'node:test';
import assert from 'node:assert/strict';
import { createDriveFetchRequest, readPublicDriveFile, readGoogleDriveFile } from '../lib/google-drive.mjs';

test('both file readers forward cancellation and refuse late adapter results', async () => {
  for (const reader of [readPublicDriveFile, readGoogleDriveFile]) {
    const controller = new AbortController();let release, calls = 0;
    const input = { fileId: 'known-file', apiKey: 'test-key', accessToken: 'test-token', signal: controller.signal,
      request(request) { calls++;assert.equal(request.signal, controller.signal);return new Promise(resolve => { release = resolve; }); } };
    const result = reader(input);controller.abort();release({ data: 'late' });
    await assert.rejects(result, { code: 'aborted' });await assert.rejects(reader(input), { code: 'aborted' });assert.equal(calls, 1);
  }
});
test('fetch adapter composes caller signal with deadline and rejects before network when already aborted', async () => {
  const controller = new AbortController();let calls = 0;
  const request = createDriveFetchRequest({ fetch: async (_url, options) => {
    calls++;assert.notEqual(options.signal, controller.signal);controller.abort();assert.equal(options.signal.aborted, true);
    throw Error('private-network-error');
  } });
  await assert.rejects(request({ url: 'https://www.googleapis.com/drive/v3/files/known', signal: controller.signal }), { code: 'aborted' });
  await assert.rejects(request({ url: 'https://www.googleapis.com/drive/v3/files/known', signal: controller.signal }), { code: 'aborted' });assert.equal(calls, 1);
});
test('caller cancellation aborts the active response body and releases its lock', async () => {
  const controller = new AbortController();let bodyAborted = false;
  const request = createDriveFetchRequest({ fetch: async (_url, { signal }) => new Response(new ReadableStream({
    start(stream) { signal.addEventListener('abort', () => { bodyAborted = true;stream.error(new Error('aborted')); }, { once: true }); },
  })) });
  const result = request({ url: 'https://www.googleapis.com/drive/v3/files/known', signal: controller.signal });
  await new Promise(resolve => setTimeout(resolve, 0));controller.abort();await assert.rejects(result, { code: 'aborted' });assert.equal(bodyAborted, true);
});
