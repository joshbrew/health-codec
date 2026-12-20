import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { encodeHealthWire, decodeHealthWire } from "health-codec/rpc/wire";
import { pythonPath } from "./plux-test-runtime.mjs";
const script =
  "import sys;sys.path.insert(0,sys.argv[1]);from health_wire import read,write;write(sys.stdout.buffer,read(sys.stdin.buffer,65536),65536)";
function run(payload) {
  const head = Buffer.alloc(4);
  head.writeUInt32LE(payload.length);
  return spawnSync(
    pythonPath,
    [
      "-B",
      "-c",
      script,
      fileURLToPath(new URL("../src/transports/process/python/", import.meta.url)),
    ],
    { input: Buffer.concat([head, payload]), timeout: 5000, windowsHide: true },
  );
}
test("canonical Python boundary receives signed zero/exceptional numbers,int64 and bytes without inventing another format", () => {
  const input = {
    zero: -0,
    nan: NaN,
    positive: Infinity,
    negative: -Infinity,
    wide: 9223372036854775809n,
    small: 7n,
    bigintZero: 0n,
    negativeSmall: -7n,
    bytes: Uint8Array.of(0, 255),
  };
  const result = run(encodeHealthWire(input));
  assert.equal(result.status, 0, result.stderr?.toString());
  assert.equal(result.stdout.readUInt32LE(), result.stdout.length - 4);
  const output = decodeHealthWire(result.stdout.subarray(4));
  assert.equal(Object.getPrototypeOf(output), null);
  assert.deepEqual({ ...output }, input);
});
test("Python exceptional-number atoms reject unknown tokens and extra fields", () => {
  for (const atom of [
    { s: "number", v: "unknown" },
    { s: "number", v: [] },
    { s: "number", v: "-0", extra: true },
  ]) {
    const wire = Buffer.from(
      JSON.stringify({ version: 1, root: atom, nodes: [] }),
    );
    assert.notEqual(run(wire).status, 0);
  }
});
