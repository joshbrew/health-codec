import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { encodeWeartCommand, decodeWeartMessage } from "../dist/local/weart.js";
const source = process.env.HEALTH_CODEC_WEART_REFERENCE_DIR;
if (!source)
  throw Error(
    "Set an explicit pinned Python SDK source directory. No SDK is downloaded.",
  );
const manifest = JSON.parse(
  await readFile(
    new URL("../src/integrations/weart/source.json", import.meta.url),
    "utf8",
  ),
);
for (const [p, h] of Object.entries(manifest.pythonReferenceHashes))
  assert.equal(
    createHash("sha256")
      .update(
        (await readFile(resolve(source, p), "utf8"))
          .replaceAll("\r\n", "\n")
          .trimEnd() + "\n",
      )
      .digest("hex"),
    h,
    p,
  );
const python = process.env.HEALTH_CODEC_PYTHON ?? "python",
  script = fileURLToPath(new URL("weart-sdk-reference.py", import.meta.url));
const actual = JSON.parse(
    execFileSync(python, [script, resolve(source)], {
      encoding: "utf8",
      windowsHide: true,
      timeout: 15000,
    }),
  ),
  decoder = new TextDecoder();
for (const vector of actual.commands) {
  const expected = decodeWeartMessage(vector.text).message,
    encoded = decoder.decode(encodeWeartCommand(vector.command));
  assert.ok(encoded.endsWith("~"));
  const ours = decodeWeartMessage(encoded.slice(0, -1)).message;
  assert.equal(ours.type, expected.type);
  assert.equal(ours.format, expected.format);
  if (ours.format === "json") assert.deepEqual(ours.native, expected.native);
  else assert.deepEqual(ours.data, expected.data);
}
for (const vector of actual.tracking) {
  const ours = decodeWeartMessage(vector.text).message;
  assert.equal(ours.data.RIGHT.thumb / 255, vector.rightThumb);
  assert.equal(ours.data.LEFT.index / 255, vector.leftIndex);
}
const result = {
  commandVectors: actual.commands.length,
  trackingVectors: actual.tracking.length,
  sdkVersion: actual.sdkVersion,
  vendorNetworkExecuted: false,
  physicalOutput: false,
};
if (process.env.HEALTH_CODEC_WEART_REFERENCE_EVIDENCE)
  await writeFile(
    process.env.HEALTH_CODEC_WEART_REFERENCE_EVIDENCE,
    JSON.stringify(result, null, 2) + "\n",
  );
console.log(JSON.stringify(result));
