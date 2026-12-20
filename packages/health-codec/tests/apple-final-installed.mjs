import { spawnSync } from "node:child_process";
import { proveAppleFinal } from "./apple-final-proof.mjs";
const tsc = process.env.HEALTH_CODEC_TYPESCRIPT_PATH;
if (!tsc) throw Error("Host compiler required");
const r = spawnSync(
  process.execPath,
  [
    tsc,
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
    ...(await proveAppleFinal(
      (n) => import("health-codec/local/" + n),
      (n) => import("./" + n + "-fixture.mjs"),
    )),
    strictInstalledDeclarations: true,
  }),
);
