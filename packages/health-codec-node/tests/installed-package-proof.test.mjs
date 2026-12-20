import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

test('a failed offline install proof preserves its error and removes its own temporary files', async () => {
  const temp = await realpath(tmpdir());
  const root = await mkdtemp(join(temp, 'health-codec-proof-test-'));
  try {
    const npm = join(root, 'fake-npm.cjs');
    await writeFile(npm, 'console.error("fixture npm failure"); process.exitCode = 73;\n');
    const helper = new URL('../scripts/installed-package-proof.mjs', import.meta.url).href;
    const code = `
      import assert from 'node:assert/strict';
      import { runInstalledPackageProof } from ${JSON.stringify(helper)};
      await assert.rejects(runInstalledPackageProof({ name: 'fixture', files: [] }), /fixture npm failure/);
    `;
    const child = spawnSync(process.execPath, ['--input-type=module', '-e', code], {
      env: { ...process.env, TMPDIR: root, TMP: root, TEMP: root, npm_execpath: npm },
      encoding: 'utf8', windowsHide: true, timeout: 10_000,
    });
    assert.equal(child.status, 0, child.error?.message ?? child.stderr);
    assert.deepEqual(await readdir(root), ['fake-npm.cjs']);
  } finally {
    assert.equal(dirname(root), temp);
    assert.equal(await realpath(root), root);
    await rm(root, { recursive: true, maxRetries: 3 });
  }
});
