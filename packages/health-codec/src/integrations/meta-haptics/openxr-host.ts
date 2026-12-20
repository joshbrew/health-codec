import type {
  OpenXrPcmRpc,
  OpenXrPcmBlock,
  OpenXrPcmHost,
} from "./openxr-types.js";
import { OpenXrPcmError } from "./openxr-client.js";
interface RpcHost<R extends OpenXrPcmRpc> extends OpenXrPcmHost {
  readonly rpc: R;
}
const hosts = new WeakMap<object, OpenXrPcmHost>();
/** Adapt one existing request/response dispatcher instead of hand-writing five host wrappers.
 * No transport is imported or started. Native methods and concrete RPC extensions stay on .rpc. */
export function createOpenXrPcmHost<R extends OpenXrPcmRpc>(
  rpc: R,
): RpcHost<R> {
  if (!rpc || typeof rpc.request !== "function")
    throw new OpenXrPcmError("input");
  const old = hosts.get(rpc);
  if (old) return old as RpcHost<R>;
  const host = Object.freeze({
    rpc,
    signal: rpc.signal,
    open: () => rpc.request("open", {}),
    getDeviceSampleRate: (session: string) =>
      rpc.request("getDeviceSampleRate", { session }),
    submit: (session: string, block: OpenXrPcmBlock, expiresAtMs: number) =>
      rpc.request("submit", { session, block, expiresAtMs }),
    stop: (session: string) => rpc.request("stop", { session }),
    close: (session: string) => rpc.request("close", { session }),
  });
  hosts.set(rpc, host);
  return host;
}
