import test from "node:test";
import assert from "node:assert/strict";
import {
  createViatom,
  encodeViatomFileName,
  decodeViatomFileList,
  ViatomError,
  openViatomRecording,
} from "../dist/local/viatom.js";
import { recording, fixture } from "./fixtures/viatom.mjs";
import { fileFixture, nativeName } from "./fixtures/viatom-files.mjs";
const code = (c) => (e) => e instanceof ViatomError && e.code === c;
test("exact native filename encodings never truncate,insert extensions or allow filesystem paths", () => {
  assert.deepEqual(
    [...encodeViatomFileName("oxy", "abc.vld")],
    [97, 98, 99, 46, 118, 108, 100, 0],
  );
  const b = encodeViatomFileName("oxy2", nativeName);
  assert.equal(b.length, 20);
  assert.equal(new TextDecoder().decode(b.slice(0, 14)), nativeName);
  assert.deepEqual([...b.slice(14)], [0, 0, 0, 0, 0, 0]);
  for (const family of ["oxy", "oxy2"])
    for (const name of [
      "",
      "..",
      "a/b",
      "a\\b",
      "a\0b",
      "a b",
      "é",
      "a".repeat(65),
    ])
      assert.throws(() => encodeViatomFileName(family, name), code("input"));
  assert.throws(
    () => encodeViatomFileName("oxy2", "a".repeat(17)),
    code("input"),
  );
});
test("file lists retain order,duplicates,exact names,unknown sizes and OxyII original slots", () => {
  const a = decodeViatomFileList("oxy", " [abc.vld, abc.vld] ");
  assert.deepEqual(
    a.map((x) => x.name),
    ["abc.vld", "abc.vld"],
  );
  assert.equal(a[1].index, 1);
  assert.equal(a[0].size, null);
  assert.deepEqual(decodeViatomFileList("oxy", "[]"), []);
  const b = new Uint8Array(33);
  b[0] = 2;
  b.set(new TextEncoder().encode(nativeName), 1);
  b.set(new TextEncoder().encode("1234567890123456"), 17);
  const list = decodeViatomFileList("oxy2", b);
  assert.equal(list[1].name.length, 16);
  assert.equal(list[0].rawName.length, 16);
  b.fill(0);
  assert.equal(list[0].rawName[0], 50);
});
test("malformed/truncated lists reject instead of silently dropping names or padding", () => {
  for (const v of ["[a", "a]", "a,,b", "[a,b]]", "[../x]"])
    assert.throws(() => decodeViatomFileList("oxy", v));
  for (const b of [
    Uint8Array.of(),
    Uint8Array.of(1),
    Uint8Array.of(0, 0),
    Uint8Array.of(1, ...new Uint8Array(16)),
  ])
    assert.throws(() => decodeViatomFileList("oxy2", b));
  const b = new Uint8Array(17);
  b.set([1, 97, 0, 98]);
  assert.throws(() => decodeViatomFileList("oxy2", b), code("format"));
});
for (const family of ["oxy", "oxy2"])
  test(
    family +
      " complete owned transfer preserves unmodified bytes,source envelopes and native chunk addressing",
    async () => {
      const f = fileFixture(family),
        c = createViatom(f.options);
      await c.ready;
      const list = await c.listFiles();
      assert.equal(list.files[0].name, nativeName);
      assert.equal(list.raw.command, family === "oxy" ? undefined : 241);
      const chunks = [],
        r = await c.readFile(nativeName, {
          onChunk: (chunk) => {
            chunks.push(chunk);
          },
        });
      assert.deepEqual(r.bytes, recording(family));
      assert.equal(r.declaredBytes, r.bytes.length);
      assert.equal(r.start.payload.length, 7);
      assert.equal(r.end.payload.length, 0);
      assert.equal(r.chunks, chunks.length);
      assert.equal(chunks.at(-1).done, true);
      assert.equal(
        openViatomRecording(r.bytes, { family }).metadata().samples,
        2,
      );
      const wire = f.fileState.commands.filter(
        (x) => x.command === (family === "oxy" ? 4 : 243),
      );
      assert.equal(wire.length, r.chunks);
      wire.forEach((x, i) => {
        assert.equal(
          family === "oxy"
            ? x.sequence
            : new DataView(x.payload.buffer).getUint32(0, true),
          family === "oxy" ? i : i * 17,
        );
      });
      assert.equal(f.fileState.ends, 1);
      assert.equal((await c.read()).readings[0].spo2, 97);
      await c.readFile(nativeName);
      assert.equal(f.fileState.ends, 2);
      const close = await c.close();
      assert.equal(close.fileReadClosed, true);
      assert.equal(close.nativeAcquisitionStopped, false);
    },
  );
