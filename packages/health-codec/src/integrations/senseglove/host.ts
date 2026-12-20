import type { SenseGloveHost, SenseGloveRpc } from "./types.js";
import { SenseGloveError } from "./input.js";
interface RpcHost<R extends SenseGloveRpc> extends SenseGloveHost {
  readonly rpc: R;
}
const cache = new WeakMap<object, SenseGloveHost>();
/** Adapt one app-owned native dispatcher; no worker/server/SDK is installed or started. */
export function createSenseGloveHost<R extends SenseGloveRpc>(
  rpc: R,
): RpcHost<R> {
  if (!rpc || typeof rpc.request !== "function")
    throw new SenseGloveError("input");
  const old = cache.get(rpc);
  if (old) return old as RpcHost<R>;
  const host = Object.freeze<RpcHost<R>>({
    rpc,
    signal: rpc.signal,
    devices: () => rpc.request("devices", {}),
    open: (input) => rpc.request("open", input),
    read: (session) => rpc.request("read", { session }),
    output: (session, output, expiresAtMs) =>
      rpc.request("output", { session, output, expiresAtMs }),
    stop: (session) => rpc.request("stop", { session }),
    close: (session) => rpc.request("close", { session }),
    calibration: (session, action, expiresAtMs) =>
      rpc.request("calibration", { session, action, expiresAtMs }),
    sensorMode: (session, mode, expiresAtMs) =>
      rpc.request("sensorMode", { session, mode, expiresAtMs }),
  });
  cache.set(rpc, host);
  return host;
}
