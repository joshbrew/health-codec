import { spawnSync } from "node:child_process";
import { MessageChannel } from "node:worker_threads";
import { proveAndroidViewPort } from "./android-view-port-proof.mjs";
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
    ...(await proveAndroidViewPort(
      () => import("health-codec/local/android-view-feedback"),
      () => import("./android-view-fixture.mjs"),
      () => import("./android-view-port-fixture.mjs"),
      MessageChannel,
    )),
    strictInstalledDeclarations: true,
  }),
);
