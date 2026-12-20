/** Focused real offline tarball install:no workspace links,optional backends or package scripts. */
import assert from "node:assert/strict";
import {
  mkdtemp,
  mkdir,
  writeFile,
  copyFile,
  readdir,
  lstat,
  realpath,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
export async function runInstalledPackageProof(options) {
  return withPackageProofStage(options.name, (stage) => checkInstalledPackage(stage, options));
}

/** Own only the freshly created staging directory and preserve the proof's error. */
export async function withPackageProofStage(name, check) {
  assert.match(name, /^[a-z0-9][a-z0-9-]*$/);
  const temp = await realpath(tmpdir());
  const stage = await mkdtemp(join(temp, `health-codec-${name}-package-`));
  async function cleanup() {
    const entry = await lstat(stage);
    assert.ok(entry.isDirectory() && !entry.isSymbolicLink());
    assert.equal(dirname(stage), temp);
    assert.equal(await realpath(stage), stage);
    await rm(stage, { recursive: true, maxRetries: 3 });
  }

  let result;
  try {
    result = await check(stage);
  } catch (proofError) {
    try {
      await cleanup();
    } catch (cleanupError) {
      throw new AggregateError([proofError, cleanupError], `Install proof and cleanup failed for ${name}`);
    }
    throw proofError;
  }
  await cleanup();
  return result;
}

async function checkInstalledPackage(stage, {
  name,
  files,
  pythonPath,
  packages = ["health-codec", "health-codec-node"],
  proofArgs = pythonPath ? [pythonPath] : [],
  typecheck = false,
  testRoot = new URL("../tests/", import.meta.url),
}) {
  const workspace = fileURLToPath(new URL("../../../", import.meta.url));
  const consumer = join(stage, "consumer");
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
        // npm enables Node's compile cache for its children. Keep it with the proof.
        NODE_COMPILE_CACHE: join(stage, "node-compile-cache"),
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
  for (const name of packages) {
    const [p] = JSON.parse(
      run(
        [
          npmCli,
          "pack",
          "--offline",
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
        /\.(whl|pyd|dll|so|dylib|aar|apk|pyc|wasm|task|tflite)$|(^|\/)(node_modules|\.temp|__pycache__)\//.test(
          f.path,
        ),
      ),
    );
    tarballs.push(join(stage, p.filename));
  }
  await writeFile(
    join(consumer, "package.json"),
    JSON.stringify({
      name: `isolated-${name}-proof`,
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
  assert.deepEqual(installed, packages.slice().sort());
  for (const name of installed) {
    const target = join(consumer, "node_modules", name);
    assert.equal((await lstat(target)).isSymbolicLink(), false);
    assert.equal(
      await realpath(target),
      join(await realpath(join(consumer, "node_modules")), name),
    );
  }

  for (const [from, to] of files) {
    const target = join(consumer, to);
    await mkdir(dirname(target), { recursive: true });
    await copyFile(new URL(from, testRoot), target);
  }
  if (typecheck) {
    assert.ok(process.env.HEALTH_CODEC_TYPESCRIPT_PATH, "Set an explicit development TypeScript compiler path");
    await writeFile(join(consumer, "tsconfig.json"), JSON.stringify({
      compilerOptions: { target: "ES2022", module: "NodeNext", moduleResolution: "NodeNext", lib: ["ES2022", "DOM"], types: [], strict: true, skipLibCheck: false, noEmit: true },
      files: ["consumer.ts"],
    }));
    run([resolve(process.env.HEALTH_CODEC_TYPESCRIPT_PATH), "-p", join(consumer, "tsconfig.json")], consumer);
  }
  const proof = JSON.parse(
    run([join(consumer, "proof.mjs"), ...proofArgs], consumer),
  );
  return {
    offlineTarballInstall: "passed",
    installedPackages: installed,
    optionalBackendsInstalled: false,
    workspaceLinks: false,
    ...(typecheck ? { strictInstalledDeclarations: true } : {}),
    proof,
  };
}
