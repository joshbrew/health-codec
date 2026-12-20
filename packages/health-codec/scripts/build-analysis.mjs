await import('../../dynamic-signal-filter/scripts/build-analysis.mjs');
import { cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
for (const folder of ['analysis', 'processing', 'core', 'examples']) {
  const output = new URL('../dist/' + folder + '/', import.meta.url);
  await mkdir(output, { recursive: true });
  await cp(new URL('../../dynamic-signal-filter/dist/' + folder + '/', import.meta.url), output, { recursive: true });
}

// esbuild inlines the shared source helper. Point inferred TS types at the
// matching declaration shipped in this archive, even outside the monorepo.
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
for (const name of await readdir(dist, {recursive:true})) {
  if (!name.endsWith('.d.ts')) continue;
  const file = join(dist, name);
  const text = await readFile(file, 'utf8');
  if (!text.includes('dynamic-signal-filter/source')) continue;
  const target = relative(dirname(file), join(dist, 'core/source.js')).split(sep).join('/');
  await writeFile(file, text.replaceAll('dynamic-signal-filter/source', target.startsWith('.') ? target : './'+target));
}
