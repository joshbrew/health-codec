#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { cp, mkdir, mkdtemp, realpath, rm, writeFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { spawn } from 'node:child_process';
import { startReceiver } from '../server/receiver.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const workspace = resolve(root, '../..');
const app = join(root, 'app');
const [command = 'help', ...args] = process.argv.slice(2);
const help = `Health Codec · Zepp OS
  doctor       Check Node, Zeus, simulator connection and watch models
  simulator    Open the official desktop simulator
  dev          Build, install and reload the app in the selected emulator
  build        Produce the watch installer in app/dist
  preview      Generate a QR code for installation on a real watch (Zepp login)
  login        Open the official Zeus account login
  bridge       Open the official interactive device debug console
  receiver     Run the laptop sensor receiver on 127.0.0.1:8789
  google       Run Google sign-in, Drive archive, sharing and the sensor receiver
Pass Zeus options after the command, for example: build --target "Amazfit Balance"
ZEPP_SIMULATOR_PATH can select an installed simulator executable.`;

export function simulatorPath() {
  const candidates = [process.env.ZEPP_SIMULATOR_PATH,
    join(workspace, '.temp/zepp-tools/simulator/simulator.exe'),
    join(process.env.LOCALAPPDATA || homedir(), 'Programs/simulator/simulator.exe'),
    'C:/Program Files/simulator/simulator.exe'];
  return candidates.find(value => value && existsSync(value));
}
const unpairedConfig = "export const BRIDGE = { url: 'http://127.0.0.1:8789/snapshots', token: '' };\n";
async function ensureConfig() {
  const path = join(app, 'lib/bridge-config.js');
  if (!existsSync(path)) await writeFile(path, unpairedConfig, { flag: 'wx' });
}
async function runZeus(name, options, cwd = app) {
  const child = spawn(process.execPath, [join(root, 'scripts/zeus.cjs'), name, ...options], {
    cwd, stdio: 'inherit', shell: false,
  });
  const interrupt = () => child.kill('SIGINT');
  const terminate = () => child.kill('SIGTERM');
  process.on('SIGINT', interrupt);
  process.on('SIGTERM', terminate);
  try {
    return await new Promise((done, reject) => {
      child.once('error', reject);
      child.once('close', code => done(code ?? 1));
    });
  } finally {
    process.off('SIGINT', interrupt);
    process.off('SIGTERM', terminate);
  }
}
async function buildUnpaired(name, options) {
  const local = await realpath(join(root, '.local'));
  if (dirname(local) !== await realpath(root)) throw Error('Invalid Zepp build directory');
  const stage = await mkdtemp(join(local, 'watch-build-'));
  try {
    const sources = ['app.js', 'app.json', 'jsconfig.json', 'app-service', 'app-side', 'assets', 'lib', 'page', 'setting'];
    const developmentPairing = join(app, 'lib/bridge-config.js');
    for (const entry of sources) {
      await cp(join(app, entry), join(stage, entry), {
        recursive: true,
        filter: path => resolve(path) !== developmentPairing,
      });
    }
    await writeFile(join(stage, 'lib/bridge-config.js'), unpairedConfig, { flag: 'wx' });
    const code = await runZeus(name, options, stage);
    const dist = join(stage, 'dist');
    if (!code && existsSync(dist)) {
      await cp(dist, join(app, 'dist'), { recursive: true });
      console.log(`Unpaired installer output: ${join(app, 'dist')}`);
    }
    return code;
  } finally {
    const resolvedStage = await realpath(stage);
    if (dirname(resolvedStage) === local) await rm(resolvedStage, { recursive: true, force: true });
  }
}
async function doctor() {
  console.log(`Node ${process.version}`);
  try {
    const require = createRequire(import.meta.url);
    console.log(`Zeus ${require('@zeppos/zeus-cli/package.json').version} (workspace-local)`);
  } catch { console.log('Zeus missing: run npm install in packages/health-codec-zepp'); process.exitCode = 1; }
  const path = simulatorPath();
  console.log(path ? `Desktop simulator: ${path}` : 'Desktop simulator missing: set ZEPP_SIMULATOR_PATH to its executable');
  try {
    const response = await fetch('http://127.0.0.1:7650/socket.io/?EIO=4&transport=polling', { signal: AbortSignal.timeout(2000) });
    console.log(response.ok ? 'Simulator bridge: reachable at 127.0.0.1:7650' : `Simulator bridge returned ${response.status}`);
  } catch { console.log('Simulator bridge: offline; open the simulator first'); }
  const cache = join(homedir(), '.zepp/emulator_cache');
  const folders = existsSync(cache) ? await readdir(cache, { withFileTypes: true }) : [];
  const models = folders.filter(item => item.isDirectory() && existsSync(join(cache, item.name, 'main.elf')));
  console.log(`Downloaded firmware models: ${models.length} (select and open a watch in the simulator)`);
  console.log('Google credentials are not required for sensor collection or simulator builds.');
}

