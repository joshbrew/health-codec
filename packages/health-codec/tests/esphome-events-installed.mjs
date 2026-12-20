import { proveEsphomeEvents } from "./esphome-events-proof.mjs";
import { spawnSync } from "node:child_process";
if (!process.env.HEALTH_CODEC_TYPESCRIPT_PATH)
  throw Error("Provide host compiler");
const check = spawnSync(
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
if (check.status !== 0) throw Error(check.stdout || check.stderr);
console.log(
  JSON.stringify({
    ...(await proveEsphomeEvents(
      () => import("health-codec/local/esphome/events"),
      () => import("health-codec/api"),
      () => import("./esphome-events-fixture.mjs"),
    )),
    strictInstalledDeclarations: true,
  }),
);
