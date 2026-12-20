import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url)), require = createRequire(import.meta.url);
execFileSync(process.execPath, [join(dirname(require.resolve('typescript/package.json')), 'bin/tsc'), '-p', 'tsconfig.json'], { cwd: root, stdio: 'inherit' });
await build({ absWorkingDir: root, entryPoints: ['src/index.ts'], outdir: 'dist', bundle: true, format: 'esm', platform: 'browser', target: 'es2022', packages: 'external' });
