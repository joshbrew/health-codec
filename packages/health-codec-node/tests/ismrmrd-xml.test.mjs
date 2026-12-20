import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readdir, unlink, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { openIsmrmrdHdf5File } from "../src/ismrmrd-hdf5.mjs";
import {
  parseIsmrmrdExperimentXml,
  parseIsmrmrdImageMeta,
  ismrmrdExperimentEncoding,
  ismrmrdMetaAttribute,
} from "health-codec/clinical/ismrmrd/xml";

test("actual isolated HDF5 records compose with typed XML, explicit encoding selection and untouched raw image data", async () => {
  const directory = await mkdtemp(join(tmpdir(), "health-codec-mrd-xml-"));
  const python =
    process.env.HEALTH_CODEC_TEST_PYTHON ??
    (process.platform === "win32" ? "python" : "python3");
  let recording;
  try {
    execFileSync(
      python,
      [
        fileURLToPath(
          new URL("./create-ismrmrd-hdf5-fixtures.py", import.meta.url),
        ),
        directory,
      ],
      { stdio: "pipe", windowsHide: true },
    );
    execFileSync(
      python,
      [
        fileURLToPath(
          new URL("./create-ismrmrd-xml-fixture.py", import.meta.url),
        ),
        join(directory, "little.h5"),
        fileURLToPath(
          new URL(
            "../../health-codec/tests/fixtures/ismrmrd-header.xml",
            import.meta.url,
          ),
        ),
      ],
      { stdio: "pipe", windowsHide: true },
    );
    recording = await openIsmrmrdHdf5File({
      path: join(directory, "little.h5"),
      pythonPath: python,
    });
    const xml = await recording.readText("/dataset/xml"),
      originalXml = new Uint8Array(xml.data);
    const header = await parseIsmrmrdExperimentXml(xml.data);
    assert.equal(header.data.encoding.length, 3);
    const readout = await recording.readAcquisition(0),
      index = readout.header.encoding_space_ref;
    assert.equal(index, 2);
    assert.equal(ismrmrdExperimentEncoding(header, index).trajectory, "spiral");
    const image = await recording.readImage("/dataset/image_1", 0),
      originalImage = new Uint8Array(image.raw);
    const meta = await parseIsmrmrdImageMeta(image.attributes);
    assert.equal(ismrmrdMetaAttribute(meta, "EchoTime"), 20.5);
    assert.deepEqual(ismrmrdMetaAttribute(meta, "DataRole"), [
      "Image",
      "synthetic",
    ]);
    assert.deepEqual(image.raw, originalImage);
    assert.deepEqual(xml.data, originalXml);
    const stats = await recording.stats();
    assert.equal(stats.deniedVlenAllocations, 0);
  } finally {
    await recording?.close();
    for (const name of await readdir(directory))
      await unlink(join(directory, name));
    await rmdir(directory);
  }
});
