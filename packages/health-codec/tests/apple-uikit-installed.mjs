import { spawnSync } from "node:child_process";
import { proveUIKit } from "./apple-uikit-proof.mjs";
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
    ...(await proveUIKit(
      () => import("health-codec/local/apple-uikit"),
      () => import("health-codec/api"),
      () => import("./apple-uikit-fixture.mjs"),
    )),
    strictInstalledDeclarations: true,
  }),
);
