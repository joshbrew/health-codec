/** Optional interoperability check with an independently installed NiBabel. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rmdir, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHealthApi } from 'health-codec/api';
import { niftiAffine, niftiScaledValues, niftiValues, niftiVoxelIndex } from 'health-codec/files/nifti';
import { niftiDevice } from 'health-codec-node/nifti';

const python = process.argv[2] ?? (process.platform === 'win32' ? 'python' : 'python3');
const stage = await mkdtemp(join(tmpdir(), 'health-codec-nibabel-'));
const api = createHealthApi({ imaging: niftiDevice({ batchVoxels: 5 }) });
try {
  const fixture = fileURLToPath(new URL('./nifti-nibabel-fixtures.py', import.meta.url));
  const expected = JSON.parse(execFileSync(python, [fixture, stage], {
    encoding: 'utf8', timeout: 15000, windowsHide: true,
  }));
  const verified = [];
  for (const test of expected.cases) {
    const device = await api.start('imaging', {
      path: join(stage, test.path),
      ...(test.imagePath ? { imagePath: join(stage, test.imagePath) } : { compression: 'gzip' }),
    });
    try {
      const { header } = device.api.connection().manifest;
      assert.equal(header.version, test.version);
      assert.equal(header.littleEndian, test.little);
      assert.deepEqual(header.shape, test.shape.map(BigInt));
      assert.deepEqual(header.pixdim.slice(1, 5), test.zooms);
      assert.equal(header.units, 10);
      assert.equal(niftiVoxelIndex(header, [2n, 1n, 1n, 1n]), 23n);
      for (const form of ['qform', 'sform']) {
        assert.ok(niftiAffine(header, form).every((value, i) => Math.abs(value - test[form][i]) < 1e-6), form);
      }

      const first = await device.getImaging({ start: 4n, count: 3 });
      assert.equal(first.status, 'ok');
      assert.deepEqual([...niftiValues(first.raw).values], test.counts.slice(4, 7));
      const bytes = [], counts = [], scaled = [];
      for await (const reading of device.stream('imaging')) {
        assert.equal(reading.status, 'ok');
        assert.equal(reading.raw.start, BigInt(counts.length));
        assert.ok(reading.raw.count <= 5);
        bytes.push(Buffer.from(reading.raw.raw));
        counts.push(...niftiValues(reading.raw).values);
        scaled.push(...niftiScaledValues(reading.raw, header));
      }
      assert.equal(Buffer.concat(bytes).toString('hex'), test.rawHex);
      assert.deepEqual(counts, test.counts);
      assert.deepEqual(scaled, test.scaled);
      verified.push({ version: test.version, storage: header.storage, littleEndian: test.little, voxels: counts.length });
    } finally {
      await device.disconnect();
    }
  }
  console.log(JSON.stringify({ reference: 'NiBabel', version: expected.version, synthetic: true, verified }));
} finally {
  try { await api.close(); }
  finally {
    for (const name of ['synthetic.nii.gz', 'synthetic.hdr', 'synthetic.img']) {
      await unlink(join(stage, name)).catch(error => { if (error.code !== 'ENOENT') throw error; });
    }
    await rmdir(stage);
  }
}
