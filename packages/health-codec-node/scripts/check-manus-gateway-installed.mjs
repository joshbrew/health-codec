import { runInstalledPackageProof } from "./installed-package-proof.mjs";
import { writeFile } from "node:fs/promises";
const executable = process.env.HEALTH_CODEC_MANUS_GATEWAY_EXECUTABLE;
if (!executable)
  throw Error("Select the compiled fake-SDK gateway;no runtime is downloaded.");
const result = await runInstalledPackageProof({
  name: "manus-gateway",
  typecheck: true,
  proofArgs: [executable],
  files: [
    ["manus-gateway-installed.mjs", "proof.mjs"],
    ["manus-gateway-proof.mjs", "flow.mjs"],
    ["manus-process-types.ts", "process-consumer.ts"],
    ["manus-installed-consumer.ts", "consumer.ts"],
    ["manus-server-installed-proof.mjs", "server-flow.mjs"],
    ["manus-admission-fixture.mjs", "manus-admission-fixture.mjs"],
    ["../examples/manus-server-devices.mjs", "manus-server-devices.mjs"],
    ["../examples/manus-server-devices.d.mts", "manus-server-devices.d.mts"],
  ],
});
if (process.env.HEALTH_CODEC_MANUS_GATEWAY_INSTALLED_EVIDENCE)
  await writeFile(
    process.env.HEALTH_CODEC_MANUS_GATEWAY_INSTALLED_EVIDENCE,
    JSON.stringify(result, null, 2) + "\n",
  );
console.log(JSON.stringify(result));
