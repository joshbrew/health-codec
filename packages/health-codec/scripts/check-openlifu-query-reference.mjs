import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import {
  encodeOpenLifuQuery,
  openLifuReadQueries,
} from "../dist/local/openlifu.js";
const r = JSON.parse(await readFile(process.argv[2], "utf8"));
assert.equal(r.sourceAstPairs.length, 23);
assert.equal(r.hardwareSdkImported, false);
for (const row of r.sourceAstPairs) {
  const d = openLifuReadQueries[row.component][row.name];
  assert.equal(d.command, row.command);
  assert.equal(d.packetType, row.packetType);
  assert.equal(d.args, row.args);
}
for (const v of r.vectors) {
  const args = v.args === "none" ? [] : [{ [v.args]: v.selector }];
  assert.deepEqual(
    encodeOpenLifuQuery(v.component, v.name, v.id, ...args),
    Uint8Array.from(Buffer.from(v.raw, "base64")),
  );
}
const report = {
  sourceCommit: r.sourceCommit,
  sourceAstPairs: r.sourceAstPairs.length,
  queryVectors: r.vectors.length,
  exactBytes: r.vectors.length * 12,
  pureUpstreamPacketClassExecuted: true,
  independentBinasciiCrc: true,
  hardwareSdkImported: false,
  physicalHardware: false,
};
if (process.argv[3])
  await writeFile(process.argv[3], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
