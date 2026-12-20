import { spawnSync } from "node:child_process";
import { proveEsphomeDevice } from "./esphome-device-proof.mjs";
import { startEsphomePeer } from "./esphome-test-peer.mjs";
import { selectedFixture } from "./esphome-selected-fixture.mjs";
if (!process.env.HEALTH_CODEC_TYPESCRIPT_PATH)
  throw Error("Provide host compiler");
const types = spawnSync(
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
if (types.status !== 0) throw Error(types.stdout || types.stderr);
const p = await startEsphomePeer(selectedFixture());
try {
  console.log(
    JSON.stringify({
      ...(await proveEsphomeDevice(
        () => import("health-codec-node/esphome/device"),
        () => import("health-codec/api"),
        p.options,
      )),
      strictInstalledDeclarations: true,
    }),
  );
} finally {
  await p.close();
}
