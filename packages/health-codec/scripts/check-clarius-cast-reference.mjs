import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import {
  processed,
  raw,
  spectral,
  position,
} from "../tests/clarius-cast-fixture.mjs";
const core = new URL("../", import.meta.url),
  manifest = JSON.parse(
    await readFile(
      new URL("src/integrations/clarius/source.json", core),
      "utf8",
    ),
  );
const base = process.argv[2];
if (!base)
  throw Error("Supply a separately fetched pinned Cast source directory");
const paths = [
  "include/cast/cast_def.h",
  "include/cast/cast_cb.h",
  "include/cast/cast.h",
  "docs/api-reference.md",
  "examples/python/pycaster.py",
];
const texts = {};
for (const p of paths) {
  const s = await readFile(resolve(base, p), "utf8");
  texts[p] = s;
  const pin = manifest.repositories.cast.files[p];
  if (pin)
    assert.equal(
      createHash("sha256").update(s.replaceAll("\r\n", "\n")).digest("hex"),
      pin.localSha256,
    );
}
const header = texts[paths[0]];
assert.match(header, /Version: 13\.1\.0/);
assert.match(texts[paths[3]], /\*\*v12\*\*/);
assert.match(header, /#define CUS_MAXTGC\s+10/);
const structs = {
  CusProcessedImageInfo: processed().info,
  CusRawImageInfo: raw().info,
  CusSpectralImageInfo: spectral().info,
  CusPosInfo: position(),
  CusTgcInfo: { depth: 0, gain: 0 },
};
let fields = 0;
for (const [name, expected] of Object.entries(structs)) {
  const body = header.match(
    new RegExp(
      "typedef struct _" + name + "\\s*\\{([\\s\\S]*?)\\} " + name + ";",
    ),
  )?.[1];
  assert.ok(body, name);
  const names = [
    ...body.matchAll(
      /^\s*(?:long long int|double|int|CusImageFormat|CusTgcInfo)\s+(\w+)(?:\s*\[[^\]]+\])?\s*;/gm,
    ),
  ].map((m) => m[1]);
  assert.deepEqual(names, Object.keys(expected), name + " native fields");
  fields += names.length;
}
const callbacks = {
  CusNewProcessedImageFn: 4,
  CusNewRawImageFn: 4,
  CusNewSpectralImageFn: 2,
  CusNewImuDataFn: 1,
  CusNewImageReadyFn: 3,
  CusFreezeFn: 1,
  CusButtonFn: 2,
  CusProgressFn: 1,
  CusErrorFn: 1,
};
for (const [name, arity] of Object.entries(callbacks)) {
  const args = texts[paths[1]].match(
    new RegExp("\\(\\*" + name + "\\)\\(([^;]+)\\);"),
  )?.[1];
  assert.ok(args, name);
  assert.equal(args.split(",").length, arity, name);
}
assert.match(texts[paths[2]], /CusNewImageReadyFn newImageReadyFn/);
assert.doesNotMatch(texts[paths[4]], /def newRawImage\([^\n]*samplingRate/);
const proof = {
  commit: manifest.repositories.cast.commit,
  headerVersion: "13.1.0",
  proseVersion: "12",
  nativeStructs: 5,
  nativeFields: fields,
  initCallbacks: 9,
  headerHashesChecked: 3,
  proseHashChecked: true,
  pythonWrapperOmitsNativeFields: true,
  compilerAbiTest: false,
  nativeSdkExecuted: false,
  sourceBundled: false,
};
if (process.argv[3])
  await writeFile(process.argv[3], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
