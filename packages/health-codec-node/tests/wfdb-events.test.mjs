import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { openWfdbFiles } from "../src/wfdb.mjs";
import { openWfdbAnnotations } from "health-codec/files/wfdb";
import { encodeHealthWire, decodeHealthWire } from "health-codec/rpc/wire";
import {
  record,
  cat,
  annWord,
  aux,
  aha,
} from "../../health-codec/tests/fixtures/wfdb.mjs";
const error = (code) => (e) => e.code === code;
async function fixture() {
  const dir = await mkdtemp(join(tmpdir(), "health-codec-canonical-events-")),
    r = record(),
    headerPath = join(dir, "record.hea"),
    signalFiles = {};
  await writeFile(headerPath, r.header);
  for (const [name, b] of Object.entries(r.files)) {
    signalFiles[name] = join(dir, name);
    await writeFile(signalFiles[name], b);
  }
  return { dir, input: { headerPath, signalFiles } };
}
test("Node worker and browser reader return identical authoritative event batches for every source encoding", async () => {
  for (const format of ["wfdb", "aha-distribution", "aha-wfdb"]) {
    const { dir, input } = await fixture(),
      path = join(dir, "events.ann"),
      bytes =
        format === "wfdb"
          ? cat(
              annWord(22),
              aux("## time resolution: 500"),
              annWord(1, 7),
              annWord(0),
            )
          : cat(aha({ time: 7 }), Uint8Array.of(255));
    await writeFile(path, bytes);
    const binding = {
        path,
        format,
        clockId: "explicit-clock",
        sampleRateHz: 500,
      },
      c = await openWfdbFiles({ ...input, annotations: { notes: binding } }),
      browser = openWfdbAnnotations(bytes, binding);
    try {
      const a = await c.readAnnotations({ annotator: "notes" }),
        b = await browser.read();
      assert.deepEqual(a, b);
      assert.equal("events" in a, false);
      assert.ok(a.raw[0].raw instanceof Uint8Array);
      assert.deepEqual(decodeHealthWire(encodeHealthWire(a)), a);
    } finally {
      await c.close();
      await browser.close();
    }
  }
});
test("source-rate disagreement poisons only that annotator while waveforms remain accessible", async () => {
  const { dir, input } = await fixture(),
    path = join(dir, "events.atr");
  await writeFile(
    path,
    cat(annWord(22), aux("## time resolution: 500"), annWord(1), annWord(0)),
  );
  const c = await openWfdbFiles({
    ...input,
    annotations: { notes: { path, format: "wfdb", sampleRateHz: 250 } },
  });
  try {
    await assert.rejects(
      c.readAnnotations({ annotator: "notes" }),
      error("ambiguous"),
    );
    await assert.rejects(
      c.readAnnotations({ annotator: "notes" }),
      error("ambiguous"),
    );
    assert.equal(
      (await c.readSignals({ frameCount: 1 })).parts[0].channels[0].digital[0],
      1,
    );
  } finally {
    await c.close();
  }
});
test("annotation binding clock/rate options are validated before worker startup", async () => {
  const { dir, input } = await fixture(),
    path = join(dir, "events.atr");
  for (const fields of [
    { clockId: "" },
    { clockId: "\n" },
    { sampleRateHz: 0 },
    { sampleRateHz: "500" },
  ])
    await assert.rejects(
      openWfdbFiles({
        ...input,
        annotations: { notes: { path, format: "wfdb", ...fields } },
      }),
      error("input"),
    );
});
