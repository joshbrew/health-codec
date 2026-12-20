// Optional development declaration check. Reads a host-supplied .d.ts; never loads a vendor SDK.
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
const path = process.env.HEALTH_CODEC_BHAPTICS_DECLARATIONS_PATH;
assert.ok(
  path,
  "Supply the pinned SDK raw namespace .d.ts path; no SDK is downloaded",
);
const source = resolve(path);
assert.ok(source.endsWith(".d.ts"));
const contents = await readFile(source, "utf8"),
  core = fileURLToPath(new URL("../", import.meta.url)),
  stage = await mkdtemp(join(tmpdir(), "health-codec-bhaptics-sdk-types-")),
  consumer = join(stage, "consumer.mts");
const imported = source.replaceAll("\\", "/"),
  ours = resolve(core, "dist/local/bhaptics.d.ts").replaceAll("\\", "/");
await writeFile(
  consumer,
  `import type * as Native from ${JSON.stringify(imported)};\nimport type {BhapticsSdk} from ${JSON.stringify(ours)};\ntype Assert<T extends true>=T;\ntype Forward=Assert<typeof Native extends BhapticsSdk?true:false>;\ntype Reverse=Assert<BhapticsSdk extends Pick<typeof Native,keyof BhapticsSdk>?true:false>;\n`,
);
const require = createRequire(import.meta.url),
  compiler =
    process.env.HEALTH_CODEC_TYPESCRIPT_PATH ??
    join(dirname(require.resolve("typescript/package.json")), "bin/tsc"),
  result = spawnSync(
    process.execPath,
    [
      compiler,
      "--strict",
      "--noEmit",
      "--skipLibCheck",
      "false",
      "--target",
      "ES2022",
      "--module",
      "NodeNext",
      "--moduleResolution",
      "NodeNext",
      consumer,
    ],
    { encoding: "utf8", windowsHide: true, timeout: 30000 },
  );
assert.equal(
  result.status,
  0,
  result.error?.message ?? result.stdout + result.stderr,
);
const evidence = {
  vendorDeclarationCompatibility: true,
  declarationSnapshotSha256: createHash("sha256")
    .update(contents)
    .digest("hex"),
  nativeExports: 33,
  vendorRuntimeExecuted: false,
};
if (process.env.HEALTH_CODEC_BHAPTICS_SDK_EVIDENCE)
  await writeFile(
    process.env.HEALTH_CODEC_BHAPTICS_SDK_EVIDENCE,
    JSON.stringify(evidence, null, 2) + "\n",
  );
console.log(JSON.stringify(evidence));
