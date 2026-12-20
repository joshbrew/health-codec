import { createBrowserGatewaySession } from "../../bridges/browser.js";
import { nirsDevice } from "./lsl.js";
import type { NirsConfig, NirsDeviceOptions } from "./lsl.js";
import type { BrowserGatewaySetup } from "../../api/bridges.js";
/** Browser worker hosts the existing authenticated local gateway. Native liblsl/vendor software stays on the gateway host; no browser UDP/LSL claim is made. */
export function nirsGatewayDevice<const Config extends NirsConfig>(
  config: Config,
  options: Omit<
    NirsDeviceOptions<
      BrowserGatewaySetup,
      ReturnType<typeof createBrowserGatewaySession>
    >,
    "connect"
  > = {},
) {
  return nirsDevice(config, {
    ...options,
    connect: (input: BrowserGatewaySetup) => createBrowserGatewaySession(input),
  });
}
