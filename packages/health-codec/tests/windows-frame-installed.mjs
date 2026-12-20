import { MessageChannel } from "node:worker_threads";
import { proveWindowsFrame } from "./windows-frame-proof.mjs";
console.log(
  JSON.stringify({
    ...(await proveWindowsFrame(
      () => import("health-codec/local/windows-input-haptics"),
      () => import("./windows-frame-fixture.mjs"),
      MessageChannel,
    )),
    strictInstalledDeclarations: true,
  }),
);
