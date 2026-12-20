import { mkdir, realpath } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createServer } from 'node:net';

/** OS-owned lease: one inert loopback socket per canonical directory. Reboot/process death releases it. */
export async function acquireDirectoryLock(directory) {
  await mkdir(directory, { recursive: true });
  let key = await realpath(directory);if (process.platform === 'win32') key = key.toLowerCase();
  const port = 10000 + createHash('sha256').update(key).digest().readUInt32LE(0) % 20000;
  const lease = createServer(socket => socket.destroy());lease.maxConnections = 1;
  await new Promise((resolve, reject) => {
    lease.once('error', error => reject(Object.assign(Error(error.code === 'EADDRINUSE' ? 'harvest-directory-lease-unavailable' : 'harvest-lock-unavailable'), { code: error.code })));
    lease.listen({ port, host: '127.0.0.1', exclusive: true }, resolve);
  });
  let closing;
  return () => closing ??= new Promise((resolve, reject) => lease.close(error => error ? reject(error) : resolve()));
}
