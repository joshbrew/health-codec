/** Host-only config path. Use with the existing acquisition-worker server.
 * Keep the selected JSON/credentials outside source control;never take this path from a remote request. */
import { readFileSync } from "node:fs";
import { clariusCastNativeDevice } from "health-codec-node/clarius";
export function createDevices() {
  const path = process.env.HEALTH_CODEC_CLARIUS_CONFIG;
  if (!path)
    throw new Error(
      "Select a host Clarius configuration using HEALTH_CODEC_CLARIUS_CONFIG",
    );
  const options = JSON.parse(readFileSync(path, "utf8"));
  return { probe: { setup: {}, device: clariusCastNativeDevice(options) } };
}
