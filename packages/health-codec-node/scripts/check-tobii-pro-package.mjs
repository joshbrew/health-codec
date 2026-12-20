/** Two real tarballs installed offline into a fresh consumer,without workspace links or optional backends. */
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, copyFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { pythonPath } from "../tests/plux-test-runtime.mjs";
const workspace = fileURLToPath(new URL("../../../", import.meta.url)),
  stage = await mkdtemp(join(tmpdir(), "health-codec-tobii-package-")),
  consumer = join(stage, "consumer");
await mkdir(consumer);
const npmCli =
  process.env.npm_execpath ??
  join(dirname(process.execPath), "node_modules/npm/bin/npm-cli.js");
function run(args, cwd) {
  const r = spawnSync(process.execPath, args, {
    cwd,
    encoding: "utf8",
    windowsHide: true,
    timeout: 120000,
    maxBuffer: 8388608,
    env: {
      ...process.env,
      NODE_PATH: "",
      npm_config_cache: join(stage, "cache"),
      npm_config_audit: "false",
      npm_config_fund: "false",
    },
  });
  assert.equal(r.status, 0, r.error?.message ?? r.stdout + "\n" + r.stderr);
  return r.stdout;
}
const tarballs = [];
for (const name of ["health-codec", "health-codec-node"]) {
  const [p] = JSON.parse(
    run(
      [
        npmCli,
        "pack",
        "--ignore-scripts",
        "--json",
        "--pack-destination",
        stage,
      ],
      resolve(workspace, "packages", name),
    ),
  );
  assert(
    !p.files.some((f) =>
      /\.(whl|pyd|dll|so|dylib|aar|apk|pyc)$|(^|\/)(node_modules|\.temp|__pycache__)\//.test(
        f.path,
      ),
    ),
  );
  tarballs.push(join(stage, p.filename));
}
await writeFile(
  join(consumer, "package.json"),
  JSON.stringify({
    name: "isolated-tobii-proof",
    private: true,
    type: "module",
  }),
);
run(
  [
    npmCli,
    "install",
    "--offline",
    "--ignore-scripts",
    "--omit=dev",
    "--omit=optional",
    "--no-audit",
    "--no-fund",
    "--package-lock=false",
    ...tarballs,
  ],
  consumer,
);
const packages = (await readdir(join(consumer, "node_modules")))
  .filter((n) => !n.startsWith("."))
  .sort();
assert.deepEqual(packages, ["health-codec", "health-codec-node"]);
await copyFile(
  new URL("../tests/tobii-pro-package-proof.mjs", import.meta.url),
  join(consumer, "proof.mjs"),
);
await copyFile(
  new URL("../tests/tobii_pro_fixture.py", import.meta.url),
  join(consumer, "tobii_pro_fixture.py"),
);
const proof = JSON.parse(
  run([join(consumer, "proof.mjs"), pythonPath], consumer),
);
console.log(
  JSON.stringify(
    {
      offlineTarballInstall: "passed",
      installedPackages: packages,
      optionalBackendsInstalled: false,
      workspaceLinks: false,
      proof,
    },
    null,
    2,
  ),
);
