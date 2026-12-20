import { spawnSync } from "node:child_process";
import { proveAppleHaptics } from "./apple-haptics-proof.mjs";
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
    ...(await proveAppleHaptics(
      () => import("health-codec/local/apple-haptics"),
      () => import("health-codec/api"),
      () => import("./apple-haptics-fixture.mjs"),
    )),
    strictInstalledDeclarations: true,
  }),
);
