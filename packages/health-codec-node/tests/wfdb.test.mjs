import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openWfdbFiles, wfdbDevice } from "../src/wfdb.mjs";
import {
  openWfdb,
  readWfdbAnnotations,
  WfdbError,
} from "health-codec/files/wfdb";
import { createHealthApi } from "health-codec/api";
import { startHealthDemoWorker } from "../src/server.mjs";
import { connectHealthServer } from "health-codec/api/remote";
import {
  record,
  text,
  cat,
  annWord,
  aux,
} from "../../health-codec/tests/fixtures/wfdb.mjs";
const error = (code) => (e) => e instanceof WfdbError && e.code === code,
  reference = process.env.HEALTH_CODEC_TEST_WFDB_REFERENCE;
async function fixture(r = record()) {
  const dir = await mkdtemp(join(tmpdir(), "health-codec-wfdb-")),
    headerPath = join(dir, "record.hea");
  await writeFile(headerPath, r.header);
  const signalFiles = {};
  for (const [name, bytes] of Object.entries(r.files ?? {})) {
    const path = join(dir, name);
    await writeFile(path, bytes);
    signalFiles[name] = path;
  }
  return { dir, input: { headerPath, signalFiles } };
}
test("owned file worker retains exact native counts,raw bytes and shared manifest metadata across range reads", async (t) => {
  const { input } = await fixture(),
    c = await openWfdbFiles(input);
  t.after(() => c.close());
  const a = await c.readSignals({ startFrame: 1n, frameCount: 2 }),
    p = a.parts[0];
  assert.deepEqual([...p.channels[0].digital], [2, 3]);
  assert.strictEqual(p.header, c.manifest.header);
  assert.strictEqual(p.channels[0].signal, c.manifest.header.signals[0]);
  assert.ok(Object.isFrozen(c.manifest.header.signals));
  assert.ok(c.manifest.header.raw.length > 0);
  await c.readSignals({ frameCount: 1 });
  assert.ok(c.manifest.header.raw.length > 0);
  assert.ok((await c.verifyChecksums()).every((v) => v.status === "match"));
});
test("header references never discover an existing sibling automatically", async () => {
  const { input } = await fixture();
  await assert.rejects(
    openWfdbFiles({ headerPath: input.headerPath }),
    error("missing"),
  );
  await assert.rejects(
    openWfdbFiles({ headerPath: "relative.hea" }),
    error("input"),
  );
});
test("one pending native operation and per-read abort terminate the owned worker", async () => {
  const { input } = await fixture(),
    c = await openWfdbFiles(input),
    a = new AbortController(),
    p = c.readSignals({ frameCount: 1, signal: a.signal });
  await assert.rejects(c.verifyChecksums(), error("busy"));
  a.abort();
  await assert.rejects(p, error("aborted"));
  await c.close();
  assert.equal(c.closed, true);
});
test("initialization deadline terminates worker without backend/retry", async () => {
  const { input } = await fixture();
  await assert.rejects(
    openWfdbFiles({ ...input, timeoutMs: 1 }),
    error("timeout"),
  );
});
test("bounded annotation batches keep metadata notes,end marker and all native events", async (t) => {
  const { dir, input } = await fixture(),
    path = join(dir, "record.atr"),
    bytes = cat(
      annWord(22),
      aux("## time resolution: 500"),
      annWord(1, 3),
      annWord(5, 5),
      annWord(0),
    );
  await writeFile(path, bytes);
  const c = await openWfdbFiles({
    ...input,
    annotations: { atr: path },
    maxReadBytes: 2200,
  });
  t.after(() => c.close());
  let all = [],
    done = false;
  while (!done) {
    const r = await c.readAnnotations({ annotator: "atr", limit: 4096 });
    all.push(...r.raw);
    done = r.done;
  }
  assert.equal(all.length, 4);
  assert.equal(all[0].code, 22);
  assert.equal(all[0].declaredTimeResolutionHz, 500);
  assert.equal(all[1].sample, 3n);
  assert.equal(all[3].complete, true);
  assert.deepEqual(c.manifest.annotators, ["atr"]);
});
test("16-handle LRU covers larger explicit groups without inferred paths or detached metadata", async (t) => {
  const lines = ["many 20 100 2"],
    files = {};
  for (let i = 0; i < 20; i++) {
    const name = "s" + i + ".dat";
    lines.push(`${name} 16 200 16 0 ${i} ${i * 2 + 1} 0 Signal ${i}`);
    files[name] = new Uint8Array(new Int16Array([i, i + 1]).buffer);
  }
  const { input } = await fixture({
      header: text(lines.join("\n") + "\n"),
      files,
    }),
    c = await openWfdbFiles(input);
  t.after(() => c.close());
  for (let k = 0; k < 2; k++) {
    const out = await c.readSignals({ frameCount: 2 });
    assert.equal(out.parts[0].channels.length, 20);
    assert.equal(out.parts[0].channels[19].digital[1], 20);
  }
});
test("common file definition preserves concrete native annotation/checksum methods", async () => {
  const { input } = await fixture(),
    api = createHealthApi({ file: wfdbDevice({ batchFrames: 2 }) }),
    file = await api.start("file", input),
    r = await file.getEvents({ frameCount: 2 });
  assert.equal(r.status, "ok");
  assert.equal(r.data.events.parts[0].channels[0].digital[1], 2);
  assert.equal(typeof file.api.connection().readAnnotations, "function");
  await api.close();
});
test(
  "WFDB native worker → worker HTTP → browser-compatible events preserves bigints,counts and metadata",
  { timeout: 15000 },
  async (t) => {
    const { input } = await fixture(),
      moduleUrl = new URL("./wfdb-server-fixture.mjs", import.meta.url);
    moduleUrl.searchParams.set("input", JSON.stringify(input));
    const host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "synthetic-owner",
      deviceIds: ["file"],
      allowedOrigins: [],
      sockets: false,
    });
    let client;
    t.after(async () => {
      try {
        await client?.close();
      } finally {
        await host.close();
      }
    });
    client = await connectHealthServer(host.url, { token: host.token });
    const file = await client.start("file"),
      r = await file.getEvents({ startFrame: 1n, frameCount: 2 });
    assert.equal(r.status, "ok");
    assert.equal(r.data.events.startFrame, 1n);
    assert.ok(r.data.events.parts[0].channels[0].digital instanceof Int32Array);
    assert.deepEqual([...r.data.events.parts[0].channels[0].digital], [2, 3]);
    assert.ok(r.data.events.parts[0].header.raw instanceof Uint8Array);
  },
);
test(
  "official WFDB4.3.1-generated/read synthetic records agree for all10 stored formats",
  { skip: !reference, timeout: 20000 },
  async () => {
    const expected = JSON.parse(
      await readFile(join(reference, "expected.json"), "utf8"),
    );
    assert.equal(expected.version, "4.3.1");
    for (const e of expected.records) {
      const header = await readFile(join(reference, e.name + ".hea")),
        bytes = await readFile(join(reference, e.name + ".dat")),
        core = await openWfdb({ header, files: { [e.name + ".dat"]: bytes } }),
        native = await openWfdbFiles({
          headerPath: join(reference, e.name + ".hea"),
          signalFiles: { [e.name + ".dat"]: join(reference, e.name + ".dat") },
        });
      try {
        for (const c of [core, native]) {
          const p = (await c.readSignals({ frameCount: e.digital.length }))
            .parts[0];
          assert.deepEqual(
            [...p.channels[0].digital],
            e.digital.map((v) => v[0]),
            e.format,
          );
          assert.deepEqual(
            [...p.channels[1].digital],
            e.digital.map((v) => v[1]),
            e.format,
          );
          assert.ok(
            (await c.verifyChecksums()).every((v) => v.status === "match"),
          );
        }
      } finally {
        await core.close();
        await native.close();
      }
    }
  },
);
test(
  "official annotation writer metadata,custom codes,long SKIPs and current/subsequent fields agree",
  { skip: !reference, timeout: 10000 },
  async () => {
    const expected = JSON.parse(
        await readFile(join(reference, "expected.json"), "utf8"),
      ),
      bytes = await readFile(join(reference, "notes.atr")),
      all = await Array.fromAsync(readWfdbAnnotations(bytes)),
      actual = all.filter(
        (e) =>
          (e.kind === "annotation" && [1, 5, 28, 42].includes(e.code)) ||
          (e.kind === "annotation" &&
            e.code === 22 &&
            e.auxiliary.some((a) => a.latin1 === "Synthetic note")),
      );
    assert.equal(all.at(-1).complete, true);
    assert.ok(all.some((e) => e.declaredTimeResolutionHz === 250));
    assert.deepEqual(
      actual.map((e) => e.sample.toString()),
      expected.annotations.sample,
    );
    assert.deepEqual(
      actual.map((e) => e.code),
      expected.annotations.codes,
    );
    assert.deepEqual(
      actual.map((e) => e.subtype),
      expected.annotations.subtype,
    );
    assert.deepEqual(
      actual.map((e) => e.channel),
      expected.annotations.channel,
    );
    assert.deepEqual(
      actual.map((e) => e.num),
      expected.annotations.num,
    );
    assert.deepEqual(
      actual.map((e) => e.auxiliary.at(-1)?.latin1 ?? ""),
      expected.annotations.auxiliary,
    );
  },
);
test("a failed annotation cursor cannot later claim EOF;waveform access remains separate", async (t) => {
  const { input, dir } = await fixture(),
    path = join(dir, "broken.atr");
  await writeFile(path, annWord(1, 2));
  const c = await openWfdbFiles({ ...input, annotations: { atr: path } });
  t.after(() => c.close());
  await assert.rejects(
    c.readAnnotations({ annotator: "atr" }),
    error("truncated"),
  );
  await assert.rejects(
    c.readAnnotations({ annotator: "atr" }),
    error("truncated"),
  );
  assert.equal(
    (await c.readSignals({ frameCount: 1 })).parts[0].channels[0].digital[0],
    1,
  );
});
test("native multi-segment ranges reattach the correct per-segment metadata", async (t) => {
  const a = await fixture(record({ name: "a" })),
    b = await fixture(record({ name: "b", format: 212 })),
    root = await fixture({
      header: text("root/2 2 250 8\na 4\nb 4\n"),
      files: {},
    }),
    c = await openWfdbFiles({
      ...root.input,
      segments: { a: a.input, b: b.input },
    });
  t.after(() => c.close());
  const block = await c.readSignals({ startFrame: 3n, frameCount: 2 });
  assert.equal(block.parts[0].header.recordName, "a");
  assert.equal(block.parts[1].header.recordName, "b");
  assert.strictEqual(
    block.parts[1].channels[0].signal,
    c.manifest.segments[1].header.signals[0],
  );
});
