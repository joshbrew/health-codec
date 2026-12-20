import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { proveEsphomeNative } from "./esphome-native-proof.mjs";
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
const reference = JSON.parse(
  await readFile(
    new URL("./esphome-native-oracle.json", import.meta.url),
    "utf8",
  ),
);
console.log(
  JSON.stringify({
    ...(await proveEsphomeNative(
      () => import("health-codec/local/esphome/native"),
      () => import("./esphome-native-fixture.mjs"),
      reference,
    )),
    strictInstalledDeclarations: true,
  }),
);
