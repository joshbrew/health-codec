import { spawnSync } from "node:child_process";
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
  ],
  { encoding: "utf8" },
);
if (r.status !== 0) throw Error(r.stdout || r.stderr);
console.log(
  JSON.stringify({
    ...(await proveAndroidVibrator(
      () => import("health-codec/local/android-vibrator"),
      () => import("health-codec/api"),
      () => import("./android-vibrator-fixture.mjs"),
    )),
    strictInstalledDeclarations: true,
  }),
);
