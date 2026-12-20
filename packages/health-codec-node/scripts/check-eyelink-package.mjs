/** Focused real offline tarball install:no workspace links,optional backends or package scripts. */
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, copyFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { pythonPath } from "../tests/plux-test-runtime.mjs";
const workspace = fileURLToPath(new URL("../../../", import.meta.url));
const stage = await mkdtemp(join(tmpdir(), "health-codec-eyelink-package-")),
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
  assert.ok(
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
    name: "isolated-eyelink-proof",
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
const installed = (await readdir(join(consumer, "node_modules")))
  .filter((n) => !n.startsWith("."))
  .sort();
assert.deepEqual(installed, ["health-codec", "health-codec-node"]);
for (const [from, to] of [
  ["eyelink-package-proof.mjs", "proof.mjs"],
  ["eyelink_fixture.py", "eyelink_fixture.py"],
  ["eyelink_display_fixture.py", "eyelink_display_fixture.py"],
])
  await copyFile(
    new URL("../tests/" + from, import.meta.url),
    join(consumer, to),
  );
const proof = JSON.parse(
  run([join(consumer, "proof.mjs"), pythonPath], consumer),
);
console.log(
  JSON.stringify(
    {
      offlineTarballInstall: "passed",
      installedPackages: installed,
      optionalBackendsInstalled: false,
      workspaceLinks: false,
      proof,
    },
    null,
    2,
  ),
);
