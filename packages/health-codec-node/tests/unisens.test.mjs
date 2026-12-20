import test from "node:test";
import assert from "node:assert/strict";
import { appendFile, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { openUnisensDirectory } from "../src/unisens.mjs";
import { makeUnisensFixture } from "./fixtures/unisens-fixture.mjs";
test("actual Node directory uses pinned read-only ranges and exact64-bit data", async () => {
  const f = await makeUnisensFixture();
  let r;
  try {
    r = await openUnisensDirectory({ path: f.path, rowsPerBlock: 1 });
    assert.equal(r.metadata().entries.length, 49);
    const it = r.blocks("values_int64_BIG.bin");
    assert.equal((await it.next()).value.channels[0].digital[0], -(1n << 63n));
    assert.equal((await it.next()).value.sampleStamps[0], 9007199254740993n);
    await it.return();
    assert.deepEqual(
      await r.readRaw("extra.log", 0, 10),
      Uint8Array.from(f.ref.files["extra.log"]),
    );
  } finally {
    await r?.close();
    await f.close();
  }
});
test("filesystem mutation fails before another block is delivered", async () => {
  const f = await makeUnisensFixture();
  let r;
  try {
    r = await openUnisensDirectory({ path: f.path, rowsPerBlock: 1 });
    const it = r.blocks("signal_int16_LITTLE.bin");
    await it.next();
    await appendFile(join(f.path, "signal_int16_LITTLE.bin"), Uint8Array.of(0));
    await assert.rejects(it.next(), (e) => e.code === "format");
    assert(r.closed);
  } finally {
    await r?.close();
    await f.close();
  }
});
test("unselected files are not opened and the explicit handle limit is enforced", async () => {
  const f = await makeUnisensFixture();
  let r;
  try {
    r = await openUnisensDirectory({ path: f.path, maxOpenFiles: 2 });
    const it = r.blocks("signal_int8_LITTLE.bin");
    await it.next();
    await it.return();
    await assert.rejects(
      r.readRaw("extra.log", 0, 1),
      (e) => e.code === "capacity",
    );
  } finally {
    await r?.close();
    await f.close();
  }
});
test("manifest path escapes and missing files cannot select arbitrary filesystem resources", async () => {
  const f = await makeUnisensFixture();
  try {
    await writeFile(
      join(f.path, "unisens.xml"),
      f.ref.header.replace("signal_int8_LITTLE.bin", "../outside.bin"),
    );
    await assert.rejects(
      openUnisensDirectory({ path: f.path }),
      (e) => e.code === "input",
    );
    await writeFile(join(f.path, "unisens.xml"), f.ref.header);
    const r = await openUnisensDirectory({ path: f.path });
    try {
      await assert.rejects(
        r.readRaw("../outside.bin", 0, 1),
        (e) => e.code === "input",
      );
    } finally {
      await r.close();
    }
  } finally {
    await f.close();
  }
});
