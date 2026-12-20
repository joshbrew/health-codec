import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, appendFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHealthApi } from "health-codec/api";
import { neuroelectricsNedfFileDevice } from "health-codec-node/neuroelectrics/nedf";
import { fixture, source } from "./neuroelectrics-nedf-source.mjs";
import { proveNeuroelectricsNedfHttp } from "./neuroelectrics-nedf-http-proof.mjs";
test(
  "native NEDF file words/header/motion/stimulation pass authenticated worker HTTP and finite EOF",
  { timeout: 15000 },
  proveNeuroelectricsNedfHttp,
);
async function saved() {
  const directory = await mkdtemp(join(tmpdir(), "health-codec-nedf-file-")),
    path = join(directory, "original.nedf"),
    f = fixture();
  await writeFile(path, f.bytes);
  return { path, f };
}
test("inert Node file adapter pins path,source and header layout and rejects remote setup selection", async () => {
  const { path } = await saved(),
    options = {
      path,
      source: { ...source },
      expected: { eegLabels: ["C3", "C3", "C5"] },
    },
    definition = neuroelectricsNedfFileDevice(options);
  options.source.targetUserId = "changed";
  options.expected.eegLabels[0] = "changed";
  const d = createHealthApi({ board: definition }).device("board");
  await assert.rejects(d.start({ path: "other" }));
  await d.start({});
  assert.equal((await d.getEeg()).raw.source.targetUserId, "fixture-owner");
  await d.disconnect();
  assert.throws(() =>
    neuroelectricsNedfFileDevice({ ...options, path: "relative.nedf" }),
  );
});
test("shared bounded Node file owner detects file size/identity changes before another block", async () => {
  const { path } = await saved(),
    d = createHealthApi({
      board: neuroelectricsNedfFileDevice({
        path,
        source,
        parser: { batchSamples: 5 },
      }),
    }).device("board");
  await d.start({});
  assert.equal((await d.getEeg()).status, "ok");
  await appendFile(path, new Uint8Array([1]));
  assert.equal((await d.getEeg()).status, "source-error");
  await d.disconnect();
});
test("missing/directory inputs fail sanitized and closing releases the actual file handle", async () => {
  const { path } = await saved(),
    d = createHealthApi({
      board: neuroelectricsNedfFileDevice({ path, source }),
    }).device("board");
  await d.start({});
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.forced, false);
  await writeFile(path, fixture({ version: "1.2" }).bytes);
  await d.start({});
  assert.equal(d.api.connection().metadata().version, "1.2");
  await d.disconnect();
  const missing = createHealthApi({
    board: neuroelectricsNedfFileDevice({ path: path + ".missing", source }),
  }).device("board");
  await assert.rejects(missing.start({}), (e) => !e.message.includes(path));
});
