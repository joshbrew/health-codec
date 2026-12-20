import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { writeWfdbAnnotationsFile, openWfdbFiles } from "../src/wfdb.mjs";
import {
  encodeWfdbAnnotations,
  encodeWfdbAhaAnnotations,
  copyWfdbAnnotations,
  readWfdbAnnotations,
  readWfdbAhaAnnotations,
  WfdbError,
} from "health-codec/files/wfdb";
import {
  cat,
  annWord,
  record,
  aha,
} from "../../health-codec/tests/fixtures/wfdb.mjs";
const error = (code) => (e) => e instanceof WfdbError && e.code === code,
  reference = process.env.HEALTH_CODEC_TEST_WFDB_REFERENCE,
  python = process.env.HEALTH_CODEC_TEST_WFDB_PYTHON;
const temp = () => mkdtemp(join(tmpdir(), "health-codec-wfdb-export-"));
const all = async (it) => {
  const a = [];
  for await (const e of it) a.push(e);
  return a;
};
test("file export publishes completed structured bytes and leaves no staging file", async () => {
  const dir = await temp(),
    path = join(dir, "written.atr"),
    result = await writeWfdbAnnotationsFile({
      path,
      chunks: encodeWfdbAnnotations([
        { sample: 0n, code: 1 },
        { sample: 5000n, code: 5 },
      ]),
    });
  assert.equal(result.complete, true);
  assert.equal(result.cleanup, "complete");
  assert.equal(Object.isFrozen(result), true);
  assert.equal(BigInt((await stat(path)).size), result.bytesWritten);
  assert.deepEqual(await readdir(dir), ["written.atr"]);
  const parsed = await all(readWfdbAnnotations(await readFile(path)));
  assert.deepEqual(
    parsed.filter((e) => e.kind === "annotation").map((e) => e.sample),
    [0n, 5000n],
  );
});
test("completed structured exports are accepted by the native annotation file worker", async () => {
  const dir = await temp(),
    r = record(),
    headerPath = join(dir, "record.hea"),
    signalFiles = {};
  await writeFile(headerPath, r.header);
  for (const [name, b] of Object.entries(r.files)) {
    signalFiles[name] = join(dir, name);
    await writeFile(signalFiles[name], b);
  }
  const path = join(dir, "record.atr");
  await writeWfdbAnnotationsFile({
    path,
    chunks: encodeWfdbAnnotations([
      { sample: 1n, code: 5, num: -1, channel: 2 },
    ]),
  });
  const c = await openWfdbFiles({
    headerPath,
    signalFiles,
    annotations: { atr: path },
  });
  try {
    const a = await c.readAnnotations({ annotator: "atr" });
    assert.equal(a.raw[0].sample, 1n);
    assert.equal(a.raw[0].num, -1);
    assert.equal(a.raw[0].channel, 2);
  } finally {
    await c.close();
  }
});
test(
  "independent WFDB4.3.1 reads rewritten metadata,custom labels,long clocks and native fields",
  { skip: !reference || !python },
  async () => {
    const dir = await temp(),
      path = join(dir, "canonical.atr"),
      original = await readFile(join(reference, "notes.atr"));
    async function* source() {
      for await (const a of readWfdbAnnotations(original))
        if (a.kind === "annotation") yield a;
    }
    await writeWfdbAnnotationsFile({
      path,
      chunks: encodeWfdbAnnotations(source(), { chunkBytes: 17 }),
    });
    const code =
      "import json,sys,wfdb; a=wfdb.rdann(sys.argv[1], 'atr', return_label_elements=['label_store']); print(json.dumps(dict(sample=[str(int(v)) for v in a.sample],codes=a.label_store.tolist(),subtype=a.subtype.tolist(),channel=a.chan.tolist(),num=a.num.tolist(),auxiliary=a.aux_note,fs=a.fs)))";
    const actual = JSON.parse(
        execFileSync(python, ["-I", "-c", code, join(dir, "canonical")], {
          encoding: "utf8",
          windowsHide: true,
          timeout: 20000,
        }),
      ),
      expected = JSON.parse(
        await readFile(join(reference, "expected.json"), "utf8"),
      ).annotations;
    assert.deepEqual(actual, expected);
  },
);
test("byte-exact export preserves original compact bytes and all AHA tail/padding bytes", async () => {
  for (const [format, bytes] of [
    ["wfdb", cat(annWord(1), annWord(0), new Uint8Array(31))],
    ["aha-distribution", cat(aha(), new Uint8Array(1008).fill(255))],
    ["aha-wfdb", cat(aha(), new Uint8Array(1008).fill(255))],
  ]) {
    const dir = await temp(),
      path = join(dir, "copied.ann");
    await writeWfdbAnnotationsFile({
      path,
      chunks: copyWfdbAnnotations(bytes, { format, chunkBytes: 17 }),
    });
    assert.deepEqual(new Uint8Array(await readFile(path)), bytes);
  }
});
test("AHA authored export retains selected clock and exact six-byte notes", async () => {
  const dir = await temp(),
    path = join(dir, "native.aha");
  await writeWfdbAnnotationsFile({
    path,
    chunks: encodeWfdbAhaAnnotations(
      [
        {
          format: "aha-wfdb",
          timeUnit: "sample-intervals",
          time: -1n,
          code: 85,
          nativeWfdbCode: 42,
          auxiliary: Uint8Array.of(1, 0, 255),
        },
      ],
      { format: "aha-wfdb" },
    ),
  });
  const [a] = await all(
    readWfdbAhaAnnotations(await readFile(path), { format: "aha-wfdb" }),
  );
  assert.equal(a.time, -1n);
  assert.equal(a.nativeWfdbCode, 42);
  assert.deepEqual([...a.auxiliary], [1, 0, 255, 0, 0, 0]);
});
test("existing destination is never replaced or source consumed", async () => {
  const dir = await temp(),
    path = join(dir, "keep.atr");
  await writeFile(path, "keep");
  let consumed = 0;
  function* source() {
    consumed++;
    yield Uint8Array.of(0, 0);
  }
  await assert.rejects(
    writeWfdbAnnotationsFile({ path, chunks: source() }),
    error("exists"),
  );
  assert.equal(consumed, 0);
  assert.equal(await readFile(path, "utf8"), "keep");
  assert.deepEqual(await readdir(dir), ["keep.atr"]);
});
test("destination created during encoding wins the race and remains untouched", async () => {
  const dir = await temp(),
    path = join(dir, "raced.atr");
  async function* source() {
    await writeFile(path, "other");
    yield Uint8Array.of(0, 0);
  }
  await assert.rejects(
    writeWfdbAnnotationsFile({ path, chunks: source() }),
    error("exists"),
  );
  assert.equal(await readFile(path, "utf8"), "other");
  assert.deepEqual(await readdir(dir), ["raced.atr"]);
});
test("incomplete encoder/source failure removes staging and never publishes a destination", async () => {
  for (const chunks of [
    copyWfdbAnnotations(annWord(1), { format: "wfdb" }),
    (async function* () {
      yield new Uint8Array(16);
      throw Error("private-failure");
    })(),
  ]) {
    const dir = await temp(),
      path = join(dir, "incomplete.atr");
    await assert.rejects(
      writeWfdbAnnotationsFile({ path, chunks }),
      (e) =>
        ["truncated", "io"].includes(e.code) && !e.message.includes("private"),
    );
    assert.deepEqual(await readdir(dir), []);
  }
});
test("abort fences a late uncooperative iterator and cleans its staged file", async () => {
  const dir = await temp(),
    path = join(dir, "aborted.atr"),
    a = new AbortController();
  let resolve,
    started,
    returned = 0;
  const began = new Promise((r) => (started = r)),
    chunks = {
      [Symbol.asyncIterator]() {
        return this;
      },
      next() {
        started();
        return new Promise((r) => (resolve = r));
      },
      return() {
        returned++;
        return { done: true };
      },
    };
  const p = writeWfdbAnnotationsFile({ path, chunks, signal: a.signal });
  await began;
  a.abort();
  await assert.rejects(p, error("aborted"));
  resolve({ value: Uint8Array.of(0, 0), done: false });
  await new Promise((r) => setImmediate(r));
  assert.equal(returned, 1);
  assert.deepEqual(await readdir(dir), []);
});
test("deadline bounds an idle producer and closes staging without waiting for its return", async () => {
  const dir = await temp(),
    path = join(dir, "timeout.atr"),
    chunks = {
      [Symbol.asyncIterator]() {
        return this;
      },
      next() {
        return new Promise(() => {});
      },
      return() {
        return new Promise(() => {});
      },
    };
  await assert.rejects(
    writeWfdbAnnotationsFile({ path, chunks, timeoutMs: 50 }),
    error("timeout"),
  );
  assert.deepEqual(await readdir(dir), []);
});
test("file/chunk budgets,shared input and malformed producer output fail without artifacts", async () => {
  for (const [chunks, options, code] of [
    [[new Uint8Array(17)], { maxChunkBytes: 16 }, "bounds"],
    [[new Uint8Array(17)], { maxFileBytes: 16 }, "bounds"],
    [[new Uint8Array(new SharedArrayBuffer(2))], {}, "input"],
    [[null], {}, "input"],
  ]) {
    const dir = await temp();
    await assert.rejects(
      writeWfdbAnnotationsFile({
        path: join(dir, "bad.atr"),
        chunks,
        ...options,
      }),
      error(code),
    );
    assert.deepEqual(await readdir(dir), []);
  }
  await assert.rejects(
    writeWfdbAnnotationsFile({ path: "relative.atr", chunks: [] }),
    error("input"),
  );
});
test("destination is absent until successful producer exhaustion", async () => {
  const dir = await temp(),
    path = join(dir, "later.atr");
  let continueSource, started;
  const gate = new Promise((r) => (continueSource = r)),
    began = new Promise((r) => (started = r));
  async function* source() {
    yield new Uint8Array(16);
    started();
    await gate;
    yield Uint8Array.of(0, 0);
  }
  const p = writeWfdbAnnotationsFile({ path, chunks: source() });
  await began;
  await assert.rejects(stat(path), (e) => e.code === "ENOENT");
  assert.equal((await readdir(dir)).length, 1);
  continueSource();
  const result = await p;
  assert.equal(result.bytesWritten, 18n);
  assert.deepEqual(await readdir(dir), ["later.atr"]);
});
test("chunk factories receive owned cancellation on deadlines and successful completion", async () => {
  const dir = await temp();
  let observed,
    started,
    aborted = 0;
  const began = new Promise((r) => (started = r));
  const p = writeWfdbAnnotationsFile({
    path: join(dir, "factory.atr"),
    timeoutMs: 50,
    chunks: (signal) => {
      observed = signal;
      return {
        [Symbol.asyncIterator]() {
          return this;
        },
        next() {
          started();
          return new Promise((_, reject) =>
            signal.addEventListener(
              "abort",
              () => {
                aborted++;
                reject(new WfdbError("aborted"));
              },
              { once: true },
            ),
          );
        },
        return() {
          return { done: true };
        },
      };
    },
  });
  await began;
  await assert.rejects(p, error("timeout"));
  assert.equal(observed.aborted, true);
  assert.equal(aborted, 1);
  assert.deepEqual(await readdir(dir), []);
  await writeWfdbAnnotationsFile({
    path: join(dir, "complete.atr"),
    chunks: (signal) => {
      observed = signal;
      return encodeWfdbAnnotations([], { signal });
    },
  });
  assert.equal(observed.aborted, true);
  assert.deepEqual(await readdir(dir), ["complete.atr"]);
});
