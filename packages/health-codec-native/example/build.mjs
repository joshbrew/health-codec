import { build } from 'esbuild';
import { copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
await mkdir(new URL('./www/', import.meta.url), { recursive: true });
await copyFile(new URL('./index.html', import.meta.url), new URL('./www/index.html', import.meta.url));
await build({ absWorkingDir: fileURLToPath(new URL('./', import.meta.url)), entryPoints: ['index.js'], outfile: 'www/index.js', platform: 'browser', format: 'esm', bundle: true, target: 'es2022', logLevel: 'warning' });
