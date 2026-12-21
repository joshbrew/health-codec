// Check local files and section links offline. External resources are validated
// as URLs by navigation.mjs and do not require network access during a build.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const core = resolve(root, 'packages/health-codec');
const pages = new Set([
  resolve(root, 'README.md'),
  resolve(root, 'packages/README.md'),
  resolve(core, 'README.md'),
  resolve(core, 'examples/README.md'),
]);
for (const name of readdirSync(resolve(root, 'packages'))) {
  if (name.startsWith('health-codec-')) {
    pages.add(resolve(root, 'packages', name, 'README.md'));
  }
}
for (const dir of ['docs', 'src/integrations', 'src/transports']) {
  for (const name of readdirSync(resolve(core, dir), { recursive: true })) {
    if (name.endsWith('.md')) pages.add(resolve(core, dir, name));
  }
}

function prose(file) {
  return readFileSync(file, 'utf8')
    .replaceAll('\r', '')
    .replace(/^(?:~~~|\x60{3}).*\n[\s\S]*?^(?:~~~|\x60{3}).*$/gm, '');
}

const cache = new Map();
function headings(file) {
  if (!cache.has(file)) {
    const source = prose(file);
    const ids = new Set();
    for (const [, text] of source.matchAll(/^#{1,6} (.+)$/gm)) {
      const id = text
        .trim()
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[^\p{L}\p{N} _-]/gu, '')
        .toLowerCase()
        .replaceAll(' ', '-');
      let suffix = 0;
      while (ids.has(suffix ? id + '-' + suffix : id)) suffix++;
      ids.add(suffix ? id + '-' + suffix : id);
    }
    for (const [, name] of source.matchAll(/(?:id|name)="([^"]+)"/g))
      ids.add(name);
    cache.set(file, ids);
  }
  return cache.get(file);
}

const failures = [];
let count = 0;
for (const page of pages) {
  const links =
    /(?:\]\(|(?:src|href)=")(?![a-z]+:|\/)([^)"\s#?]*)(?:#([^)"\s?]+))?/gi;
  for (const [, file, anchor] of prose(page).matchAll(links)) {
    if (!file && !anchor) continue;
    const target = file ? resolve(dirname(page), decodeURI(file)) : page;
    count++;
    if (
      !existsSync(target) ||
      (anchor &&
        target.endsWith('.md') &&
        !headings(target).has(decodeURIComponent(anchor)))
    ) {
      failures.push(
        relative(root, page) + ' -> ' + file + (anchor ? '#' + anchor : ''),
      );
    }
  }
}
if (failures.length) throw Error('Broken guide links\n' + failures.join('\n'));
console.log(count, 'local links checked across', pages.size, 'pages');
