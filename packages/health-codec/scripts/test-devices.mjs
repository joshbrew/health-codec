import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
await build({ absWorkingDir: root, entryPoints: ['tests/devices.test.ts', 'tests/capacitor-ble.test.ts'], outdir: '.temp/tests', outExtension: { '.js': '.mjs' }, bundle: true, platform: 'node', format: 'esm', target: 'node22', logLevel: 'warning' });
execFileSync(process.execPath, ['--test', '--test-reporter=spec', '.temp/tests/devices.test.mjs', '.temp/tests/capacitor-ble.test.mjs', 'tests/device-workers.test.mjs'], { cwd: root, stdio: 'inherit' });
