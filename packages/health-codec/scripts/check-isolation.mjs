import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const { exports: entries } = JSON.parse(
  readFileSync(new URL('package.json', root)),
);
const selected = process.argv[2];

if (selected) {
  // Each check uses a fresh process so the module cache cannot hide an import.
  const loaded = [];
  const hooks = registerHooks({
    load(url, context, nextLoad) {
      loaded.push(url);
      return nextLoad(url, context);
    },
  });
  const device = await import('health-codec/' + selected.slice(2));
  hooks.deregister();

  const id = selected.split('/').at(-1);
  for (const url of loaded) {
    assert(
      !/\/dist\/api\/(?:sources|local|local-sources)\.js$/.test(url),
      url,
    );
    assert(!/\/dist\/(?:node|workers)\//.test(url), url);
    const driver = url.match(/\/dist\/integrations\/([^/]+)\//)?.[1];
    if (driver) assert.equal(driver, id, selected + ' loaded ' + driver);
    if (selected.startsWith('./api/sources/')) {
      assert(!url.includes('/dist/local/'), url);
    }
  }

  const group = selected.startsWith('./api/sources/')
    ? 'sources'
    : id === 'polar'
      ? 'local-sources'
      : 'local';
  const combined = await import('health-codec/api/' + group);
  const names = Object.keys(device).filter((name) => name.endsWith('Device'));
  assert(names.length > 0, selected);
  for (const name of names) assert.equal(device[name], combined[name], name);
} else {
  const keys = Object.keys(entries).filter(
    (key) =>
      key.startsWith('./api/sources/') ||
      /^\.\/api\/local\/(?:banglejs|polar|heart-rate|serial)$/.test(key),
  );
  for (const key of keys) {
    execFileSync(process.execPath, [fileURLToPath(import.meta.url), key], {
      stdio: 'inherit',
    });
  }
  console.log(
    keys.length,
    'single-driver imports checked in fresh processes',
  );
}
