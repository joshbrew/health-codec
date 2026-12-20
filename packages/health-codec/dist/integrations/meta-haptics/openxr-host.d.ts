import type { OpenXrPcmRpc, OpenXrPcmHost } from "./openxr-types.js";
interface RpcHost<R extends OpenXrPcmRpc> extends OpenXrPcmHost {
    readonly rpc: R;
}
/** Adapt one existing request/response dispatcher instead of hand-writing five host wrappers.
 * No transport is imported or started. Native methods and concrete RPC extensions stay on .rpc. */
export declare function createOpenXrPcmHost<R extends OpenXrPcmRpc>(rpc: R): RpcHost<R>;
export {};
