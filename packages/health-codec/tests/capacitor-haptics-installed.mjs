import { spawnSync } from "node:child_process";
import { proveCapacitorHaptics } from "./capacitor-haptics-proof.mjs";
if (!process.env.HEALTH_CODEC_TYPESCRIPT_PATH)
  throw Error("Provide host compiler");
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
    ...(await proveCapacitorHaptics(
      () => import("health-codec/local/capacitor-haptics"),
      () => import("health-codec/api"),
      () => import("./capacitor-haptics-fixture.mjs"),
    )),
    strictInstalledDeclarations: true,
  }),
);
