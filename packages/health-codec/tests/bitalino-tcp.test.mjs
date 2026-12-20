import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { readFile } from 'node:fs/promises';
import { openTcpPort } from '../../health-codec-node/src/ports.mjs';
import { connectBitalino } from '../dist/local/bitalino.js';
const fixture = JSON.parse(await readFile(new URL('./fixtures/bitalino.json', import.meta.url), 'utf8'));
test('actual loopback TCP transport carries paced commands and fragmented native BITalino frames', { timeout: 5000 }, async () => {
  const selected = [0, 1].map(sequence => fixture.frames.find(f => f.sequence === sequence && f.channels.join() === '0,1'));
  const bytes = Buffer.concat(selected.map(f => Buffer.from(f.hex, 'hex'))), commands = [], sockets = new Set();
  const server = createServer(socket => { sockets.add(socket);socket.on('error', () => {});socket.on('close', () => sockets.delete(socket));socket.on('data', data => {
    commands.push(...data);if (data.includes(13)) { socket.write(bytes.subarray(0, 1));setTimeout(() => { if (!socket.destroyed) socket.write(bytes.subarray(1)); }, 5); }
  }); });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));let connection;
  try {
    connection = await connectBitalino({ model: 'bitalino-2', source: { targetUserId: 'synthetic', connectionId: 'tcp', deviceId: 'fake-bitalino', transport: 'tcp' }, channels: [0, 1], sampleRateHz: 1000, batchSamples: 2,
      openPort: signal => openTcpPort({ host: '127.0.0.1', port: server.address().port, signal, timeoutMs: 1000 }),
    });
    const batch = await connection.read();assert.deepEqual([...batch.sequences], [0, 1]);assert.deepEqual([...batch.analog[1].counts], selected.map(f => f.values[1]));assert.deepEqual(commands.slice(0, 2), [195, 13]);
    assert.deepEqual(await connection.close(), { forced: false, stopCommandSent: true });
  } finally { await connection?.close();for (const socket of sockets) socket.destroy();await new Promise(resolve => server.close(resolve)); }
});
