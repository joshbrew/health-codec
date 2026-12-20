/** Runs against an offline installed archive, without optional native backends. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  readMovesenseLog,
  decodeMovesenseHeatshrink,
} from "health-codec/local/movesense";
import { encodeHealthWire, decodeHealthWire } from "health-codec/rpc/wire";
const fixture = JSON.parse(
  await readFile(new URL("./movesense-logs.json", import.meta.url), "utf8"),
);
for (const f of fixture.files) {
  const records = [
    ...readMovesenseLog(
      Buffer.from(f.inputHex, "hex"),
      f.descriptorsHex
        ? { descriptors: Buffer.from(f.descriptorsHex, "hex") }
        : {},
    ),
  ].filter((e) => e.kind === "data");
  assert.equal(records.length, 3);
  assert.deepEqual(
    records.map((e) =>
      e.data.fields
        .filter(
          (f) =>
            f.kind === "value" && !f.descriptor.path?.startsWith("+Samples"),
        )
        .map((f) => (typeof f.value === "bigint" ? Number(f.value) : f.value)),
    ),
    f.expectedValues,
  );
  const copy = decodeHealthWire(encodeHealthWire(records));
  assert.deepEqual(copy, records);
}
for (const f of fixture.compression) {
  const expected = Buffer.from(f.outputHex, "hex");
  assert.deepEqual(
    decodeMovesenseHeatshrink(Buffer.from(f.inputHex, "hex"), {
      windowBits: f.windowBits,
      lookaheadBits: f.lookaheadBits,
      maxOutputBytes: expected.length,
      expectedOutputBytes: expected.length,
    }),
    Uint8Array.from(expected),
  );
}
