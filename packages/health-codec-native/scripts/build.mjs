import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url)), require = createRequire(import.meta.url);
execFileSync(process.execPath, [join(dirname(require.resolve('typescript/package.json')), 'bin/tsc'), '-p', 'tsconfig.json'], { cwd: root, stdio: 'inherit' });
await build({ absWorkingDir: root, entryPoints: ['src/index.ts', 'src/web.ts'], outdir: 'dist', bundle: true, splitting: true, platform: 'browser', format: 'esm', target: 'es2022', external: ['@capacitor/core'], logLevel: 'warning' });
console.log('Optional Capacitor bridge JavaScript and declarations built. Native code is built by the host platforms.');