test("OxyII unprepared download/list gate leaves working live connection untouched", async () => {
  const f = fixture(),
    c = createViatom(f.options);
  await c.ready;
  const n = f.calls.length;
  await assert.rejects(c.listFiles(), code("access-required"));
  await assert.rejects(c.readFile(nativeName), code("access-required"));
  assert.equal(f.calls.length, n);
  assert.equal(c.closed, false);
  assert.equal((await c.read()).readings[0].spo2, 97);
  assert.equal((await c.close()).fileReadClosed, null);
});
test("chunk callback is awaited with no prefetch and its mutations cannot change downloaded bytes", async () => {
  const f = fileFixture("oxy"),
    c = createViatom(f.options);
  await c.ready;
  let release, entered;
  const waiting = new Promise((r) => (entered = r)),
    hold = new Promise((r) => (release = r));
  const download = c.readFile(nativeName, {
    onChunk: async (r) => {
      if (r.block === 0) {
        r.raw.payload.fill(0);
        entered();
        await hold;
      }
    },
  });
  await waiting;
  assert.equal(f.fileState.chunks, 1);
  await assert.rejects(c.read(), code("busy"));
  assert.equal(c.closed, false);
  release();
  const r = await download;
  assert.deepEqual(r.bytes, recording("oxy"));
  await c.close();
});
test("size and chunk caps,empty and oversized chunks all release owned read handles", async () => {
  for (const [setup, options, error] of [
    [{ declaredBytes: 0 }, {}, "format"],
    [{ declaredBytes: 9999 }, { maxBytes: 100 }, "capacity"],
    [{ zero: true }, {}, "format"],
    [{ overshoot: true }, {}, "format"],
    [{ chunkBytes: 1 }, { maxChunks: 1 }, "capacity"],
  ]) {
    const f = fileFixture("oxy", setup),
      c = createViatom(f.options);
    await c.ready;
    await assert.rejects(c.readFile(nativeName, options), code(error));
    assert.equal(f.fileState.ends, 1);
    const close = await c.close();
    assert.equal(close.fileReadClosed, true);
  }
});
test("a callback failure still closes the remote file before session cleanup", async () => {
  const f = fileFixture("oxy"),
    c = createViatom(f.options);
  await c.ready;
  await assert.rejects(
    c.readFile(nativeName, {
      onChunk: () => {
        throw Error("private message");
      },
    }),
    (e) => e.message === "Viatom transport",
  );
  assert.equal(f.fileState.ends, 1);
  assert.equal((await c.close()).fileReadClosed, true);
});
test("unacknowledged END withholds success and retains uncertain remote handle status", async () => {
  const f = fileFixture("oxy2", { endStatus: 224 }),
    c = createViatom(f.options);
  await c.ready;
  await assert.rejects(c.readFile(nativeName), code("device"));
  assert.equal((await c.close()).fileReadClosed, false);
});
test("abort and whole-transfer deadline release callers without claiming remote END acknowledgement", async () => {
  for (const mode of ["abort", "deadline"]) {
    const f = fileFixture("oxy", { holdChunk: true }),
      c = createViatom(f.options),
      signal = new AbortController();
    await c.ready;
    const p = c.readFile(nativeName, {
      signal: signal.signal,
      timeoutMs: mode === "deadline" ? 5 : 100,
    });
    if (mode === "abort") {
      await new Promise((r) => setTimeout(r, 1));
      signal.abort();
    }
    await assert.rejects(p, code(mode === "abort" ? "aborted" : "deadline"));
    const r = await c.close();
    assert.equal(r.fileReadClosed, false);
    assert.equal(f.fileState.ends, 0);
    assert.equal(f.state.closeCalls, 1);
  }
});
test("invalid or already-aborted requests never send an OPEN command", async () => {
  const f = fileFixture("oxy"),
    c = createViatom(f.options);
  await c.ready;
  const a = new AbortController();
  a.abort();
  await assert.rejects(
    c.readFile(nativeName, { signal: a.signal }),
    code("aborted"),
  );
  await assert.rejects(c.readFile(nativeName, { maxChunks: 0 }), code("input"));
  await assert.rejects(c.readFile("../a"), code("input"));
  assert.equal(f.fileState.opened, 0);
  assert.equal(c.closed, false);
  await c.close();
});
test("file cancellation while initial INFO is pending promptly releases setup without opening a file", async () => {
  const f = fileFixture("oxy", { hold: true }),
    c = createViatom({ ...f.options, timeoutMs: 1000 }),
    a = new AbortController();
  const p = c.readFile(nativeName, { signal: a.signal });
  await new Promise((r) => setTimeout(r, 1));
  a.abort();
  await assert.rejects(p, code("aborted"));
  await assert.rejects(c.ready, code("aborted"));
  assert.equal(f.fileState.opened, 0);
  assert.equal((await c.close()).fileReadClosed, null);
});
