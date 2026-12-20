import { spawnSync } from "node:child_process";
import { proveAndroidEnvelope } from "./android-envelope-proof.mjs";
import { proveAndroidManager } from "./android-manager-proof.mjs";
import { proveAndroidVibrator } from "./android-vibrator-proof.mjs";
if (!process.env.HEALTH_CODEC_TYPESCRIPT_PATH)
  throw Error("Host compiler required");
const r = spawnSync(
  process.execPath,
  [
    process.env.HEALTH_CODEC_TYPESCRIPT_PATH,
    "--noEmit",
    "--strict",
    "--skipLibCheck",
    "false",
    "--target",
    "ES2022",
    "--module",
    "NodeNext",
    "--moduleResolution",
    "NodeNext",
    "consumer.ts",
    "manager-consumer.ts",
    "direct-consumer.ts",
  ],
  { encoding: "utf8", windowsHide: true },
);
if (r.status !== 0) throw Error(r.stdout || r.stderr);
const direct = () => import("health-codec/local/android-vibrator"),
  manager = () => import("health-codec/local/android-vibrator-manager"),
  api = () => import("health-codec/api");
console.log(
  JSON.stringify({
    ...(await proveAndroidEnvelope(
      direct,
      manager,
      api,
      () => import("./android-envelope-fixture.mjs"),
    )),
    strictInstalledDeclarations: true,
    manager: {
      ...(await proveAndroidManager(
        manager,
        api,
        () => import("./android-manager-fixture.mjs"),
        direct,
      )),
      strictInstalledDeclarations: true,
    },
    directVibrator: {
      ...(await proveAndroidVibrator(
        direct,
        api,
        () => import("./android-vibrator-fixture.mjs"),
      )),
      strictInstalledDeclarations: true,
    },
  }),
);
