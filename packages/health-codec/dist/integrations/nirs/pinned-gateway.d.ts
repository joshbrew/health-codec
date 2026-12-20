import { createBrowserGatewaySession } from "../../bridges/browser.js";
import type { BrowserGatewaySetup } from "../../api/bridges.js";
import type { NirsDeviceOptions } from "./lsl.js";
export type PinnedNirsGateway = Omit<BrowserGatewaySetup, "signal" | "processing">;
export type PinnedNirsGatewayConnection = Pick<ReturnType<typeof createBrowserGatewaySession>, "ready" | "closed" | "read" | "clockCorrection" | "close">;
export type PinnedNirsGatewayOptions = Omit<NirsDeviceOptions<Record<string, never>, PinnedNirsGatewayConnection>, "connect"> & {
    readonly gateway: PinnedNirsGateway;
};
/** One existing browser worker;gateway credentials and stream choice are fixed
 * by the host. Empty start({});all observed NIRS publisher pins still apply.
 * No native library/vendor app is loaded into the browser. */
export declare function pinnedNirsGatewayOptions(input: PinnedNirsGatewayOptions): NirsDeviceOptions<Record<string, never>, PinnedNirsGatewayConnection>;
