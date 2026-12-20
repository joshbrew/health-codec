import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname, basename, resolve } from "node:path";
import assert from "node:assert/strict";
import { encodeHealthWire } from "health-codec/rpc/wire";
import {
  emWaveMetadataKinds,
  emWaveBlobFields,
} from "health-codec/files/heartmath-emdb";
import { fixture, source } from "./heartmath-emdb-source.mjs";
export const schema = [
  ...Object.entries(emWaveMetadataKinds),
  ...emWaveBlobFields.map((f) => [f, "blob"]),
];
const wireModules = fileURLToPath(
  new URL("./transports/process/python/", import.meta.resolve("health-codec-node/server")),
);
export async function updateDatabase(
  python,
  path,
  testRecId,
  update,
  directory,
) {
  const wire = join(directory, "update.wire");
  await writeFile(wire, encodeHealthWire({ path, testRecId, update }));
  const r = spawnSync(
    python,
    [
      "-B",
      fileURLToPath(new URL("./heartmath-emdb-build.py", import.meta.url)),
      wireModules,
      wire,
    ],
    { encoding: "utf8", windowsHide: true, timeout: 10000 },
  );
  assert.equal(r.status, 0, r.stderr);
}
export async function database(python, options = {}) {
  const directory = await mkdtemp(join(tmpdir(), "health-codec-emwave-db-")),
    path = join(directory, "session.emdb"),
    wire = join(directory, "source.wire"),
    f = fixture({ endian: options.endian ?? 1 });
  if (options.row) {
    Object.assign(f.input.row, options.row);
    f.expected.testRecId = f.input.row.TestRecID;
    f.expected.clientRecId = f.input.row.ClientRecID;
  }
  await writeFile(
    wire,
    encodeHealthWire({ path, schema, input: f.input, ...options }),
  );
  const result = spawnSync(
    python,
    [
      "-B",
      fileURLToPath(new URL("./heartmath-emdb-build.py", import.meta.url)),
      wireModules,
      wire,
    ],
    { encoding: "utf8", windowsHide: true, timeout: 10000 },
  );
  assert.equal(result.status, 0, result.stderr);
  return {
    path,
    f,
    source,
    directory,
    async close() {
      assert.equal(dirname(resolve(directory)), resolve(tmpdir()));
      assert.ok(basename(directory).startsWith("health-codec-emwave-db-"));
      await rm(directory, { recursive: true, force: true });
    },
  };
}
