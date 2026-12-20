import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
const root = new URL('../../../', import.meta.url);
if (process.argv.includes('--tests')) {
  const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', 'packages/health-codec-node/tests/weart-tcp.test.mjs'], { cwd: root, encoding: 'utf8', windowsHide: true, timeout: 30000 });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const evidence = { focusedTests: Number(r.stdout.match(/# tests (\d+)/)[1]), passed: true, simulator: true, workerDeadlineDuringParentBlock: true, physicalOutput: false };
  if (process.env.HEALTH_CODEC_WEART_TCP_TEST_EVIDENCE) await writeFile(process.env.HEALTH_CODEC_WEART_TCP_TEST_EVIDENCE, JSON.stringify(evidence, null, 2) + '\n');
  console.log(JSON.stringify(evidence));
} else if (process.argv.includes('--imports')) {
  const results = [];
  for (const entry of ['src/weart.mjs', 'src/integrations/weart/worker.mjs', 'src/weart-session.mjs', 'src/weart-device.mjs']) {
    const result = await build({ entryPoints: [fileURLToPath(new URL('../' + entry, import.meta.url))], bundle: true, platform: 'node', format: 'esm', target: 'node22', write: false, metafile: true }),
      inputs = Object.keys(result.metafile.inputs).map(p => p.replaceAll('\\', '/'));
    for (const p of inputs) assert.match(p, /(?:health-codec-node\/src\/(?:weart(?:-session|-device)?\.mjs|native-lifecycle\.mjs|integrations\/weart\/(?:client|worker|options|selection|selected|device|control-input|control-owner|recovery|lifecycle)\.mjs|transports\/native-validation\.mjs)|health-codec\/dist\/(?:local\/weart|api\/(?:index|callback))\.js)$/);
    for (const output of Object.values(result.metafile.outputs)) for (const item of output.imports) assert.ok(item.path.startsWith('node:'), item.path);
    results.push({ entry, bytes: result.outputFiles[0].contents.byteLength, inputs });
  }
  const evidence = { runtimeDependencies: 0, optionalBackends: 0, separateWorkerAsset: true, entries: results };
  if (process.env.HEALTH_CODEC_WEART_TCP_IMPORT_EVIDENCE) await writeFile(process.env.HEALTH_CODEC_WEART_TCP_IMPORT_EVIDENCE, JSON.stringify(evidence, null, 2) + '\n');
  console.log(JSON.stringify(evidence));
} else {
  const a = JSON.parse(await readFile(new URL('packages/health-codec/evidence/audits/weart-protocol-audit.json', root), 'utf8'));
  assert.ok(a.completedSteps >= 2);
  assert.equal(a.deviceBaselineComplete, true);
  assert.equal(a.validation.transport.tests.focusedTests, 23);
  assert.equal(a.validation.transport.installed.proof.workerTcpWorkflow, true);
  assert.equal(a.validation.transport.installed.optionalBackendsInstalled, false);
  assert.equal(a.validation.transport.imports.optionalBackends, 0);
  assert.deepEqual(a.validation.transport.installed.installedPackages, ['health-codec', 'health-codec-node']);
  assert.equal(a.liveEndpointOpened, false);
  assert.equal(a.physicalOutput, false);
  for (const [p, h] of Object.entries(a.runtimeContractHashes)) assert.equal(createHash('sha256').update(await readFile(new URL(p, root))).digest('hex'), h, p);
  const p = JSON.parse(await readFile(new URL('packages/health-codec-node/package.json', root), 'utf8'));
  assert.equal(p.exports['./weart'].import, './src/weart.mjs');
  assert.equal(p.dependencies, undefined);
  const source = await readFile(new URL('packages/health-codec-node/src/integrations/weart/worker.mjs', root), 'utf8');
  assert.ok(source.includes('snapshotQuery(m.query)'));
  assert.ok(!source.includes('setInterval'));
  console.log(JSON.stringify({ candidate: 'weart', stage: '4/4-source-complete', checkedSurface: 'passive-tcp', focusedTests: 23, optionalWorkerTransport: true, simulatorOnly: true, deviceBaselineComplete: true }));
}
