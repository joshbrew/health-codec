#!/usr/bin/env node
import { resolve, join, dirname } from 'node:path';
import { mkdir, writeFile, rename, stat } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { startHostedService } from './service.mjs';
import { createEncryptedStateFile } from './state-store.mjs';
import { runHarvestSoak } from './soak.mjs';
import { readServiceConfiguration, inspectServiceConfiguration } from './service-config.mjs';

const help = `health-codec-host <init|doctor|start|pairing|soak> [--config path/to/service.env]
init     Create configuration/key once; refuses overwrite.
doctor   Check local settings, saved-state key and optional OAuth backend; no network.
start    Run harvesting with isolated local control and ingress.
pairing  Print the ingest-only capability locally; keep it out of shared logs.
soak     Run harvesting and checkpoint a redacted acceptance report.
Without --config, load service.env in HC_DATA_DIRECTORY (default .local/health-codec-harvest)
when HC_STORE_KEY is absent. Existing environment variables take precedence.`;

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) { console.log(help);return; }
  const command = args[0] ?? 'start';let configFile;
  if (!['start', 'init', 'pairing', 'soak', 'doctor'].includes(command)) throw Error('Unknown service command. Use --help');
  if (args.length > 1) {
    if (args.length !== 3 || args[1] !== '--config' || !args[2] || args[2].startsWith('--')) throw Error('Expected command followed by --config path. Use --help');
    configFile = resolve(args[2]);
  }
  if (command === 'init') {
    const directory = resolve(process.env.HC_DATA_DIRECTORY || (configFile ? dirname(configFile) : '.local/health-codec-harvest'));
    for (const name of ['settings', 'google-session', 'outbox', 'calendar', 'telemetry', 'freshness-monitor']) {
      try { await stat(join(directory, name + '.bin')); }
      catch (error) { if (error.code === 'ENOENT') continue;throw error; }
      throw Error('Saved state already exists. Restore its original configuration and encryption key instead of running init');
    }
    const target = configFile ?? join(directory, 'service.env');await mkdir(dirname(target), { recursive: true });
    await writeFile(target, 'HC_DATA_DIRECTORY=' + JSON.stringify(directory.replaceAll('\\', '/')) + '\nHC_STORE_KEY=' + randomBytes(32).toString('base64') + '\nHC_GOOGLE_CLIENT_ID=\nHC_GOOGLE_CLIENT_SECRET=\nHC_GOOGLE_CALENDAR=false\n', { flag: 'wx', mode: 0o600 });
    console.log('Created configuration: ' + target);console.log('Edit OAuth settings locally, retain the state key, then run doctor and start with this configuration.');return;
  }
  if (configFile || !process.env.HC_STORE_KEY) {
    const target = configFile ?? join(resolve(process.env.HC_DATA_DIRECTORY || '.local/health-codec-harvest'), 'service.env');
    try { process.loadEnvFile(target); }
    catch { throw Error('Cannot load service configuration. Run init or supply --config path/to/service.env'); }
  }
  const configuration = readServiceConfiguration(), { options } = configuration;
  if (command === 'doctor') {
    const diagnosis = await inspectServiceConfiguration(configuration);console.log(JSON.stringify(diagnosis, null, 2));
    if (diagnosis.oauth.configured && !diagnosis.oauth.backendAvailable) process.exitCode = 1;return;
  }
  if (command === 'pairing') {
    const settings = await createEncryptedStateFile(join(options.dataDirectory, 'settings.bin'), options.stateKey).load();
    if (!settings?.token) throw Error('Start the service once before pairing');
    console.log('Ingest-only token (copy locally into Zepp settings): ' + settings.token);return;
  }
  const service = await startHostedService({ ...options, onMonitorError: code => console.error(code) });
  console.log('Local control: ' + service.host.dashboardUrl);console.log('Ingress behind TLS proxy: ' + service.ingressUrl);
  console.log('Use the pairing command locally for the ingest-only capability.');
  const controller = new AbortController();let stopping;
  const stop = () => { controller.abort();stopping ??= service.close().catch(() => { process.exitCode = 1; }); };
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, stop);
  if (command === 'soak') {
    try {
      const saveReport = async report => {
        const target = join(options.dataDirectory, 'soak-report.json');
        await writeFile(target + '.tmp', JSON.stringify(report, null, 2), { mode: 0o600 });await rename(target + '.tmp', target);
      };
      const report = await runHarvestSoak({ host: service.host, durationMs: configuration.soakDurationMs, signal: controller.signal, onSample: saveReport });
      await saveReport(report);console.log('Wrote redacted soak-report.json. Continue harvesting until stopped.');
    } catch (error) { await service.close();throw error; }
  }
}
main().catch(error => {
  console.error(error.message === 'state-unavailable' ? 'Saved state could not be opened. Check the original HC_STORE_KEY, configuration path and file permissions; keep the existing files.' : error.message);
  process.exitCode = 1;
});
