// node examples/haptx-ros-server.mjs /absolute/host-config.json /absolute/private-session.json
import { readFile, writeFile } from 'node:fs/promises';
import { haptxRosServerModule } from 'health-codec-node/haptx/server';
import { startHealthDemoWorker } from 'health-codec-node/server';
const [configPath, sessionPath] = process.argv.slice(2);
if (!configPath || !sessionPath) throw Error('Usage: haptx-ros-server.mjs host-config.json private-session.json');
const bytes = await readFile(configPath);
if (bytes.length > 65536) throw Error('Host configuration exceeds64KiB');
const selected = haptxRosServerModule(JSON.parse(bytes.toString('utf8')));
const server = await startHealthDemoWorker({ ...selected, ownerId: 'local-owner', deviceIds: ['glove'], sockets: false });
try {
  // Exclusive creation avoids overwriting an existing credential file. No token is printed or stored in package source.
  await writeFile(sessionPath, JSON.stringify({ url: server.url, token: server.token, timeoutMs: selected.timeoutMs + 1000 }) + '\n', { mode: 0o600, flag: 'wx' });
} catch (e) { await server.close(); throw e; }
console.info('HaptX demo listening at ' + server.url + ';private session details written to the selected file.');
let closing;
async function close() {
  if (!closing) closing = server.close().then(result => { process.exitCode = result.forced ? 1 : 0; });
  await closing;
}
process.once('SIGINT', () => { void close(); });
process.once('SIGTERM', () => { void close(); });
