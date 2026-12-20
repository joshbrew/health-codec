import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { openWfdbFiles } from "../src/wfdb.mjs";
import { aha, cat, record } from "../../health-codec/tests/fixtures/wfdb.mjs";
const reference = process.env.HEALTH_CODEC_TEST_WFDB_REFERENCE,
  pythonPath = process.env.HEALTH_CODEC_TEST_WFDB_PYTHON,
  error = (code) => (e) => e.code === code;
async function fixture() {
  const dir = await mkdtemp(join(tmpdir(), "health-codec-wfdb-extra-")),
    r = record(),
    signalFiles = {};
  const headerPath = join(dir, "record.hea");
  await writeFile(headerPath, r.header);
  for (const [name, bytes] of Object.entries(r.files)) {
    signalFiles[name] = join(dir, name);
    await writeFile(signalFiles[name], bytes);
  }
  return { dir, input: { headerPath, signalFiles } };
}
const selected = (name) => ({
  headerPath: join(reference, name + ".hea"),
  signalFiles: { [name + ".dat"]: join(reference, name + ".dat") },
  flac: { pythonPath },
});
test(
  "all three FLAC formats: native ranges,SPF2,+sample offsets,missing sentinels,independent clock and checksum agree with WFDB4.3.1",
  { skip: !reference || !pythonPath },
  async () => {
    const evidence = JSON.parse(
      await readFile(join(reference, "flac-expected.json"), "utf8"),
    );
    for (const r of evidence.records) {
      const c = await openWfdbFiles(selected(r.name));
      try {
        const first = (await c.readSignals({ frameCount: 3 })).parts[0];
        for (let j = 0; j < 2; j++)
          assert.deepEqual([...first.channels[j].digital], r.digital[j]);
        assert.equal(first.channels[0].sampleRateHz, 250);
        assert.equal(first.compressed[0].info.sampleRateHz, 96000);
        assert.equal(first.compressed[0].startSample, 2n);
        assert.equal(
          first.channels[0].valid[0],
          r.bits === 16 && r.format === 524 ? 1 : 0,
        );
        assert.deepEqual(first.raw, []);
        const p = (await c.readSignals({ startFrame: 1n, frameCount: 1 }))
          .parts[0];
        assert.deepEqual([...p.channels[0].digital], r.digital[0].slice(2, 4));
        assert.deepEqual([...p.channels[1].digital], r.digital[1].slice(2, 4));
        assert.ok(
          (await c.verifyChecksums()).every((x) => x.status === "match"),
        );
      } finally {
        await c.close();
      }
    }
  },
);
test(
  "FLAC is opt-in,and a selected missing runtime does not affect uncompressed reads",
  { skip: !reference },
  async () => {
    const name = "flac516_16",
      r = selected(name);
    delete r.flac;
    await assert.rejects(openWfdbFiles(r), error("unsupported"));
    await assert.rejects(
      openWfdbFiles({
        ...r,
        flac: { pythonPath: join(tmpdir(), "no-health-codec-python.exe") },
      }),
      error("unsupported"),
    );
    const { input } = await fixture(),
      c = await openWfdbFiles({
        ...input,
        flac: { pythonPath: join(tmpdir(), "no-health-codec-python.exe") },
      });
    try {
      await c.readSignals({ frameCount: 1 });
    } finally {
      await c.close();
    }
  },
);
test(
  "FLAC corrupt frame CRC fails rather than yielding repaired or zero-filled samples",
  { skip: !reference || !pythonPath },
  async () => {
    const { dir } = await fixture(),
      name = "flac516_16",
      headerPath = join(dir, name + ".hea"),
      path = join(dir, name + ".dat");
    await writeFile(headerPath, await readFile(join(reference, name + ".hea")));
    const b = await readFile(join(reference, name + ".dat"));
    b[b.length - 1] ^= 1;
    await writeFile(path, b);
    let c;
    try {
      c = await openWfdbFiles({
        headerPath,
        signalFiles: { [name + ".dat"]: path },
        flac: { pythonPath },
      });
      await assert.rejects(c.readSignals({ frameCount: 3 }), (e) =>
        ["io", "truncated", "format"].includes(e.code),
      );
    } catch (e) {
      if (!["io", "truncated", "format"].includes(e.code)) throw e;
    } finally {
      await c?.close();
    }
  },
);
test(
  "FLAC per-read abort closes worker and persistent process",
  { skip: !reference || !pythonPath },
  async () => {
    const c = await openWfdbFiles(selected("flac524_24")),
      a = new AbortController(),
      p = c.readSignals({ frameCount: 3, signal: a.signal });
    a.abort();
    await assert.rejects(p, error("aborted"));
    await c.close();
    assert.equal(c.closed, true);
  },
);
test("independent AHA cursors keep timestamp modes and reserved bytes across bounded batches", async () => {
  const { dir, input } = await fixture(),
    path = join(dir, "notes.aha");
  await writeFile(
    path,
    cat(
      aha({ time: 0x12345678 }),
      aha({ code: "U", time: -1 }),
      new Uint8Array(992).fill(255),
    ),
  );
  const c = await openWfdbFiles({
    ...input,
    annotations: {
      tape: { path, format: "aha-distribution" },
      native: { path, format: "aha-wfdb" },
    },
    maxReadBytes: 2200,
  });
  try {
    const tape = await c.readAnnotations({ annotator: "tape", limit: 1 }),
      native = await c.readAnnotations({ annotator: "native", limit: 1 });
    assert.equal(tape.raw[0].time, 0x12345678n);
    assert.equal(tape.raw[0].timeUnit, "milliseconds");
    assert.equal(native.raw[0].timeUnit, "sample-intervals");
    assert.equal(native.raw[0].nativeWfdbCode, 42);
    assert.equal(native.raw[0].subtype, -2);
    let done = false,
      count = 1;
    while (!done) {
      const b = await c.readAnnotations({ annotator: "native", limit: 4096 });
      count += b.raw.length;
      done = b.done;
    }
    assert.equal(count, 3);
  } finally {
    await c.close();
  }
});
test("AHA malformed cursor stays failed while waveforms remain available", async () => {
  const { dir, input } = await fixture(),
    path = join(dir, "broken.aha");
  await writeFile(path, aha());
  const c = await openWfdbFiles({
    ...input,
    annotations: { bad: { path, format: "aha-wfdb" } },
  });
  try {
    await assert.rejects(
      c.readAnnotations({ annotator: "bad" }),
      error("truncated"),
    );
    await assert.rejects(
      c.readAnnotations({ annotator: "bad" }),
      error("truncated"),
    );
    assert.ok((await c.readSignals({ frameCount: 1 })).parts.length);
  } finally {
    await c.close();
  }
});
test(
  "parent-owned optional decoder process exits on both explicit close and abort",
  { skip: !reference || !pythonPath },
  async () => {
    const { openFlacProcess } =
        await import("../src/integrations/wfdb/flac-process.mjs"),
      path = join(reference, "flac516_16.dat");
    for (const aborted of [false, true]) {
      const a = new AbortController(),
        p = await openFlacProcess(
          { pythonPath },
          [path],
          { timeoutMs: 30000, maxReadBytes: 1048576, maxFileBytes: 1048576 },
          a.signal,
        );
      assert.ok(p.pid > 0);
      const opened = await p.request("open", path);
      assert.equal(opened.value.bits, 16);
      const read = await p.request("read", path, { start: "2", count: 2 });
      assert.equal(read.bytes.length, 16);
      if (aborted) a.abort();
      await p.close();
      assert.throws(() => process.kill(p.pid, 0));
    }
  },
);
test(
  "large binary FLAC replies cross pipe boundaries without JSON/base64 expansion",
  { skip: !reference || !pythonPath },
  async () => {
    const c = await openWfdbFiles(selected("flac_large"));
    try {
      const p = (await c.readSignals({ frameCount: 70000 })).parts[0];
      assert.equal(p.channels.length, 4);
      for (let j = 0; j < 4; j++)
        for (const i of [0, 1, 16383, 32768, 69999])
          assert.equal(
            p.channels[j].digital[i],
            (((i * 4 + j) * 37) % 60000) - 30000,
          );
      assert.ok((await c.verifyChecksums()).every((x) => x.status === "match"));
    } finally {
      await c.close();
    }
  },
);
test(
  "optional FLAC handle LRU reopens17 explicitly mapped groups without data loss",
  { skip: !reference || !pythonPath },
  async () => {
    const dir = await mkdtemp(join(tmpdir(), "health-codec-flac-lru-")),
      source = await readFile(join(reference, "flac516_16.dat")),
      signalFiles = {},
      lines = ["lru 34 125 3"];
    for (let j = 0; j < 17; j++) {
      const name = `part${j}.dat`,
        path = join(dir, name);
      await writeFile(path, source);
      signalFiles[name] = path;
      for (let k = 0; k < 2; k++)
        lines.push(
          `${name} 516x2+2 200(0)/mV 16 0 0 ${k ? 196 : -32621} 0 group${j}_${k}`,
        );
    }
    const headerPath = join(dir, "lru.hea");
    await writeFile(headerPath, lines.join("\n") + "\n");
    const c = await openWfdbFiles({
      headerPath,
      signalFiles,
      flac: { pythonPath },
    });
    try {
      const p = (await c.readSignals({ frameCount: 3 })).parts[0];
      assert.equal(p.channels.length, 34);
      assert.equal(p.compressed.length, 17);
      assert.ok((await c.verifyChecksums()).every((x) => x.status === "match"));
    } finally {
      await c.close();
    }
  },
);
test(
  "oversized FLAC metadata is rejected before native codec parsing",
  { skip: !reference || !pythonPath },
  async () => {
    const { dir } = await fixture(),
      name = "flac516_16",
      headerPath = join(dir, name + ".hea"),
      path = join(dir, name + ".dat"),
      original = await readFile(join(reference, name + ".dat"));
    await writeFile(headerPath, await readFile(join(reference, name + ".hea")));
    await writeFile(path, original);
    await assert.rejects(
      openWfdbFiles({
        headerPath,
        signalFiles: { [name + ".dat"]: path },
        flac: { pythonPath, maxMetadataBytes: 42 },
      }),
      error("bounds"),
    );
  },
);