try {
  await mkdir(join(root, '.local'), { recursive: true });
  if (command === 'doctor') await doctor();
  else if (command === 'simulator') {
    const path = simulatorPath();
    if (!path) throw Error('Simulator not found. Install the official v2 simulator or set ZEPP_SIMULATOR_PATH.');
    // This is an interactive tool explicitly opened for the developer.
    const child = spawn(path, [], { detached: true, stdio: 'ignore', windowsHide: false });
    child.on('error', error => { console.error(error.message); process.exitCode = 1; });
    child.unref();
  } else if (command === 'google') {
    const { startGoogleHost } = await import('../server/google-host.mjs');
    let stateKey;
    if (process.env.HC_STORE_KEY) {
      const encoded = process.env.HC_STORE_KEY;
      if (!/^[A-Za-z0-9+/]{43}=$/.test(encoded)) throw Error('HC_STORE_KEY must be a base64-encoded 32-byte key from your secret store.');
      stateKey = Buffer.from(encoded, 'base64');
      if (stateKey.length !== 32 || stateKey.toString('base64') !== encoded) throw Error('Invalid HC_STORE_KEY.');
    }
    const flushSeconds = Number(process.env.HC_ZEPP_DRIVE_FLUSH_SECONDS ?? 60);
    if (!Number.isInteger(flushSeconds) || flushSeconds < 15 || flushSeconds > 3600) throw Error('HC_ZEPP_DRIVE_FLUSH_SECONDS must be 15–3600.');
    let googleHealth;
    if (process.env.HC_GOOGLE_HEALTH_CLIENT_ID || process.env.HC_GOOGLE_HEALTH_CLIENT_SECRET) {
      const { startGoogleHealthCloud } = await import('../server/google-health-cloud.mjs');
      googleHealth = await startGoogleHealthCloud({ clientId: process.env.HC_GOOGLE_HEALTH_CLIENT_ID, clientSecret: process.env.HC_GOOGLE_HEALTH_CLIENT_SECRET,
        redirectUri: 'http://127.0.0.1:8789/oauth/google-health/callback', stateKey, directory: join(root, '.local', 'google'),
        ownerId: process.env.HC_GOOGLE_HEALTH_OWNER_ID, targetUserId: process.env.HC_GOOGLE_HEALTH_TARGET_USER_ID,
        metrics: process.env.HC_GOOGLE_HEALTH_METRICS?.split(',').map(metric => metric.trim()), historyStart: process.env.HC_GOOGLE_HEALTH_HISTORY_START,
      });
    }
    let host;
    try { host = await startGoogleHost({ stateKey, flushIntervalMs: flushSeconds * 1000, googleHealth }); }
    catch (error) { await googleHealth?.close(); throw error; }
    await writeFile(join(app, 'lib/bridge-config.js'), `// Local development pairing only. Generated; never commit or distribute.\nexport const BRIDGE = ${JSON.stringify({ url: host.url, token: host.token })};\n`, { mode: 0o600 });
    console.log(`Google / Drive dashboard: ${host.dashboardUrl}`);
    console.log(host.durable ? 'Encrypted credentials and outbox enabled.' : 'Memory-only demo. Set HC_STORE_KEY for encrypted persistence before collecting real data.');
    console.log('Google sign-in and sharing are controlled in the dashboard. No credentials are included in the watch app.');
    for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => void host.close().finally(() => googleHealth?.close()));
  } else if (command === 'receiver') {
    const receiver = await startReceiver();
    await writeFile(join(app, 'lib/bridge-config.js'), `// Local simulator pairing only. Generated; never commit or distribute.\nexport const BRIDGE = ${JSON.stringify({ url: receiver.url, token: receiver.token })};\n`, { mode: 0o600 });
    console.log(`Sensor receiver: ${receiver.url}`);
    console.log('Local pairing configured. Start/reload zepp dev, then tap Send sample on the watch.');
    console.log('Snapshots remain in memory. Google delivery is disabled until a host explicitly supplies a sink.');
    for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => void receiver.close());
  } else if (['dev', 'build', 'preview', 'login', 'bridge'].includes(command)) {
    const options = [...args];
    if (['dev', 'build', 'preview'].includes(command) && !options.some(arg => arg === '-t' || arg === '--target' || arg.startsWith('--target='))) options.push('--target', 'Amazfit GTR 4');
    if (command === 'dev') options.push('--simulatorHost', '127.0.0.1', '--simulatorPort', '7650');
    if (command === 'build' || command === 'preview') process.exitCode = await buildUnpaired(command, options);
    else {
      if (command === 'dev') await ensureConfig();
      process.exitCode = await runZeus(command, options);
    }
  } else if (['help', '--help', '-h'].includes(command)) console.log(help);
  else throw Error(`Unknown command ${command}\n${help}`);
} catch (error) { console.error(error.message); process.exitCode = 1; }
