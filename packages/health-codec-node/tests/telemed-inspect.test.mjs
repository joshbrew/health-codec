import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import {
  inspectTelemedWrapper as inspect,
  TelemedInspectionError,
} from "../src/telemed-inspect.mjs";
import contract from "../src/integrations/telemed/wrapper-contract.json" with { type: "json" };
import { telemedPeFixture as fixture } from "./telemed-pe-fixture.mjs";
async function file(t, bytes) {
  const dir = await mkdtemp(join(tmpdir(), "health-codec-telemed-inspect-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const path = join(dir, "synthetic.dll");
  await writeFile(path, bytes);
  return path;
}
test("source export set and exact file hash are inspected without native access", async (t) => {
  const bytes = fixture(contract.expectedExports),
    libraryPath = await file(t, bytes),
    sha256 = createHash("sha256").update(bytes).digest("hex"),
    r = await inspect({ libraryPath, expectedSha256: sha256.toUpperCase() });
  assert.equal(r.expectedSha256Matched, true);
  assert.equal(r.sha256, sha256);
  assert.equal(r.fileBytes, bytes.length);
  assert.deepEqual(r.exportNames, contract.expectedExports);
  assert.deepEqual(r.missingExports, []);
  assert.deepEqual(r.matchedSnapshots, []);
  assert.equal(r.expectedExportsPresent, true);
  assert.equal(r.libraryLoaded, false);
  assert.equal(r.nativeDeviceAccess, false);
  assert.equal(r.runtimeCompatibilityVerified, false);
  assert.equal(r.sourcePackageVersion, "1.0.1");
  assert.equal(r.blockers.length, 6);
  assert.ok(Object.isFrozen(r));
  assert.ok(Object.isFrozen(r.exportNames));
});
test("PE32/x64/ARM64 report architecture instead of claiming process compatibility", async (t) => {
  for (const architecture of ["ia32", "x64", "arm64"]) {
    const r = await inspect({
      libraryPath: await file(t, fixture(["return_RF_data"], { architecture })),
    });
    assert.equal(r.architecture, architecture);
    assert.equal(r.peFormat, architecture === "ia32" ? "PE32" : "PE32+");
    assert.equal(r.architectureMatchesProcess, architecture === process.arch);
    assert.equal(r.platformMatches, process.platform === "win32");
    assert.equal(r.nativeDeviceAccess, false);
  }
});
test("missing/extra/forwarded exports are explicit and cannot pass expected function presence", async (t) => {
  const r = await inspect({
    libraryPath: await file(
      t,
      fixture(["return_RF_data", "unknown_extra"], { forwarded: true }),
    ),
  });
  assert.equal(r.expectedExportsPresent, false);
  assert.ok(r.missingExports.includes("return_RF_data"));
  assert.deepEqual(r.unexpectedExports, ["unknown_extra"]);
  assert.deepEqual(r.forwardedExports, [
    { name: "return_RF_data", target: "OTHER.forwarded" },
  ]);
});
test("zero-address exports are missing and ordinal-only functions are counted", async (t) => {
  const zero = fixture(["return_RF_data"]);
  new DataView(zero.buffer).setUint32(0x240, 0, true);
  const a = await inspect({ libraryPath: await file(t, zero) });
  assert.deepEqual(a.exportNames, []);
  assert.ok(a.missingExports.includes("return_RF_data"));
  const ordinal = fixture(["return_RF_data"]);
  new DataView(ordinal.buffer).setUint32(0x218, 0, true);
  const b = await inspect({ libraryPath: await file(t, ordinal) });
  assert.equal(b.unnamedExports, 1);
  assert.deepEqual(b.exportNames, []);
});
test("integrity and capacity checks reject before accepting metadata", async (t) => {
  const libraryPath = await file(t, fixture());
  await assert.rejects(
    inspect({ libraryPath, expectedSha256: "0".repeat(64) }),
    { code: "integrity" },
  );
  await assert.rejects(inspect({ libraryPath, maxFileBytes: 128 }), {
    code: "capacity",
  });
  await assert.rejects(
    inspect({ libraryPath, maxFileBytes: 64 * 1024 ** 2 + 1 }),
    { code: "input" },
  );
});
test("malformed DOS/PE/optional headers,non-DLLs and virtual-only sections reject", async (t) => {
  for (const [at, width, value] of [
    [0, 2, 0],
    [0x3c, 4, 0xffffffff],
    [0x80, 4, 0],
    [0x96, 2, 0],
    [0x98, 2, 0],
    [0x86, 2, 97],
    [0x98 + 60, 4, 1],
    [0x188 + 16, 4, 0],
  ]) {
    const b = fixture(),
      d = new DataView(b.buffer);
    width === 2 ? d.setUint16(at, value, true) : d.setUint32(at, value, true);
    await assert.rejects(inspect({ libraryPath: await file(t, b) }), {
      code: "format",
    });
  }
  for (const length of [0, 1, 63, 128, 512])
    await assert.rejects(
      inspect({ libraryPath: await file(t, fixture().slice(0, length)) }),
      { code: "format" },
    );
});
test("bad export RVAs,ordinals,unterminated/duplicate names and table counts are bounded", async (t) => {
  for (const [at, width, value, code] of [
    [0x220, 4, 0xfffffff0, "format"],
    [0x600, 2, 2, "format"],
    [0x214, 4, 4097, "capacity"],
    [0x218, 4, 4097, "capacity"],
    [0x400, 4, 0x3fff, "format"],
  ]) {
    const b = fixture(),
      d = new DataView(b.buffer);
    width === 2 ? d.setUint16(at, value, true) : d.setUint32(at, value, true);
    await assert.rejects(inspect({ libraryPath: await file(t, b) }), { code });
  }
  const duplicate = fixture(["return_RF_data", "return_RF_data"]);
  await assert.rejects(inspect({ libraryPath: await file(t, duplicate) }), {
    code: "format",
  });
  const unterminated = fixture();
  unterminated.fill(65, 0x800, 0x900);
  await assert.rejects(inspect({ libraryPath: await file(t, unterminated) }), {
    code: "format",
  });
});
test("strict host options do not evaluate getters and errors do not disclose paths", async (t) => {
  let evaluated = 0;
  await assert.rejects(
    inspect({
      get libraryPath() {
        evaluated++;
        return "bad";
      },
    }),
    { code: "input" },
  );
  assert.equal(evaluated, 0);
  for (const input of [
    { libraryPath: "relative.dll" },
    { libraryPath: "https://invalid.test/a.dll" },
    { libraryPath: await file(t, fixture()), load: true },
    { libraryPath: undefined },
    { libraryPath: "", signal: {} },
  ])
    await assert.rejects(inspect(input), { code: "input" });
  const missing = join(tmpdir(), "not-a-telemed-file-unique.dll");
  await assert.rejects(
    inspect({ libraryPath: missing }),
    (e) =>
      e instanceof TelemedInspectionError &&
      e.code === "io" &&
      !e.message.includes(missing) &&
      !e.cause,
  );
});
test("already-canceled inspection performs no file read or native workflow", async () => {
  const c = new AbortController();
  c.abort();
  await assert.rejects(
    inspect({ libraryPath: join(tmpdir(), "absent.dll"), signal: c.signal }),
    { code: "aborted" },
  );
});
