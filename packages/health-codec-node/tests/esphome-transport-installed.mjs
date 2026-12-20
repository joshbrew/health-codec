import { spawnSync } from "node:child_process";
import { proveEsphomeTransport } from "./esphome-transport-proof.mjs";
import { startEsphomePeer } from "./esphome-test-peer.mjs";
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
const p = await startEsphomePeer();
try {
  console.log(
    JSON.stringify({
      ...(await proveEsphomeTransport(
        () => import("health-codec-node/esphome"),
        p.options,
      )),
      strictInstalledDeclarations: true,
    }),
  );
} finally {
  await p.close();
}
